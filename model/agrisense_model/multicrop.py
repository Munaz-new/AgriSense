"""Multi-crop plant disease classifier supporting MobileNetV2 (38-class) and Kaggle CNN_NeuralNet checkpoints."""
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
import torch
from torch import nn
from torchvision import models

from .segmentation import TomatoSeveritySegmenter

MULTICROP_ARCHITECTURE = 'plantvillage-38-v1'

DEFAULT_MULTICROP_CLASSES: tuple[str, ...] = (
    'Apple___Apple_scab',
    'Apple___Black_rot',
    'Apple___Cedar_apple_rust',
    'Apple___healthy',
    'Blueberry___healthy',
    'Cherry_(including_sour)___Powdery_mildew',
    'Cherry_(including_sour)___healthy',
    'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot',
    'Corn_(maize)___Common_rust_',
    'Corn_(maize)___Northern_Leaf_Blight',
    'Corn_(maize)___healthy',
    'Grape___Black_rot',
    'Grape___Esca_(Black_Measles)',
    'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)',
    'Grape___healthy',
    'Orange___Haunglongbing_(Citrus_greening)',
    'Peach___Bacterial_spot',
    'Peach___healthy',
    'Pepper,_bell___Bacterial_spot',
    'Pepper,_bell___healthy',
    'Potato___Early_blight',
    'Potato___Late_blight',
    'Potato___healthy',
    'Raspberry___healthy',
    'Soybean___healthy',
    'Squash___Powdery_mildew',
    'Strawberry___Leaf_scorch',
    'Strawberry___healthy',
    'Tomato___Bacterial_spot',
    'Tomato___Early_blight',
    'Tomato___Late_blight',
    'Tomato___Leaf_Mold',
    'Tomato___Septoria_leaf_spot',
    'Tomato___Spider_mites Two-spotted_spider_mite',
    'Tomato___Target_Spot',
    'Tomato___Tomato_Yellow_Leaf_Curl_Virus',
    'Tomato___Tomato_mosaic_virus',
    'Tomato___healthy',
)

_CROP_ALIASES: dict[str, str] = {
    'apple': 'apple',
    'blueberry': 'blueberry',
    'cherry': 'cherry',
    'cherry_(including_sour)': 'cherry',
    'corn': 'corn',
    'corn_(maize)': 'corn',
    'maize': 'corn',
    'grape': 'grape',
    'orange': 'orange',
    'citrus': 'orange',
    'peach': 'peach',
    'pepper': 'pepper',
    'bell pepper': 'pepper',
    'pepper,_bell': 'pepper',
    'potato': 'potato',
    'raspberry': 'raspberry',
    'soybean': 'soybean',
    'squash': 'squash',
    'strawberry': 'strawberry',
    'tomato': 'tomato',
}


def normalize_crop_name(value: str | None) -> str | None:
    if not value:
        return None
    cleaned = value.strip().lower()
    if not cleaned:
        return None
    if cleaned in _CROP_ALIASES:
        return _CROP_ALIASES[cleaned]
    prefix = cleaned.split('___', 1)[0]
    return _CROP_ALIASES.get(prefix, cleaned)


def class_crop_name(label: str) -> str:
    prefix = label.split('___', 1)[0].strip().lower()
    return _CROP_ALIASES.get(prefix, prefix)


def _conv_block(in_channels: int, out_channels: int, pool: bool = False) -> nn.Sequential:
    layers: list[nn.Module] = [
        nn.Conv2d(in_channels, out_channels, kernel_size=3, padding=1),
        nn.BatchNorm2d(out_channels),
        nn.ReLU(inplace=True),
    ]
    if pool:
        layers.append(nn.MaxPool2d(4))
    return nn.Sequential(*layers)


