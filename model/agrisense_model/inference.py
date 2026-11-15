from io import BytesIO
from pathlib import Path
from PIL import Image
import torch
from .checkpoints import ARCHITECTURE, load_checkpoint
from .data import preprocess
from .segmentation import TomatoSeveritySegmenter


class CropClassifier:
    """Image-only classifier with integrated pixel severity measurement."""
    def __init__(self, checkpoint: Path, expected_config=None, enable_severity: bool = True):
        self.model, self.config, self.metadata = load_checkpoint(checkpoint, expected_config=expected_config)
        self.enable_severity = enable_severity
        self.segmenter = TomatoSeveritySegmenter() if enable_severity else None

    def predict(self, image: bytes) -> dict:
        with Image.open(BytesIO(image)) as decoded:
            tensor = preprocess(decoded, self.config.image_size, augment=False).unsqueeze(0)
            pil_image = decoded.copy()
        with torch.inference_mode():
            logits = self.model(tensor)
            if (not isinstance(logits, torch.Tensor)
                    or logits.shape != (1, self.config.num_classes)
                    or not logits.is_floating_point() or not torch.isfinite(logits).all()):
                raise ValueError('Model produced invalid logits for the configured class mapping.')
            probabilities = torch.softmax(logits, dim=1)[0]
        if not torch.isfinite(probabilities).all():
            raise ValueError('Model produced invalid probabilities.')
        index = int(probabilities.argmax())
        disease_name = self.config.class_names[index]

        # Pixel-level disease severity measurement (experimental)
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

        return {'disease': disease_name, 'severity': severity_value,
                'confidence': float(probabilities[index]) * 100,
                'predictor': ARCHITECTURE, 'is_mock': False,
                'severity_source': severity_source,
                'severity_method': severity_method,
                'severity_version': severity_version,
                'severity_scale': severity_scale}


TomatoClassifier = CropClassifier  # Compatibility alias for the existing backend adapter.
