# Tomato image-level test error analysis

## Verification and rerun

The curated manifest contains 3,719 test entries. Every entry resolves under `<dataset-root>`, and every decoded RGB image digest matches the manifest. The `train/` and `valid/` source directories are present; the manifest's held-out test cases are curated from the source `train/` tree and remain the designated test split.

The checkpoint `model/checkpoints/tomato_gpu_epoch5_retry2/best.pt` loads as a trained five-epoch checkpoint. Its class mapping and recorded manifest digest match the prior evaluation and current manifest (`44d46bb8e46fbd9dc5c90cafb636086a073e137c251f654d9d29251ab398a109`). Inference was rerun with evaluation preprocessing and no training or parameter updates. It reproduced the prior confusion matrix exactly: **3,061 / 3,719 correct, 658 incorrect, 82.31% accuracy**. Thus there is no discrepancy from the previous aggregate result.

The per-image output is [tomato_test_image_predictions.csv](tomato_test_image_predictions.csv). It records all 3,719 manifest-relative image paths, true and predicted classes, selected-class softmax score, and correctness. Scores are percentages and are **uncalibrated**.

## Main findings

The ten largest directed confusions are unchanged from the aggregate analysis:

| Actual | Predicted | Count |
|---|---|---:|
| Late_blight | powdery_mildew | 32 |
| Leaf_Mold | Late_blight | 31 |
| Bacterial_spot | Septoria_leaf_spot | 30 |
| Septoria_leaf_spot | powdery_mildew | 29 |
| Late_blight | Septoria_leaf_spot | 27 |
| Early_blight | Septoria_leaf_spot | 26 |
| powdery_mildew | Septoria_leaf_spot | 25 |
| Spider_mites Two-spotted_spider_mite | Target_Spot | 23 |
| Septoria_leaf_spot | Late_blight | 23 |
| Early_blight | Target_Spot | 22 |

Weakest classes by F1 remain powdery mildew (0.6292), Septoria leaf spot (0.7408), and late blight (0.7441). Early blight has the lowest recall (0.6887). Powdery mildew has the lowest precision (0.5437), with 206 predictions for 150 actual test cases.

## Score patterns

The reported score is the model's maximum softmax output, not a calibrated probability of correctness. Correct examples have mean 92.59% and median 99.79%; errors have mean 64.41% and median 62.47%. The overlap matters: **107 of 658 errors (16.3%) score at least 90%**, with the maximum at 100%. Conversely, among the 313 images scoring below 50%, 203 are incorrect (64.9%). A score threshold may help identify some uncertain cases, but these results do not establish a safe threshold or calibrated risk.

## Representative image review

These examples are among the highest-scoring errors within their confusion pair. Image appearance is only a screening observation; it cannot establish a correct diagnosis or ground-truth label.

| Actual → predicted | Score | Image | Visual screening note |
|---|---:|---|---|
| Late_blight → powdery_mildew | 97.30% | [Lb93_lower.jpg](<<dataset-root>/train/Late_blight/Lb93_lower.jpg>) | Pale, mottled/necrotic leaf area; the small view does not resolve whether the source label is wrong or symptoms overlap. |
| Bacterial_spot → Septoria_leaf_spot | 98.99% | [bacterial-leaf-speck-tomato-400x585.jpg](<<dataset-root>/train/Bacterial_spot/bacterial-leaf-speck-tomato-400x585.jpg>) | Multiple dark, roughly circular spots are visible; this does not by itself distinguish these spot diseases or establish a label issue. |
| Septoria_leaf_spot → powdery_mildew | 92.59% | [Gls33_mirror.jpg](<<dataset-root>/train/Septoria_leaf_spot/Gls33_mirror.jpg>) | Numerous small lesions are visible on a low-contrast leaf image; visual ambiguity is plausible. |
| Leaf_Mold → Late_blight | 98.05% | [Crnl_L.Mold 9082_180deg.JPG](<<dataset-root>/train/Leaf_Mold/abc565cd-fe1c-4839-ad1f-5721d4506a2c___Crnl_L.Mold 9082_180deg.JPG>) | Leaf discoloration and surface texture are visible, but the framing/resolution is insufficient to adjudicate the class. |

No label problem is confirmed by this review. The largest confusion groups involve leaf spots, blights, and mildew-like appearance; visual similarity is a reasonable hypothesis to investigate with a qualified reviewer, not a proven cause. The manifest audit checks exact decoded-image duplicates and conflicting labels, while near-duplicate review remains pending. This analysis did not independently adjudicate the entire dataset.

## Recommended improvements

1. Have a plant-disease reviewer adjudicate the 658 errors, beginning with high-count confusion pairs and high-score errors. Record suspected label problems separately and preserve the current manifest until any corrections are independently verified.
2. Review near-duplicate and acquisition/source patterns across splits. The dataset includes images with varied framing, backgrounds, resolution, and transformations; test examples are sourced from `train/`, so evaluate how well the curated split represents the intended deployment setting.
3. On training/validation only, test class-aware sampling or loss weighting and targeted augmentation for the weak classes. Compare per-class precision/recall and validation macro-F1 before selecting a change.
4. If scores will drive abstention or user-facing confidence, fit and evaluate calibration on a separate calibration partition. Keep the score labeled uncalibrated until that work is complete.
5. Preserve this test set for one final evaluation after selecting an intervention. Add a separate, representative field dataset before making claims about field performance.

The current evidence supports label review and validation-only experiments before another training run. Retraining may be warranted if adjudication or validation experiments identify correctable coverage/model-fit issues, but it is not established as necessary by these errors alone.
