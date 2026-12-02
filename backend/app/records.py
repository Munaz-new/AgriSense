"""Journal persistence with optional analysis and atomic retry deduplication per plant."""
from hashlib import sha256
import json
from pathlib import Path
from uuid import uuid4

from .database import connect, insert_observation


class RequestConflict(ValueError):
    pass


class PlantNotFoundError(LookupError):
    pass


class ObservationNotFoundError(LookupError):
    pass


def save_record(database_path, upload_dir, plant_id, data, extension, fields, created_at, analysis=None):
    digest = sha256(data).hexdigest()
    fingerprint_data = dict(plant_id=plant_id, image_sha256=digest, **fields)
    # Preserve retry fingerprints created before timezone metadata was introduced.
    if fingerprint_data.get('observed_timezone') is None:
        fingerprint_data.pop('observed_timezone', None)
    if analysis is not None:
        fingerprint_data['analysis_requested'] = True
    fingerprint = sha256(json.dumps(fingerprint_data,
                                    sort_keys=True, allow_nan=False).encode()).hexdigest()
    target = None
    written = False
    try:
        with connect(database_path) as db:
            # Lock before checking the key; concurrent retries cannot create two records.
            db.execute('BEGIN IMMEDIATE')
            previous = db.execute('SELECT * FROM observations WHERE plant_id=? AND request_id=?',
                                  (plant_id, fields['request_id'])).fetchone()
            if previous:
                if previous['request_fingerprint'] != fingerprint:
                    raise RequestConflict('Request ID already used with different content. Refresh history before starting a new record.')
                return dict(previous), True
            duplicate = db.execute('''SELECT id FROM observations WHERE plant_id=? AND image_sha256=?
                ORDER BY created_at, id LIMIT 1''', (plant_id, digest)).fetchone()
            identifier = str(uuid4())
            filename = f'{identifier}.{extension}'
            observation = dict(id=identifier, plant_id=plant_id, image_path=f'/uploads/{filename}',
                               created_at=created_at, disease=None, severity=None, confidence=None,
                               predictor=None, is_mock=False, analysis_status='not_requested',
                               image_sha256=digest, request_fingerprint=fingerprint,
                               duplicate_of=duplicate['id'] if duplicate else None, **fields)
            if analysis is not None:
                observation.update(analysis(), analysis_status='completed')
            target = upload_dir / filename
            with target.open('xb') as output:
                written = True
                output.write(data)
            insert_observation(db, observation)
            saved = dict(db.execute('SELECT * FROM observations WHERE id=?', (identifier,)).fetchone())
        return saved, False
    except Exception:
        if written:
            target.unlink(missing_ok=True)
        raise


def delete_observation(database_path: Path, upload_dir: Path, plant_id: str, observation_id: str):
    """Atomically delete one observation, re-link duplicate references, then unlink its upload."""
    with connect(database_path) as db:
        db.execute('BEGIN IMMEDIATE')
        if db.execute('SELECT 1 FROM plants WHERE id=?', (plant_id,)).fetchone() is None:
            raise PlantNotFoundError('Plant not found.')
        target = db.execute(
            'SELECT id, image_path, duplicate_of FROM observations WHERE id=? AND plant_id=?',
            (observation_id, plant_id),
        ).fetchone()
        if target is None:
            raise ObservationNotFoundError('Observation not found.')
        dependents = db.execute(
            'SELECT id FROM observations WHERE duplicate_of=? ORDER BY created_at, id',
            (observation_id,),
        ).fetchall()
        if dependents:
            if target['duplicate_of'] is not None:
                db.execute(
                    'UPDATE observations SET duplicate_of=? WHERE duplicate_of=?',
                    (target['duplicate_of'], observation_id),
                )
            else:
                replacement = dependents[0]['id']
                db.execute('UPDATE observations SET duplicate_of=NULL WHERE id=?', (replacement,))
                if len(dependents) > 1:
                    db.execute(
                        'UPDATE observations SET duplicate_of=? WHERE duplicate_of=?',
                        (replacement, observation_id),
                    )
        db.execute('DELETE FROM observations WHERE id=? AND plant_id=?', (observation_id, plant_id))
    image_path = target['image_path'] or ''
    if image_path.startswith('/uploads/'):
        filename = image_path.removeprefix('/uploads/')
        if filename and '/' not in filename and '\\' not in filename and filename not in {'.', '..'}:
            candidate = (upload_dir / filename).resolve()
            if candidate.parent == upload_dir.resolve():
                candidate.unlink(missing_ok=True)
    return {'deleted': True, 'plant_id': plant_id, 'observation_id': observation_id}
