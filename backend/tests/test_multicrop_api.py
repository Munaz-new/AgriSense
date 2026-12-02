from io import BytesIO
from pathlib import Path
import sys
from uuid import uuid4

from fastapi.testclient import TestClient
from PIL import Image
import timm
import torch

from app import main
from app.plant_suitability import Suitability, SuitabilityResult

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
from model.agrisense_model.fruit import DEFAULT_FRUIT_CLASSES
from model.agrisense_model.multicrop import CNNNeuralNet, DEFAULT_MULTICROP_CLASSES


class SuitableStub:
    def __init__(self, part='leaf'):
        self.part = part

    def verify(self, image):
        return SuitabilityResult(Suitability.PLANT, 'suitable test leaf')

    def classify_part(self, image):
        return self.part


def _png_bytes() -> bytes:
    buf = BytesIO()
    Image.new('RGB', (256, 256), (45, 130, 50)).save(buf, format='PNG')
    return buf.getvalue()


def test_apple_crop_analysis_works_when_multicrop_checkpoint_present(tmp_path):
    ckpt = tmp_path / 'plant_diseases_38.pt'
    net = CNNNeuralNet(in_channels=3, num_diseases=len(DEFAULT_MULTICROP_CLASSES))
    torch.save({
        'architecture': 'CNN_NeuralNet',
        'in_channels': 3,
        'image_size': 256,
        'classes': list(DEFAULT_MULTICROP_CLASSES),
        'state_dict': net.state_dict(),
    }, ckpt)

    app = main.create_app(
        tmp_path / 'journal.db',
        tmp_path / 'uploads',
        checkpoint_path=tmp_path / 'missing_tomato.pt',
        multicrop_checkpoint_path=ckpt,
        plant_verifier=SuitableStub(),
    )
    with TestClient(app) as client:
        health = client.get('/health').json()
        assert health['apple_analysis'] is True
        assert health['multi_crop_analysis'] is True
        assert 'apple' in health['supported_crops']

        apple_id = client.post('/plants', json={'name': 'Orchard Apple #1', 'crop_name': 'apple'}).json()['id']
        res = client.post(
            f'/plants/{apple_id}/observations',
            files={'image': ('apple.png', _png_bytes(), 'image/png')},
            data={'request_id': str(uuid4())},
        )
        assert res.status_code == 201, res.text
        body = res.json()
        assert body['disease'].startswith('Apple___')
        assert body['analysis_status'] == 'completed'
        assert body['checkpoint_id'].startswith('sha256:')

        preview = client.post('/predict', files={'image': ('apple.png', _png_bytes(), 'image/png')}, data={'crop': 'apple'})
        assert preview.status_code == 200
        assert preview.json()['disease'].startswith('Apple___')


def test_apple_crop_returns_clean_422_without_multicrop_checkpoint(tmp_path):
    app = main.create_app(
        tmp_path / 'journal.db',
        tmp_path / 'uploads',
        checkpoint_path=tmp_path / 'missing_tomato.pt',
        multicrop_checkpoint_path=tmp_path / 'missing_multicrop.pt',
        plant_verifier=SuitableStub(),
    )
    with TestClient(app) as client:
        health = client.get('/health').json()
        assert health['apple_analysis'] is False
        apple_id = client.post('/plants', json={'name': 'Apple #1', 'crop_name': 'apple'}).json()['id']
        res = client.post(
            f'/plants/{apple_id}/observations',
            files={'image': ('apple.png', _png_bytes(), 'image/png')},
            data={'request_id': str(uuid4())},
        )
        assert res.status_code == 422
        assert res.json()['detail']['code'] == 'unsupported_crop'
        assert 'plant_diseases_38.pt' in res.json()['detail']['message']


def test_quick_scan_autodetects_crop_creates_plant_and_is_idempotent(tmp_path):
    ckpt = tmp_path / 'plant_diseases_38.pt'
    net = CNNNeuralNet(in_channels=3, num_diseases=len(DEFAULT_MULTICROP_CLASSES))
    torch.save({
        'architecture': 'CNN_NeuralNet',
        'in_channels': 3,
        'image_size': 256,
        'classes': list(DEFAULT_MULTICROP_CLASSES),
        'state_dict': net.state_dict(),
    }, ckpt)

    app = main.create_app(
        tmp_path / 'journal.db',
        tmp_path / 'uploads',
        checkpoint_path=tmp_path / 'missing_tomato.pt',
        multicrop_checkpoint_path=ckpt,
        plant_verifier=SuitableStub(),
    )
    with TestClient(app) as client:
        assert client.get('/plants').json() == []
        req_id = str(uuid4())
        first = client.post('/quick-scan', files={'image': ('leaf.png', _png_bytes(), 'image/png')}, data={'request_id': req_id})
        assert first.status_code == 201, first.text
        body = first.json()
        assert body['created_plant'] is True
        assert body['plant']['crop_name'] == body['detected_crop']
        assert body['observation']['plant_id'] == body['plant']['id']
        assert body['observation']['analysis_status'] == 'completed'

        replay = client.post('/quick-scan', files={'image': ('leaf.png', _png_bytes(), 'image/png')}, data={'request_id': req_id})
        assert replay.status_code == 200
        assert replay.json()['observation']['id'] == body['observation']['id']
        assert len(client.get('/plants').json()) == 1

        second = client.post('/quick-scan', files={'image': ('leaf2.png', _png_bytes(), 'image/png')}, data={'request_id': str(uuid4())})
        assert second.status_code == 201
        assert second.json()['created_plant'] is False
        assert second.json()['plant']['id'] == body['plant']['id']
        assert len(client.get(f"/plants/{body['plant']['id']}/observations").json()) == 2

        forced_apple = client.post('/quick-scan', files={'image': ('apple.png', _png_bytes(), 'image/png')}, data={'request_id': str(uuid4()), 'crop': 'apple'})
        assert forced_apple.status_code == 201
        assert forced_apple.json()['detected_crop'] == 'apple'
        assert forced_apple.json()['observation']['disease'].startswith('Apple___')


def test_quick_scan_fruit_mode_and_auto_part_routing(tmp_path):
    fruit_ckpt = tmp_path / 'fruit_freshness_16.pt'
    net = timm.create_model('convnext_tiny', pretrained=False, num_classes=len(DEFAULT_FRUIT_CLASSES))
    torch.save({
        'architecture': 'timm_convnext_tiny',
        'image_size': 224,
        'classes': list(DEFAULT_FRUIT_CLASSES),
        'state_dict': net.state_dict(),
    }, fruit_ckpt)

    app = main.create_app(
        tmp_path / 'journal.db',
        tmp_path / 'uploads',
        checkpoint_path=tmp_path / 'missing_tomato.pt',
        multicrop_checkpoint_path=tmp_path / 'missing_leaf.pt',
        fruit_checkpoint_path=fruit_ckpt,
        plant_verifier=SuitableStub(part='fruit'),
    )
    with TestClient(app) as client:
        health = client.get('/health').json()
        assert health['fruit_analysis'] is True
        assert 'grape' in health['supported_fruits']

        res = client.post(
            '/quick-scan',
            files={'image': ('grape.png', _png_bytes(), 'image/png')},
            data={'request_id': str(uuid4()), 'scan_type': 'auto', 'crop': 'grape'},
        )
        assert res.status_code == 201, res.text
        body = res.json()
        assert body['plant']['name'] == 'Grape Fruit Log'
        assert body['detected_crop'] == 'grape'
        assert body['observation']['disease'] in {'fresh_grape', 'rotten_grape'}
