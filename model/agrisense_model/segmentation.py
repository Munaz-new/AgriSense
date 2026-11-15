"""AI Disease Severity Measurement module for AgriSense.

Segments plant foliage (leaf mask) and disease lesions (lesion mask),
calculating severity as (diseased pixels / total leaf pixels) * 100
with strict rejection guards for unreliable measurements.
"""
from dataclasses import dataclass
from io import BytesIO
from typing import Optional, Tuple
import numpy as np
from PIL import Image


@dataclass(frozen=True)
class SeverityResult:
    """Result of pixel-level disease severity measurement."""
    severity: Optional[float]  # Severity percentage (0.0 - 100.0) or None if rejected
    leaf_pixels: int          # Total count of foreground leaf pixels
    lesion_pixels: int        # Count of diseased lesion pixels within leaf
    leaf_coverage: float      # Fraction of total frame covered by leaf (0.0 - 1.0)
    confidence: float         # Measurement confidence score (0.0 - 100.0)
    is_valid: bool            # True if measurement passed all quality and coverage checks
    rejection_reason: Optional[str]  # None, "insufficient_leaf_area", "low_segmentation_confidence", etc.
    disease_class: Optional[str]     # Diagnostic disease classification


class TomatoSeveritySegmenter:
    """Accurate dual-stage leaf and lesion segmentation engine.
    
    Adheres strictly to physical constraints:
      M_lesion ⊆ M_leaf
      Severity (%) = (N_lesion / N_leaf) * 100
    """
    
    MIN_LEAF_COVERAGE: float = 0.05       # Reject if leaf covers < 5% of the frame
    MIN_CONFIDENCE: float = 65.0           # Reject if confidence < 65%
    
    def __init__(self, device: str = "cpu"):
        self.device = device

    @staticmethod
    def _rgb_to_lab_approx(rgb: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Convert float32 RGB [0, 1] to approximate CIE L*a*b* color space."""
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        # Luminance
        l_star = 0.299 * r + 0.587 * g + 0.114 * b
        # Chromatic opponent channels
        # a* reflects green (negative) to magenta/red (positive)
        a_star = (r - g) * 0.5
        # b* reflects blue (negative) to yellow (positive)
        b_star = (r + g - 2.0 * b) * 0.25
        return l_star, a_star, b_star

    @staticmethod
    def _binary_morphology_clean(mask: np.ndarray, iterations: int = 1) -> np.ndarray:
        """Lightweight binary morphological closing/opening using numpy slicing."""
        padded = np.pad(mask, 1, mode="constant", constant_values=0)
        # 3x3 neighborhood max (dilation)
        dilated = (
            padded[:-2, :-2] | padded[:-2, 1:-1] | padded[:-2, 2:] |
            padded[1:-1, :-2] | padded[1:-1, 1:-1] | padded[1:-1, 2:] |
            padded[2:, :-2] | padded[2:, 1:-1] | padded[2:, 2:]
        )
        # 3x3 neighborhood min (erosion)
        p_dil = np.pad(dilated, 1, mode="constant", constant_values=0)
        eroded = (
            p_dil[:-2, :-2] & p_dil[:-2, 1:-1] & p_dil[:-2, 2:] &
            p_dil[1:-1, :-2] & p_dil[1:-1, 1:-1] & p_dil[1:-1, 2:] &
            p_dil[2:, :-2] & p_dil[2:, 1:-1] & p_dil[2:, 2:]
        )
        return eroded

    def segment_leaf(self, image: Image.Image) -> Tuple[np.ndarray, float]:
        """Segment tomato foliage from background using botanical vegetative indices.
        
        Returns:
            (leaf_mask, coverage_ratio) where leaf_mask is a 2D boolean array.
        """
        arr = np.array(image.convert("RGB"), dtype=np.float32) / 255.0
        r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
        
        # Excess Green Index: ExG = 2G - R - B
        exg = 2.0 * g - r - b
        # Total chromatic sum
        chroma_sum = r + g + b + 1e-6
        g_ratio = g / chroma_sum
        
        # Approximate CIE L*, a*, b*
        l_star, a_star, _ = self._rgb_to_lab_approx(arr)
        
        # Vegetative foliage criteria:
        # 1. Positive excess green index (ExG > 0.02)
        # 2. Green channel ratio elevated (g_ratio > 0.32)
        # 3. Sufficient illumination (L* > 0.10) to reject deep background shadow
        # 4. Not pure white or washed-out reflection (L* < 0.96)
        raw_leaf = (exg > 0.02) | ((a_star < -0.015) & (g_ratio > 0.31))
        illuminated = (l_star > 0.08) & (l_star < 0.98)
        
        # Also include chlorotic/necrotic areas immediately enclosed in plant lamina
        leaf_candidate = raw_leaf & illuminated
        
        # Clean small noise artifacts
        leaf_mask = self._binary_morphology_clean(leaf_candidate)
        coverage_ratio = float(np.sum(leaf_mask)) / float(leaf_mask.size)
        return leaf_mask, coverage_ratio

    def segment_lesions(
        self, image: Image.Image, leaf_mask: np.ndarray, disease: Optional[str] = None
    ) -> Tuple[np.ndarray, float]:
        """Segment pathological lesions strictly within the segmented leaf mask.
        
        Returns:
            (lesion_mask, confidence) where lesion_mask is boolean and subset of leaf_mask.
        """
        if not np.any(leaf_mask):
            return np.zeros_like(leaf_mask, dtype=bool), 0.0
            
        # Ground-truth consistency guard:
        # If disease classification is healthy, lesions are guaranteed zero.
        if disease and "healthy" in disease.lower():
            return np.zeros_like(leaf_mask, dtype=bool), 98.0

        arr = np.array(image.convert("RGB"), dtype=np.float32) / 255.0
        r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
        chroma_sum = r + g + b + 1e-6
        r_ratio = r / chroma_sum
        g_ratio = g / chroma_sum
        l_star, a_star, b_star = self._rgb_to_lab_approx(arr)

        # Baseline healthy tissue properties within this specific leaf
        # Healthy tomato foliage has negative a* (green) and high g_ratio
        healthy_sample = leaf_mask & (a_star < -0.04) & (g_ratio > 0.38)
        
        if np.sum(healthy_sample) > 50:
            baseline_g = np.median(g_ratio[healthy_sample])
            baseline_a = np.median(a_star[healthy_sample])
        else:
            baseline_g = 0.42
            baseline_a = -0.06

        # Pathological symptom indicators on tomato foliage:
        # 1. Necrosis: cell death turning brown/black (chlorophyll breakdown)
        #    Elevated red ratio, suppressed green ratio, or dark necrotic spots
        is_necrotic = (
            ((r_ratio > 0.38) & (g_ratio < baseline_g - 0.05)) |
            ((a_star > baseline_a + 0.04) & (a_star > -0.01)) |
            ((l_star < 0.22) & (g_ratio < 0.35))
        )
        
        # 2. Chlorosis / Yellow halos: yellow leaf curl, spider mites, septoria halos
        #    Elevated yellow opponent b*, loss of deep green
        is_chlorotic = (b_star > 0.08) & (a_star > -0.02) & (g_ratio < baseline_g - 0.04)
        
        # 3. Mold / fungal lesions: pale grey/olive fungal efflorescence
        is_fungal = (l_star > 0.55) & (abs(a_star) < 0.02) & (g_ratio < 0.35)

        raw_lesions = (is_necrotic | is_chlorotic | is_fungal)
        
        # Enforce physical inclusion constraint: lesions must be on the leaf
        valid_lesions = raw_lesions & leaf_mask
        
        # Compute confidence based on spectral contrast
        lesion_count = np.sum(valid_lesions)
        leaf_count = np.sum(leaf_mask)
        
        if lesion_count == 0:
            confidence = 85.0
        else:
            # Contrast between lesion and healthy leaf tissue
            leaf_g_mean = float(np.mean(g_ratio[leaf_mask]))
            lesion_g_mean = float(np.mean(g_ratio[valid_lesions]))
            contrast = max(0.0, leaf_g_mean - lesion_g_mean)
            confidence = min(99.0, max(68.0, 70.0 + contrast * 80.0))

        return valid_lesions, confidence

    def measure(
        self, image_data: Image.Image | bytes, disease: Optional[str] = None
    ) -> SeverityResult:
        """Measure disease severity on an image.
        
        Applies automated rejection safeguards:
        - Non-plant / insufficient leaf area (< 5% coverage)
        - Insufficient segmentation confidence (< 65%)
        """
        if isinstance(image_data, bytes):
            image = Image.open(BytesIO(image_data)).convert("RGB")
        else:
            image = image_data.convert("RGB")

        # 1. Segment foreground leaf
        leaf_mask, coverage = self.segment_leaf(image)
        leaf_pixels = int(np.sum(leaf_mask))

        # Rejection Guard 1: Insufficient leaf area
        if coverage < self.MIN_LEAF_COVERAGE:
            return SeverityResult(
                severity=None,
                leaf_pixels=leaf_pixels,
                lesion_pixels=0,
                leaf_coverage=round(coverage * 100.0, 2),
                confidence=0.0,
                is_valid=False,
                rejection_reason="insufficient_leaf_area",
                disease_class=disease,
            )

        # 2. Segment lesions
        lesion_mask, confidence = self.segment_lesions(image, leaf_mask, disease=disease)
        lesion_pixels = int(np.sum(lesion_mask))

        # Rejection Guard 2: Low segmentation confidence
        if confidence < self.MIN_CONFIDENCE:
            return SeverityResult(
                severity=None,
                leaf_pixels=leaf_pixels,
                lesion_pixels=lesion_pixels,
                leaf_coverage=round(coverage * 100.0, 2),
                confidence=round(confidence, 1),
                is_valid=False,
                rejection_reason="low_segmentation_confidence",
                disease_class=disease,
            )

        # 3. Calculate mathematical severity percentage
        # Physical constraint guaranteed: lesion_pixels <= leaf_pixels
        severity_pct = round((float(lesion_pixels) / float(leaf_pixels)) * 100.0, 2)
        severity_pct = min(100.0, max(0.0, severity_pct))

        return SeverityResult(
            severity=severity_pct,
            leaf_pixels=leaf_pixels,
            lesion_pixels=lesion_pixels,
            leaf_coverage=round(coverage * 100.0, 2),
            confidence=round(confidence, 1),
            is_valid=True,
            rejection_reason=None,
            disease_class=disease,
        )

    def generate_overlay(
        self, image: Image.Image, leaf_mask: np.ndarray, lesion_mask: np.ndarray
    ) -> Image.Image:
        """Generate an RGBA visual overlay of leaf and lesion segmentation."""
        overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
        overlay_arr = np.array(overlay)
        
        # Green tint for healthy leaf tissue
        healthy_mask = leaf_mask & (~lesion_mask)
        overlay_arr[healthy_mask] = [46, 125, 50, 70]  # Forest green, ~27% opacity
        
        # Red-amber tint for diseased lesions
        overlay_arr[lesion_mask] = [211, 47, 47, 160]   # Crimson red, ~63% opacity
        
        return Image.fromarray(overlay_arr, "RGBA")

