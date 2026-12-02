"""Fruit health and spoilage/rot classifier backed by ConvNeXt-Tiny."""
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
import timm
import torch

FRUIT_ARCHITECTURE = 'fruit-convnext-16-v1'

DEFAULT_FRUIT_CLASSES: tuple[str, ...] = (
    'fresh_apple',
    'fresh_banana',
    'fresh_grape',
    'fresh_guava',
    'fresh_jujube',
    'fresh_orange',
    'fresh_pomegranate',
    'fresh_strawberry',
    'rotten_apple',
    'rotten_banana',
    'rotten_grape',
    'rotten_guava',
    'rotten_jujube',
    'rotten_orange',
    'rotten_pomegranate',
    'rotten_strawberry',
)


def fruit_crop_name(label: str) -> str:
    return label.split('_', 1)[1].strip().lower() if '_' in label else label.strip().lower()


class FruitClassifier:
    """Loads a ConvNeXt-Tiny checkpoint for fresh vs rotten/diseased fruit classification."""

    def __init__(self, checkpoint: Path):
        payload = torch.load(Path(checkpoint), map_location='cpu', weights_only=True)
        if not isinstance(payload, dict) or 'state_dict' not in payload:
            raise ValueError('Unsupported fruit checkpoint format.')
        self.classes = tuple(payload.get('classes') or DEFAULT_FRUIT_CLASSES)
        self.image_size = int(payload.get('image_size', 224))
        mean = payload.get('normalize_mean') or [0.485, 0.456, 0.406]
        std = payload.get('normalize_std') or [0.229, 0.224, 0.225]
        self._mean = torch.tensor(mean, dtype=torch.float32).view(3, 1, 1)
        self._std = torch.tensor(std, dtype=torch.float32).view(3, 1, 1)
        self.model = timm.create_model('convnext_tiny', pretrained=False, num_classes=len(self.classes))
        self.model.load_state_dict(payload['state_dict'], strict=True)
        self.model.eval()
        self.supported_fruits = tuple(sorted({fruit_crop_name(label) for label in self.classes}))

    def predict(self, image: bytes, crop_filter: str | None = None) -> dict:
        with Image.open(BytesIO(image)) as decoded:
            rgb = ImageOps.exif_transpose(decoded).convert('RGB')
            resized = rgb.resize((self.image_size, self.image_size), Image.Resampling.BICUBIC)
            array = np.asarray(resized, dtype=np.float32) / 255.0
        tensor = (torch.from_numpy(array).permute(2, 0, 1) - self._mean) / self._std
        tensor = tensor.unsqueeze(0)

        with torch.inference_mode():
            logits = self.model(tensor)
            if (
                not isinstance(logits, torch.Tensor)
                or logits.shape != (1, len(self.classes))
                or not logits.is_floating_point()
                or not torch.isfinite(logits).all()
            ):
                raise ValueError('Fruit model produced invalid logits.')
            probabilities = torch.softmax(logits, dim=1)[0]
        if not torch.isfinite(probabilities).all():
            raise ValueError('Fruit model produced invalid probabilities.')

        normalized = (crop_filter or '').strip().lower()
        if normalized:
            candidate_indices = [i for i, label in enumerate(self.classes) if fruit_crop_name(label) == normalized]
            if not candidate_indices:
                raise ValueError(f'Fruit "{crop_filter}" is not supported by this fruit checkpoint.')
            fruit_probs = torch.softmax(logits[0, candidate_indices], dim=0)
            best_pos = int(fruit_probs.argmax())
            index = candidate_indices[best_pos]
            confidence = float(fruit_probs[best_pos]) * 100.0
        else:
            index = int(probabilities.argmax())
            confidence = float(probabilities[index]) * 100.0

        return {
            'disease': self.classes[index],
            'severity': None,
            'confidence': confidence,
            'predictor': FRUIT_ARCHITECTURE,
            'is_mock': False,
            'severity_source': None,
            'severity_method': None,
            'severity_version': None,
            'severity_scale': None,
        }
