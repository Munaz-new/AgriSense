"""Open-world BioCLIP + Gemini Vision AI quick-scan integration tests."""
from io import BytesIO
from pathlib import Path
import sys
from uuid import uuid4

from fastapi.testclient import TestClient
from PIL import Image
import torch

from app import main
from app.plant_suitability import Suitability, SuitabilityResult
from app.vision_ai import GeminiVisionAnalyzer, VisionAnalysisResult, VisionAIError

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
from model.agrisense_model.multicrop import CNNNeuralNet, DEFAULT_MULTICROP_CLASSES
from model.agrisense_model.openworld import SpeciesCandidate


class SuitableStub:
    def verify(self, image):
        return SuitabilityResult(Suitability.PLANT, 'suitable plant leaf')

    def classify_part(self, image):
        return 'leaf'


class StubOpenWorldClassifier:
    def __init__(self, candidates):
        self._candidates = candidates

    def identify_species(self, image, top_k=5):
        return self._candidates[:top_k]


class FakeVisionAnalyzer(GeminiVisionAnalyzer):
    def __init__(self, config_path, result=None, error=None):
        super().__init__(config_path=config_path)
        self._fake_result = result
        self._fake_error = error
        self._runtime_key = 'AIzaTestFakeKey1234'

    def analyze(self, image, crop_hint=None, scan_type='auto'):
        if self._fake_error is not None:
            raise self._fake_error
        return self._fake_result


def _png_bytes() -> bytes:
    buf = BytesIO()
    Image.new('RGB', (256, 256), (48, 132, 52)).save(buf, format='PNG')
    return buf.getvalue()


def _make_multicrop_ckpt(tmp_path: Path) -> Path:
    ckpt = tmp_path / 'plant_diseases_38.pt'
    net = CNNNeuralNet(in_channels=3, num_diseases=len(DEFAULT_MULTICROP_CLASSES))
    torch.save({
        'architecture': 'CNN_NeuralNet',
        'in_channels': 3,
        'image_size': 256,
        'classes': list(DEFAULT_MULTICROP_CLASSES),
        'state_dict': net.state_dict(),
    }, ckpt)
    return ckpt


def test_offline_bioclip_prevents_strawberry_or_tomato_hallucination_on_black_pepper(tmp_path):
    ckpt = _make_multicrop_ckpt(tmp_path)
    openworld = StubOpenWorldClassifier([
        SpeciesCandidate('black pepper', 'Black Pepper', 'Piper nigrum', False, 0.34),
        SpeciesCandidate('bell pepper', 'Bell Pepper', 'Capsicum annuum', True, 0.18),
    ])
    app = main.create_app(
        tmp_path / 'journal.db',
        tmp_path / 'uploads',
        checkpoint_path=tmp_path / 'missing_tomato.pt',
        multicrop_checkpoint_path=ckpt,
        plant_verifier=SuitableStub(),
        openworld_classifier=openworld,
    )
    with TestClient(app) as client:
        health = client.get('/health').json()
        assert health['open_world_analysis'] is True
        assert health['vision_ai_configured'] is False

        res = client.post(
            '/quick-scan',
            files={'image': ('pepper.png', _png_bytes(), 'image/png')},
            data={'request_id': str(uuid4())},
        )
        assert res.status_code == 201, res.text
        body = res.json()
        assert body['detected_crop'] == 'black pepper'
        assert body['plant']['name'] == 'Black Pepper Field Log'
        obs = body['observation']
        assert obs['disease'].startswith('Black Pepper — ')
        assert obs['predictor'] == 'bioclip-openworld-fusion-v1'
        assert obs['diagnosis']['plant_common_name'] == 'Black Pepper'
        assert obs['diagnosis']['plant_scientific_name'] == 'Piper nigrum'
        assert len(obs['diagnosis']['treatment_steps']) >= 3

        plant_id = body['plant']['id']
        history = client.get(f'/plants/{plant_id}/observations').json()
        assert len(history) == 1
        assert history[0]['diagnosis'] == obs['diagnosis']

        video_res = client.get(f"/observations/{obs['id']}/treatment-video.mp4")
        assert video_res.status_code == 200
        assert video_res.headers['content-type'] == 'video/mp4'
        assert len(video_res.content) > 1000

        deleted = client.delete(f"/plants/{plant_id}/observations/{obs['id']}")
        assert deleted.status_code == 200
        assert not (tmp_path / 'uploads' / 'diagnoses' / f"{obs['id']}.json").exists()
        assert not (tmp_path / 'treatment_videos' / 'observations' / f"{obs['id']}.mp4").exists()


