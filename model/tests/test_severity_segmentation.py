"""Tests for AgriSense AI Disease Severity Measurement engine."""
from pathlib import Path
import numpy as np
from PIL import Image
import pytest

from model.agrisense_model.segmentation import TomatoSeveritySegmenter, SeverityResult

FIXTURES_DIR = Path(__file__).resolve().parents[2] / "backend/tests/fixtures"


@pytest.fixture
def segmenter():
    return TomatoSeveritySegmenter()


@pytest.fixture
def healthy_leaf():
    path = FIXTURES_DIR / "tomato_leaf_healthy.jpg"
    with Image.open(path) as img:
        return img.convert("RGB")


@pytest.fixture
def diseased_leaf():
    path = FIXTURES_DIR / "tomato_leaf_bacterial_spot.jpg"
    with Image.open(path) as img:
        return img.convert("RGB")


def test_segment_leaf_detects_foliage(segmenter, healthy_leaf):
    mask, coverage = segmenter.segment_leaf(healthy_leaf)
    assert isinstance(mask, np.ndarray)
    assert mask.dtype == bool
    assert coverage > 0.15  # Leaf must cover significant area
    assert np.sum(mask) > 1000


def test_physical_inclusion_constraint(segmenter, diseased_leaf):
    """Lesion mask must be a strict subset of the leaf mask."""
    leaf_mask, _ = segmenter.segment_leaf(diseased_leaf)
    lesion_mask, _ = segmenter.segment_lesions(diseased_leaf, leaf_mask, disease="Tomato___Bacterial_spot")
    
    # Any lesion pixel must also be a leaf pixel
    assert np.all(leaf_mask[lesion_mask]), "Found lesion pixels outside the segmented leaf mask!"
    assert np.sum(lesion_mask) <= np.sum(leaf_mask)


def test_healthy_leaf_yields_zero_severity(segmenter, healthy_leaf):
    """A healthy classification must guarantee 0.0% severity with zero lesion pixels."""
    res = segmenter.measure(healthy_leaf, disease="Tomato___healthy")
    assert res.is_valid is True
    assert res.severity == 0.0
    assert res.lesion_pixels == 0
    assert res.leaf_pixels > 0
    assert res.rejection_reason is None


def test_diseased_leaf_yields_positive_severity(segmenter, diseased_leaf):
    """A diseased leaf must produce positive severity within [0.0, 100.0]."""
    res = segmenter.measure(diseased_leaf, disease="Tomato___Bacterial_spot")
    assert res.is_valid is True
    assert res.severity is not None
    assert 0.0 < res.severity <= 100.0
    assert res.lesion_pixels > 0
    assert res.leaf_pixels >= res.lesion_pixels
    # Check severity formula exactly
    expected_severity = round((float(res.lesion_pixels) / float(res.leaf_pixels)) * 100.0, 2)
    assert res.severity == expected_severity


def test_rejection_on_insufficient_leaf_area(segmenter):
    """An image with negligible foliage (<5% coverage) must be rejected."""
    # Blank image (pure white background)
    blank = Image.new("RGB", (300, 300), (240, 240, 240))
    res = segmenter.measure(blank, disease="Tomato___Early_blight")
    assert res.is_valid is False
    assert res.severity is None
    assert res.rejection_reason == "insufficient_leaf_area"
    assert res.leaf_coverage < 5.0


def test_overlay_generation(segmenter, diseased_leaf):
    """Overlay generator must return an RGBA image matching input dimensions."""
    leaf_mask, _ = segmenter.segment_leaf(diseased_leaf)
    lesion_mask, _ = segmenter.segment_lesions(diseased_leaf, leaf_mask, disease="Tomato___Bacterial_spot")
    overlay = segmenter.generate_overlay(diseased_leaf, leaf_mask, lesion_mask)
    
    assert isinstance(overlay, Image.Image)
    assert overlay.mode == "RGBA"
    assert overlay.size == diseased_leaf.size

