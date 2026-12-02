from io import BytesIO

from PIL import Image
import pytest
import timm
import torch

from model.agrisense_model.fruit import DEFAULT_FRUIT_CLASSES, FRUIT_ARCHITECTURE, FruitClassifier
from model.agrisense_model.multicrop import (
    CNNNeuralNet,
    DEFAULT_MULTICROP_CLASSES,
    MULTICROP_ARCHITECTURE,
    MultiCropClassifier,
)


def _sample_png() -> bytes:
    buf = BytesIO()
    Image.new('RGB', (256, 256), (40, 140, 50)).save(buf, format='PNG')
    return buf.getvalue()


def test_multicrop_classifier_loads_kaggle_checkpoint_and_filters_crop(tmp_path):
    net = CNNNeuralNet(in_channels=3, num_diseases=len(DEFAULT_MULTICROP_CLASSES))
    ckpt = tmp_path / 'plant_diseases_38.pt'
    torch.save({
        'architecture': 'CNN_NeuralNet',
        'in_channels': 3,
        'image_size': 256,
        'classes': list(DEFAULT_MULTICROP_CLASSES),
        'state_dict': net.state_dict(),
    }, ckpt)

    classifier = MultiCropClassifier(ckpt)
    assert 'apple' in classifier.supported_crops
    assert 'tomato' in classifier.supported_crops
    assert len(classifier.supported_crops) == 14

    apple_pred = classifier.predict(_sample_png(), crop_filter='apple')
    assert apple_pred['disease'].startswith('Apple___')
    assert 0.0 <= apple_pred['confidence'] <= 100.0
    assert apple_pred['is_mock'] is False
    assert apple_pred['predictor'] == f'{MULTICROP_ARCHITECTURE}:CNN_NeuralNet'
    assert apple_pred['severity'] is not None
    assert apple_pred['severity_source'] == 'TomatoSeveritySegmenter'

    any_pred = classifier.predict(_sample_png())
    assert any_pred['disease'] in DEFAULT_MULTICROP_CLASSES

    with pytest.raises(ValueError, match='not supported'):
        classifier.predict(_sample_png(), crop_filter='banana')


def test_fruit_classifier_loads_and_filters_fruit(tmp_path):
    net = timm.create_model('convnext_tiny', pretrained=False, num_classes=len(DEFAULT_FRUIT_CLASSES))
    ckpt = tmp_path / 'fruit_freshness_16.pt'
    torch.save({
        'architecture': 'timm_convnext_tiny',
        'image_size': 224,
        'classes': list(DEFAULT_FRUIT_CLASSES),
        'state_dict': net.state_dict(),
    }, ckpt)

    classifier = FruitClassifier(ckpt)
    assert 'grape' in classifier.supported_fruits
    assert 'apple' in classifier.supported_fruits
    assert len(classifier.supported_fruits) == 8

    pred = classifier.predict(_sample_png(), crop_filter='grape')
    assert pred['disease'] in {'fresh_grape', 'rotten_grape'}
    assert pred['severity'] is None
    assert pred['predictor'] == FRUIT_ARCHITECTURE
    assert 0.0 <= pred['confidence'] <= 100.0