class CNNNeuralNet(nn.Module):
    """Exact PyTorch layout of the Kaggle ResNet-style leaf classifier."""

    def __init__(self, in_channels: int = 3, num_diseases: int = len(DEFAULT_MULTICROP_CLASSES)):
        super().__init__()
        self.conv1 = _conv_block(in_channels, 64)
        self.conv2 = _conv_block(64, 128, pool=True)
        self.res1 = nn.Sequential(_conv_block(128, 128), _conv_block(128, 128))
        self.conv3 = _conv_block(128, 256, pool=True)
        self.conv4 = _conv_block(256, 512, pool=True)
        self.res2 = nn.Sequential(_conv_block(512, 512), _conv_block(512, 512))
        self.classifier = nn.Sequential(
            nn.MaxPool2d(4),
            nn.Flatten(),
            nn.Linear(512, num_diseases),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        out = self.conv1(x)
        out = self.conv2(out)
        out = self.res1(out) + out
        out = self.conv3(out)
        out = self.conv4(out)
        out = self.res2(out) + out
        return self.classifier(out)


def _build_mobilenet_v2(num_classes: int) -> nn.Module:
    model = models.mobilenet_v2(weights=None)
    model.classifier[1] = nn.Sequential(
        nn.Dropout(0.2),
        nn.Linear(model.classifier[1].in_features, num_classes),
    )
    return model


class MultiCropClassifier:
    """Loads a 38-class multi-crop checkpoint (MobileNetV2 or Kaggle CNN_NeuralNet) with severity measurement."""

    def __init__(self, checkpoint: Path, enable_severity: bool = True):
        payload = torch.load(Path(checkpoint), map_location='cpu', weights_only=True)
        if isinstance(payload, dict) and 'state_dict' in payload:
            state_dict = payload['state_dict']
            classes = tuple(payload.get('classes') or DEFAULT_MULTICROP_CLASSES)
            architecture = payload.get('architecture') or (
                'mobilenet_v2' if 'classifier.1.1.weight' in state_dict else 'CNN_NeuralNet'
            )
            default_size = 224 if architecture == 'mobilenet_v2' else 256
            image_size = int(payload.get('image_size', default_size))
            in_channels = int(payload.get('in_channels', 3))
            mean = payload.get('normalize_mean') or ([0.485, 0.456, 0.406] if architecture == 'mobilenet_v2' else None)
            std = payload.get('normalize_std') or ([0.229, 0.224, 0.225] if architecture == 'mobilenet_v2' else None)
        elif isinstance(payload, dict):
            state_dict = payload
            classes = DEFAULT_MULTICROP_CLASSES
            architecture = 'mobilenet_v2' if 'classifier.1.1.weight' in state_dict else 'CNN_NeuralNet'
            image_size = 224 if architecture == 'mobilenet_v2' else 256
            in_channels = 3
            mean = [0.485, 0.456, 0.406] if architecture == 'mobilenet_v2' else None
            std = [0.229, 0.224, 0.225] if architecture == 'mobilenet_v2' else None
        else:
            raise ValueError('Unsupported multi-crop checkpoint format.')

        if not classes:
            raise ValueError('Multi-crop checkpoint contains no class names.')
        self.classes = classes
        self.architecture = architecture
        self.image_size = image_size
        self._mean = torch.tensor(mean, dtype=torch.float32).view(3, 1, 1) if mean else None
        self._std = torch.tensor(std, dtype=torch.float32).view(3, 1, 1) if std else None

        if architecture == 'mobilenet_v2':
            self.model = _build_mobilenet_v2(len(self.classes))
        elif architecture == 'CNN_NeuralNet':
            self.model = CNNNeuralNet(in_channels=in_channels, num_diseases=len(self.classes))
        else:
            raise ValueError(f'Unsupported multi-crop architecture: {architecture}')

        self.model.load_state_dict(state_dict, strict=True)
        self.model.eval()
        self.supported_crops = tuple(sorted({class_crop_name(label) for label in self.classes}))
        self.segmenter = TomatoSeveritySegmenter() if enable_severity else None

    def predict(self, image: bytes, crop_filter: str | None = None) -> dict:
        with Image.open(BytesIO(image)) as decoded:
            rgb = ImageOps.exif_transpose(decoded).convert('RGB')
            pil_image = rgb.copy()
            resized = rgb.resize((self.image_size, self.image_size), Image.Resampling.BILINEAR)
            array = np.asarray(resized, dtype=np.float32) / 255.0
        tensor = torch.from_numpy(array).permute(2, 0, 1)
        if self._mean is not None and self._std is not None:
            tensor = (tensor - self._mean) / self._std
        tensor = tensor.unsqueeze(0)

        with torch.inference_mode():
            logits = self.model(tensor)
            if (
                not isinstance(logits, torch.Tensor)
                or logits.shape != (1, len(self.classes))
                or not logits.is_floating_point()
                or not torch.isfinite(logits).all()
            ):
                raise ValueError('Multi-crop model produced invalid logits.')
            probabilities = torch.softmax(logits, dim=1)[0]
        if not torch.isfinite(probabilities).all():
            raise ValueError('Multi-crop model produced invalid probabilities.')

        normalized = normalize_crop_name(crop_filter)
        if normalized:
            candidate_indices = [i for i, label in enumerate(self.classes) if class_crop_name(label) == normalized]
            if not candidate_indices:
                raise ValueError(f'Crop "{crop_filter}" is not supported by this multi-crop checkpoint.')
            crop_probs = torch.softmax(logits[0, candidate_indices], dim=0)
            best_pos = int(crop_probs.argmax())
            index = candidate_indices[best_pos]
            confidence = float(crop_probs[best_pos]) * 100.0
        else:
            index = int(probabilities.argmax())
            confidence = float(probabilities[index]) * 100.0
        disease_name = self.classes[index]

        severity_value = None
        severity_source = None
        severity_method = None
        severity_version = None
        severity_scale = None
        if self.segmenter is not None:
            meas = self.segmenter.measure(pil_image, disease=disease_name)
            if meas.is_valid:
                severity_value = meas.severity
                severity_source = 'TomatoSeveritySegmenter'
                severity_method = 'dual_stage_leaf_lesion_ratio'
                severity_version = 'v1-experimental'
                severity_scale = 'percentage_leaf_area'

        return {
            'disease': disease_name,
            'severity': severity_value,
            'confidence': confidence,
            'predictor': f'{MULTICROP_ARCHITECTURE}:{self.architecture}',
            'is_mock': False,
            'severity_source': severity_source,
            'severity_method': severity_method,
            'severity_version': severity_version,
            'severity_scale': severity_scale,
        }
