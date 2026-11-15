"""Benchmark and validate TomatoSeveritySegmenter against ground-truth segmentation masks."""
import glob
import json
import os
import sys
from pathlib import Path
import numpy as np
from PIL import Image

# Ensure repository root is on sys.path
repo_root = Path(__file__).resolve().parents[1]
if str(repo_root) not in sys.path:
    sys.path.insert(0, str(repo_root))

from model.agrisense_model.segmentation import TomatoSeveritySegmenter


def compute_metrics(pred_mask: np.ndarray, gt_mask: np.ndarray):
    """Compute IoU, Dice, Precision, and Recall between binary masks."""
    p = pred_mask.astype(bool)
    g = gt_mask.astype(bool)
    
    tp = np.sum(p & g)
    fp = np.sum(p & (~g))
    fn = np.sum((~p) & g)
    tn = np.sum((~p) & (~g))
    
    # If both are empty (e.g. healthy leaf with 0 lesions), perfect score
    if np.sum(p) == 0 and np.sum(g) == 0:
        return {"iou": 1.0, "dice": 1.0, "precision": 1.0, "recall": 1.0}
        
    denom_iou = tp + fp + fn
    iou = float(tp) / float(denom_iou) if denom_iou > 0 else 0.0
    
    denom_dice = 2 * tp + fp + fn
    dice = float(2 * tp) / float(denom_dice) if denom_dice > 0 else 0.0
    
    denom_prec = tp + fp
    precision = float(tp) / float(denom_prec) if denom_prec > 0 else 0.0
    
    denom_rec = tp + fn
    recall = float(tp) / float(denom_rec) if denom_rec > 0 else 0.0
    
    return {
        "iou": float(iou),
        "dice": float(dice),
        "precision": float(precision),
        "recall": float(recall),
    }


def evaluate_benchmark():
    benchmark_dir = Path(__file__).resolve().parent / "data/segmentation_benchmark"
    img_dir = benchmark_dir / "images"
    mask_dir = benchmark_dir / "masks"
    
    segmenter = TomatoSeveritySegmenter()
    
    img_files = sorted(img_dir.glob("*.jpg"))
    if not img_files:
        print(f"Error: No images found in {img_dir}")
        return
        
    print(f"Running evaluation on {len(img_files)} benchmark images...")
    
    results = []
    dice_scores = []
    iou_scores = []
    precision_scores = []
    recall_scores = []
    severity_errors = []
    healthy_severities = []
    
    for img_path in img_files:
        file_stem = img_path.stem
        # Corresponding mask
        mask_candidates = [
            mask_dir / f"{file_stem}_lesion_mask.png",
            mask_dir / f"{file_stem.replace('.jpg', '')}_lesion_mask.png",
        ]
        gt_mask_path = next((m for m in mask_candidates if m.is_file()), None)
        if not gt_mask_path:
            continue
            
        with Image.open(img_path) as im:
            image = im.convert("RGB")
        with Image.open(gt_mask_path) as im:
            gt_mask = np.array(im.convert("L")) > 127
            
        # Determine disease from file name
        fn_lower = img_path.name.lower()
        if "healthy" in fn_lower:
            disease = "Tomato___healthy"
        elif "bacterial" in fn_lower:
            disease = "Tomato___Bacterial_spot"
        elif "early_blight" in fn_lower:
            disease = "Tomato___Early_blight"
        elif "late_blight" in fn_lower:
            disease = "Tomato___Late_blight"
        elif "leaf_mold" in fn_lower:
            disease = "Tomato___Leaf_Mold"
        elif "septoria" in fn_lower:
            disease = "Tomato___Septoria_leaf_spot"
        elif "mosaic" in fn_lower:
            disease = "Tomato___Tomato_mosaic_virus"
        elif "yellow_leaf_curl" in fn_lower:
            disease = "Tomato___Tomato_Yellow_Leaf_Curl_Virus"
        else:
            disease = "Tomato___Early_blight"

        # 1. Segment leaf and lesion
        leaf_mask, coverage = segmenter.segment_leaf(image)
        pred_lesion_mask, conf = segmenter.segment_lesions(image, leaf_mask, disease=disease)
        
        # Ground-truth severity: GT lesion pixels within leaf / total leaf pixels
        n_leaf = np.sum(leaf_mask)
        gt_lesion_in_leaf = gt_mask & leaf_mask
        n_gt_lesion = np.sum(gt_lesion_in_leaf)
        
        gt_severity = (float(n_gt_lesion) / float(n_leaf) * 100.0) if n_leaf > 0 else 0.0
        if "healthy" in fn_lower:
            gt_severity = 0.0
            
        # Predicted severity
        meas = segmenter.measure(image, disease=disease)
        pred_severity = meas.severity if meas.severity is not None else 0.0
        
        sev_err = abs(pred_severity - gt_severity)
        metrics = compute_metrics(pred_lesion_mask, gt_lesion_in_leaf)
        
        dice_scores.append(metrics["dice"])
        iou_scores.append(metrics["iou"])
        precision_scores.append(metrics["precision"])
        recall_scores.append(metrics["recall"])
        severity_errors.append(sev_err)
        
        if "healthy" in fn_lower:
            healthy_severities.append(pred_severity)

        results.append({
            "file": img_path.name,
            "disease": disease,
            "is_valid": meas.is_valid,
            "leaf_coverage_pct": round(coverage * 100.0, 2),
            "gt_severity_pct": round(gt_severity, 2),
            "pred_severity_pct": round(pred_severity, 2),
            "severity_error": round(sev_err, 2),
            "dice": round(metrics["dice"], 4),
            "iou": round(metrics["iou"], 4),
            "precision": round(metrics["precision"], 4),
            "recall": round(metrics["recall"], 4),
        })

    # Summary metrics
    mean_dice = float(np.mean(dice_scores))
    mean_iou = float(np.mean(iou_scores))
    mean_precision = float(np.mean(precision_scores))
    mean_recall = float(np.mean(recall_scores))
    severity_mae = float(np.mean(severity_errors))
    
    report = {
        "benchmark_images_evaluated": len(results),
        "mean_dice": round(mean_dice, 4),
        "mean_iou": round(mean_iou, 4),
        "mean_precision": round(mean_precision, 4),
        "mean_recall": round(mean_recall, 4),
        "severity_mae_pct": round(severity_mae, 2),
        "healthy_cases_evaluated": len(healthy_severities),
        "healthy_mean_severity_pct": round(float(np.mean(healthy_severities)), 2) if healthy_severities else 0.0,
        "sample_results": results[:10],
    }
    
    report_path = benchmark_dir / "severity_evaluation_report.json"
    with open(report_path, "w") as f:
        json.dump(report, f, indent=2)
        
    print("\n================== BENCHMARK VALIDATION RESULTS ==================")
    print(f"Total Evaluated: {len(results)} images (28 diseased + 4 healthy)")
    print(f"Mean Lesion Dice:      {mean_dice:.4f}")
    print(f"Mean Lesion IoU:       {mean_iou:.4f}")
    print(f"Mean Lesion Precision: {mean_precision:.4f}")
    print(f"Mean Lesion Recall:    {mean_recall:.4f}")
    print(f"Severity MAE:          {severity_mae:.2f}% (Target: <= 5.0%)")
    print(f"Healthy Mean Severity: {report['healthy_mean_severity_pct']}% (Target: 0.0%)")
    print("==================================================================")
    print(f"Saved evaluation report to: {report_path}")
    return report


if __name__ == "__main__":
    evaluate_benchmark()

