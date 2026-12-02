from io import BytesIO
from uuid import uuid4

from fastapi.testclient import TestClient
from PIL import Image
import pytest

from app.main import MAX_IMAGE_BYTES, create_app
from app.prediction import Prediction, MockPredictor


@pytest.fixture
def image():
    output = BytesIO()
    Image.new('RGB', (256, 256), 'green').save(output, format='PNG')
    return output.getvalue()


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(tmp_path / 'test.db', tmp_path / 'uploads', MockPredictor())) as client:
        yield client


def plant(client, name='Tomato'):
    response = client.post('/plants', json={'name': name, 'crop_name': 'tomato'})
    assert response.status_code == 201
    return response.json()['id']


def scan(client, plant_id, image, **context):
    return client.post(f'/plants/{plant_id}/observations',
                       files={'image': ('leaf.png', image, 'image/png')},
                       data={'request_id': str(uuid4()), 'temperature': '27', 'humidity': '65', 'soil_type': 'Loamy',
                             'soil_condition': 'Normal', **context})


def test_complete_flow_and_isolation(client, image):
    assert client.get('/health').json()['status'] == 'ok'
    first, second = plant(client), plant(client, 'Potato')
    assert len(client.get('/plants').json()) == 2
    assert client.get(f'/plants/{first}').json()['name'] == 'Tomato'
    assert client.get(f'/plants/{first}/observations').json() == []
    response = scan(client, first, image)
    assert response.status_code == 201, response.text
    result = response.json()
    assert result['plant_id'] == first
    assert result['is_mock'] is True
    assert result['temperature'] == 27
    assert result['humidity'] == 65
    assert result['soil_type'] == 'Loamy'
    assert result['soil_condition'] == 'Normal'
    assert 0 <= result['severity'] <= 100
    assert 0 <= result['confidence'] <= 100
    assert client.get(result['image_path']).content == image
    assert client.get(f'/plants/{first}/observations').json() == [result]
    assert client.get(f'/plants/{second}/observations').json() == []
    again = scan(client, first, image).json()
    assert [row['id'] for row in client.get(f'/plants/{first}/observations').json()] == [result['id'], again['id']]


def test_prediction_only_does_not_save(client, image):
    plant_id = plant(client)
    response = client.post('/predict', files={'image': ('leaf.png', image)})
    assert response.status_code == 200
    assert response.json()['is_mock'] is True
    assert client.get(f'/plants/{plant_id}/observations').json() == []


def test_plant_creation_retry_and_conflict(client):
    body = {'name': '  Plant A  ', 'crop_name': 'tomato', 'request_id': 'plant-request-001'}
    first = client.post('/plants', json=body)
    assert first.status_code == 201
    replay = client.post('/plants', json=body)
    assert replay.status_code == 200
    assert replay.json() == first.json()
    for changed in [{'name': 'Plant B'}, {'crop_name': 'potato'}]:
        assert client.post('/plants', json={**body, **changed}).status_code == 409
    assert len(client.get('/plants').json()) == 1
    # Same names with different identities are allowed for different physical plants.
    assert client.post('/plants', json={**body, 'request_id': 'plant-request-002'}).status_code == 201
    assert len(client.get('/plants').json()) == 2


def test_plant_crop_can_be_corrected_explicitly_without_changing_name_or_history(client):
    created = client.post('/plants', json={'name': 'Unknown', 'crop_name': None}).json()
    plant_id = created['id']
    edited = client.patch(f'/plants/{plant_id}', json={'crop_name': 'tomato'})
    assert edited.status_code == 200
    assert edited.json()['name'] == 'Unknown'
    assert edited.json()['crop_name'] == 'tomato'
    assert client.get('/plants').json()[0]['crop_name'] == 'tomato'
    assert client.patch(f'/plants/{plant_id}', json={'crop_name': None}).json()['crop_name'] is None
    assert client.patch('/plants/missing', json={'crop_name': 'tomato'}).status_code == 404
    assert client.patch(f'/plants/{plant_id}', json={'crop_name': '   '}).status_code == 422


def test_delete_plant_removes_only_empty_plant_and_preserves_related_history(client, image):
    empty = plant(client, 'Empty')
    recorded = plant(client, 'Recorded')
    other = plant(client, 'Other')
    saved = scan(client, recorded, image).json()
    other_saved = scan(client, other, image).json()

    assert client.delete(f'/plants/{empty}').json() == {'deleted': True, 'plant_id': empty, 'name': 'Empty'}
    assert client.get(f'/plants/{empty}').status_code == 404
    assert client.delete(f'/plants/{recorded}').status_code == 409
    assert client.get(f'/plants/{recorded}').status_code == 200
    assert client.get(f'/plants/{recorded}/observations').json() == [saved]
    assert client.get(saved['image_path']).content == image
    assert client.get(f'/plants/{other}').status_code == 200
    assert client.get(f'/plants/{other}/observations').json() == [other_saved]
    assert client.delete('/plants/missing').status_code == 404


@pytest.mark.parametrize('request_id', ['', 'short', 'x' * 101, 'bad/id-001'])
def test_invalid_plant_request_identity(client, request_id):
    assert client.post('/plants', json={'name': 'Plant', 'request_id': request_id}).status_code == 422
    assert client.get('/plants').json() == []


def test_plant_retry_survives_restart(tmp_path):
    path, uploads = tmp_path / 'journal.db', tmp_path / 'uploads'
    body = {'name': 'Plant', 'request_id': 'restart-plant-001'}
    with TestClient(create_app(path, uploads, MockPredictor())) as first:
        saved = first.post('/plants', json=body).json()
    with TestClient(create_app(path, uploads, MockPredictor())) as second:
        replay = second.post('/plants', json=body)
        assert replay.status_code == 200
        assert replay.json() == saved