def test_gemini_vision_ai_and_runtime_key_config(tmp_path):
    ckpt = _make_multicrop_ckpt(tmp_path)
    fake_res = VisionAnalysisResult(
        is_plant=True,
        plant_common_name='Black Pepper',
        plant_scientific_name='Piper nigrum',
        plant_part='leaf',
        is_healthy=False,
        condition_name='Anthracnose / Fungal Leaf Spot',
        causal_agent='Colletotrichum gloeosporioides',
        confidence=91.5,
        summary='Identified a Black Pepper leaf showing circular brown fungal spots.',
        symptoms=['Circular dark brown leaf spots', 'Yellow chlorotic border'],
        treatment_steps=['Prune affected leaves', 'Water only at soil level'],
        prevention_steps=['Improve vine spacing'],
        model='gemini-2.5-flash',
    )
    vision = FakeVisionAnalyzer(tmp_path / 'uploads' / 'vision_config.json', result=fake_res)
    app = main.create_app(
        tmp_path / 'journal.db',
        tmp_path / 'uploads',
        checkpoint_path=tmp_path / 'missing_tomato.pt',
        multicrop_checkpoint_path=ckpt,
        plant_verifier=SuitableStub(),
        vision_analyzer=vision,
    )
    with TestClient(app) as client:
        health = client.get('/health').json()
        assert health['vision_ai_configured'] is True
        assert health['vision_provider'] == 'gemini'
        assert health['vision_key_hint'] == '...1234'
        assert 'AIza' not in str(health)

        req_id = str(uuid4())
        res = client.post(
            '/quick-scan',
            files={'image': ('pepper.png', _png_bytes(), 'image/png')},
            data={'request_id': req_id},
        )
        assert res.status_code == 201, res.text
        body = res.json()
        assert body['detected_crop'] == 'black pepper'
        obs = body['observation']
        assert obs['disease'] == 'Black Pepper — Anthracnose / Fungal Leaf Spot'
        assert obs['predictor'] == 'gemini-vision:gemini-2.5-flash'
        assert obs['diagnosis']['causal_agent'] == 'Colletotrichum gloeosporioides'
        assert obs['diagnosis']['prevention_steps'] == ['Improve vine spacing']

        replay = client.post(
            '/quick-scan',
            files={'image': ('pepper.png', _png_bytes(), 'image/png')},
            data={'request_id': req_id},
        )
        assert replay.status_code == 200
        assert replay.json()['observation']['diagnosis'] == obs['diagnosis']

        cleared = client.post('/vision-config', json={'api_key': ''})
        assert cleared.status_code == 200
        assert cleared.json()['configured'] is False


def test_gemini_vision_error_falls_back_cleanly_to_bioclip_offline(tmp_path):
    ckpt = _make_multicrop_ckpt(tmp_path)
    openworld = StubOpenWorldClassifier([
        SpeciesCandidate('mango', 'Mango', 'Mangifera indica', False, 0.36),
    ])
    failing_vision = FakeVisionAnalyzer(
        tmp_path / 'uploads' / 'vision_config.json',
        error=VisionAIError('quota exceeded'),
    )
    app = main.create_app(
        tmp_path / 'journal.db',
        tmp_path / 'uploads',
        checkpoint_path=tmp_path / 'missing_tomato.pt',
        multicrop_checkpoint_path=ckpt,
        plant_verifier=SuitableStub(),
        openworld_classifier=openworld,
        vision_analyzer=failing_vision,
    )
    with TestClient(app) as client:
        res = client.post(
            '/quick-scan',
            files={'image': ('mango.png', _png_bytes(), 'image/png')},
            data={'request_id': str(uuid4())},
        )
        assert res.status_code == 201, res.text
        body = res.json()
        assert body['detected_crop'] == 'mango'
        assert body['observation']['predictor'] == 'bioclip-openworld-fusion-v1'
        assert body['observation']['diagnosis']['plant_scientific_name'] == 'Mangifera indica'
