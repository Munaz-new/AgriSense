# Tomato test error analysis

## Scope and verification

The supplied `/tmp/agrisense_tomato_test_evaluation.json` was not present in this environment. The project contains the matching aggregate report at [`model/reports/tomato_gpu_epoch5_retry2_test.json`](../model/reports/tomato_gpu_epoch5_retry2_test.json), evaluated on the `test` split. Its class order matches the 11 entries in [`model/configs/tomato.json`](../model/configs/tomato.json) and the split manifest. The report's manifest digest (`44d46bb8…98a109`) recomputes exactly from `model/data/tomato_splits.json`.

The confusion matrix has 3,719 entries, sums to 3,061 correct on its diagonal (658 errors), and its row supports match the manifest test split class counts. This confirms aggregate and mapping consistency. The image folders are not present, so image bytes, filenames, and labels could not be revalidated against the manifest. The aggregate report does not contain per-image predictions or scores; no image-level or score-distribution analysis is possible from these artifacts.

## Per-class results

| Disease class | Precision | Recall | F1 | Test support |
|---|---:|---:|---:|---:|
| powdery_mildew | 54.37% | 74.67% | 0.6292 | 150 |
| Septoria_leaf_spot | 69.29% | 79.58% | 0.7408 | 431 |
| Late_blight | 74.16% | 74.66% | 0.7441 | 442 |
| Early_blight | 89.02% | 68.87% | 0.7766 | 318 |
| Bacterial_spot | 82.34% | 81.56% | 0.8195 | 423 |
| Leaf_Mold | 92.33% | 74.23% | 0.8230 | 357 |
| Target_Spot | 77.31% | 94.53% | 0.8506 | 274 |
| Spider_mites Two-spotted_spider_mite | 85.40% | 89.31% | 0.8731 | 262 |
| Tomato_Yellow_Leaf_Curl_Virus | 95.17% | 83.93% | 0.8920 | 305 |
| healthy | 92.26% | 93.10% | 0.9268 | 435 |
| Tomato_mosaic_virus | 96.38% | 90.99% | 0.9361 | 322 |

Weakest by F1 are powdery mildew, Septoria leaf spot, and late blight. Early blight has the fourth-lowest F1 and lowest recall (68.87%) among the classes. Powdery mildew's low precision (54.37%) means many of its predictions are false positives; early blight's low recall means many actual cases are missed.

## Ten largest directed confusions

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

The largest error flows are among several blight/leaf-spot labels and between late blight and powdery mildew. Such overlap can be consistent with visually similar symptoms, but the matrix alone cannot establish visual similarity or explain any individual error. Review representative images and labeling guidance before assigning a cause.

## Scores, labels, and imbalance

The report records aggregate loss and accuracy, not probabilities or confidence for individual examples. Therefore correct-versus-incorrect score distributions, calibration, and whether errors were high-scoring cannot be measured. The inference code uses softmax; its selected-class score is uncalibrated and must not be interpreted as a probability of correctness.

The test support ranges from 150 powdery mildew images to 442 late blight images. Training counts in the manifest range from 854 powdery mildew to 2,508 late blight images. This is a notable class imbalance and may be relevant to the powdery mildew results, but it does not prove imbalance caused the errors. The manifest audit records exact-pixel duplicate and conflicting-label checks; it explicitly leaves near-duplicate review pending. No source images were available here to inspect for mislabeled examples, ambiguous symptoms, acquisition artifacts, or split leakage beyond the manifest's recorded checks.

## Recommended next steps, in priority order

1. Recover the exact evaluation JSON and the matching image dataset, then export per-image actual label, predicted label, and raw class scores for this fixed test set. Preserve the current test split for diagnosis; do not tune on it.
2. Blindly review examples from the largest confusion pairs and all powdery mildew false positives/false negatives with a plant-disease reviewer. Check label definitions, symptom ambiguity, image quality, and exact/near duplicates. Record adjudications without silently changing the curated manifest.
3. On training/validation data only, examine class-specific counts and error patterns; compare class-weighted loss or balanced sampling and targeted augmentation for the weak classes. Select changes using validation metrics and per-class recall/precision, not test results.
4. If score-based abstention or confidence display is needed, retain logits and evaluate calibration on a separate validation/calibration partition. Keep softmax scores labeled uncalibrated until then.
5. After a change is selected, run one final evaluation on the untouched held-out test set and report per-class metrics plus uncertainty intervals. Field performance needs a representative external field set.

Retraining is not justified as the immediate next step from aggregate errors alone. First obtain the missing image-level evidence, review labels and acquisition patterns, and test data/sampling or calibration changes on validation data. Retraining may be appropriate if that work identifies correctable data coverage or model-fit problems, but this report cannot establish that it is necessary or that a particular intervention will help.