@pytest.mark.parametrize('context', [
    {'temperature': '71'}, {'temperature': '-51'}, {'temperature': 'nan'},
    {'humidity': '101'}, {'humidity': '-1'}, {'humidity': 'inf'},
    {'soil_type': '   '}, {'soil_condition': 'Unknown'},
])
def test_invalid_context(client, image, context):
    plant_id = plant(client)
    assert scan(client, plant_id, image, **context).status_code == 422
    assert client.get(f'/plants/{plant_id}/observations').json() == []


def test_invalid_plants_and_missing_data(client, image):
    assert client.post('/plants', json={'name': '   '}).status_code == 422
    assert client.get('/plants/missing').status_code == 404
    assert client.get('/plants/missing/observations').status_code == 404
    assert scan(client, 'missing', image).status_code == 404
    plant_id = plant(client)
    assert client.post(f'/plants/{plant_id}/observations').status_code == 422


def test_invalid_and_oversized_images(client):
    assert client.post('/predict', files={'image': ('fake.jpg', b'not an image', 'image/jpeg')}).status_code == 415
    assert client.post('/predict', files={'image': ('large.jpg', b'x' * (MAX_IMAGE_BYTES + 1))}).status_code == 413


def test_persistence_and_image_only_boundary(tmp_path, image):
    class SpyPredictor:
        def __init__(self): self.inputs = []
        def predict(self, data: bytes):
            self.inputs.append(data)
            return Prediction(disease='Early Blight', severity=18, confidence=91, predictor='test-mock', is_mock=True)

    predictor = SpyPredictor()
    path, uploads = tmp_path / 'persist.db', tmp_path / 'uploads'
    with TestClient(create_app(path, uploads, predictor)) as client:
        plant_id = plant(client)
        a = scan(client, plant_id, image).json()
        b = scan(client, plant_id, image, temperature='10', humidity='20', soil_type='Clay', soil_condition='Wet').json()
        assert a['severity'] == b['severity'] == 18
        assert predictor.inputs == [image, image]
    with TestClient(create_app(path, uploads)) as client:
        assert client.get(f'/plants/{plant_id}').json()['name'] == 'Tomato'
        assert len(client.get(f'/plants/{plant_id}/observations').json()) == 2
        assert client.get(a['image_path']).content == image


def test_delete_observation_removes_record_relinks_duplicates_and_unlinks_upload(client, image):
    plant_id = plant(client, 'Tomato')
    other_plant = plant(client, 'Other')
    first = scan(client, plant_id, image).json()
    second = scan(client, plant_id, image).json()
    third = scan(client, plant_id, image).json()
    assert first['duplicate_of'] is None
    assert second['duplicate_of'] == first['id']
    assert third['duplicate_of'] == first['id']

    assert client.delete(f'/plants/{other_plant}/observations/{first["id"]}').status_code == 404
    assert client.delete(f'/plants/{plant_id}/observations/missing').status_code == 404
    assert client.delete('/plants/missing/observations/missing').status_code == 404

    deleted = client.delete(f'/plants/{plant_id}/observations/{first["id"]}')
    assert deleted.status_code == 200
    assert deleted.json() == {'deleted': True, 'plant_id': plant_id, 'observation_id': first['id']}
    assert client.get(first['image_path']).status_code == 404

    remaining = client.get(f'/plants/{plant_id}/observations').json()
    assert [row['id'] for row in remaining] == [second['id'], third['id']]
    assert remaining[0]['duplicate_of'] is None
    assert remaining[1]['duplicate_of'] == second['id']
    assert client.get(second['image_path']).content == image

    assert client.delete(f'/plants/{plant_id}/observations/{second["id"]}').status_code == 200
    assert client.delete(f'/plants/{plant_id}/observations/{third["id"]}').status_code == 200
    assert client.delete(f'/plants/{plant_id}').status_code == 200


def test_treatment_video_endpoint_renders_mp4_and_rejects_unknown_labels(client):
    res = client.get('/treatment-videos/Apple___Apple_scab.mp4')
    assert res.status_code == 200
    assert res.headers['content-type'] == 'video/mp4'
    assert b'ftyp' in res.content[:32]

    fruit_res = client.get('/treatment-videos/rotten_apple.mp4')
    assert fruit_res.status_code == 200
    assert b'ftyp' in fruit_res.content[:32]

    assert client.get('/treatment-videos/unknown_disease.mp4').status_code == 404


def test_observation_overlay_endpoint_returns_png_only_for_analyzed_observations_with_severity(client, image):
    plant_id = client.post('/plants', json={'name': 'Overlay Tomato', 'crop_name': 'tomato'}).json()['id']

    record_only = client.post(
        f'/plants/{plant_id}/records',
        data={'request_id': 'overlay-req-only-1', 'soil_condition': 'Normal'},
        files={'image': ('leaf.png', image, 'image/png')},
    ).json()
    assert client.get(f'/observations/{record_only["id"]}/overlay.png').status_code == 404

    analyzed = client.post(
        f'/plants/{plant_id}/observations',
        data={'request_id': 'overlay-req-analyzed-1', 'soil_condition': 'Normal'},
        files={'image': ('leaf.png', image, 'image/png')},
    ).json()
    overlay_res = client.get(f'/observations/{analyzed["id"]}/overlay.png')
    assert overlay_res.status_code == 200
    assert overlay_res.headers['content-type'] == 'image/png'
    assert overlay_res.content.startswith(b'\x89PNG\r\n\x1a\n')

    assert client.get('/observations/missing-obs-id/overlay.png').status_code == 404
