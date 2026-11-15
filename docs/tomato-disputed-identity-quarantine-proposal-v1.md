# Limited quarantine proposal for two disputed tomato identity cases

**Status: suitable as a conservative, limited quarantine proposal; not a leakage-controlled split.** This report records a proposed eligibility exclusion only. It does not change the curated manifest, image files, labels, or any split.

## Basis and scope

The reviewed export is `path/to/tomato-review-decisions.csv`. The existing manifest is `model/data/tomato_splits.json` (31,441 entries; train 21,108, validation 6,614, test 3,719). All paths below resolve under `<dataset-root>` and are entries in that manifest.

The two deferred case pairs are:

| Case | Image A (existing class; manifest split) | Image B (existing class; manifest split) |
|---|---|---|
| `BLIND-CD5B5D0A22` | `train/Septoria_leaf_spot/Septoria-Leaf-Spot (1).jpg` (`Septoria_leaf_spot`; train) | `valid/Bacterial_spot/unnamed.jpg` (`Bacterial_spot`; val) |
| `BLIND-D3476F2AB0` | `train/healthy/HL_(167).jpg` (`healthy`; train) | `train/healthy/h1_change_90.jpg` (`healthy`; test) |

The export records “same source” for both pairs, but the user has explicitly deferred these two decisions. They are therefore treated as **unresolved**, not as confirmed family links.

## Conservative quarantine proposal

Quarantine both endpoints of each disputed pair with the reason `unresolved_source_identity`. For the Septoria anchor in `BLIND-CD5B5D0A22`, the same export also contains four other reviewer-recorded same-source pair decisions: `XCLASS-029`, `XCLASS-031`, `XCLASS-032`, and `XCLASS-033`. Their counterpart paths are:

- `train/Bacterial_spot/Figure-1-6_jpg.rf.fca1ed6e21dd3a3f83db61c6d54723a5.jpg`
- `train/Bacterial_spot/bacterialspottomato2_jpg.rf.76661f9317d9c6a5808ce869fa5f37c3.jpg`
- `train/Bacterial_spot/bacterialspottomato2_jpg.rf.9a390b80c4463dd1ad687c10672d3f97.jpg`
- `train/Bacterial_spot/figure-1-6.jpg`

Include these four paths in the quarantine closure as well, because the submitted decisions connect them to the deferred Septoria anchor. This is a conservative use of the export’s recorded decisions, **not independent corroboration**: the records do not establish a separate reviewer or expert confirmation. Their current `Bacterial_spot` labels remain unchanged and require the existing domain-expert label review.

The proposed quarantine therefore contains **8 unique manifest images**: six in the connected group around the Septoria anchor and two in the healthy pair. Each would carry `unresolved_source_identity`; no image is deleted or edited, and no label is changed. No further same-source decision in the export connects another image to these eight paths.

## Eligibility impact

Counts are derived by subtracting those 8 unique paths from the original manifest entries. “Eligible” here means only “not in this limited quarantine proposal”; it does not mean cleared of other leakage candidates.

| Class | Original | Proposed quarantine | Eligible |
|---|---:|---:|---:|
| Bacterial_spot | 3,556 | 5 | 3,551 |
| Early_blight | 2,743 | 0 | 2,743 |
| healthy | 3,702 | 2 | 3,700 |
| Late_blight | 3,731 | 0 | 3,731 |
| Leaf_Mold | 3,094 | 0 | 3,094 |
| powdery_mildew | 1,256 | 0 | 1,256 |
| Septoria_leaf_spot | 3,621 | 1 | 3,620 |
| Spider_mites Two-spotted_spider_mite | 2,182 | 0 | 2,182 |
| Target_Spot | 2,284 | 0 | 2,284 |
| Tomato_mosaic_virus | 2,735 | 0 | 2,735 |
| Tomato_Yellow_Leaf_Curl_Virus | 2,537 | 0 | 2,537 |
| **Total** | **31,441** | **8** | **31,433** |

By original manifest split, the proposal excludes 6 train, 1 validation, and 1 test image, leaving 21,102 train, 6,613 validation, and 3,718 test entries. All **11 classes** retain images. These counts do not constitute a new split and do not authorize model selection using held-out test data.

## Safety and remaining blockers

This limited quarantine is safe as a narrow, reversible eligibility proposal: it removes the two unresolved pairs and the four submitted same-source-linked counterparts from future use until reviewed. It preserves every original file, manifest entry, and disease label. The four additional links are based on the exported reviewer decisions and remain uncorroborated independently; quarantining them avoids relying on those links to keep any connected image eligible.

This does **not** establish global leakage control. The prior full-manifest audit found 36,000 candidate edges across 19,431 paths and 5,095 candidate components; most candidate edges were not adjudicated, and the candidate graph was explicitly unsuitable as a set of confirmed families. The review validation also leaves 38 cross-class label cases pending domain-expert adjudication. Other unresolved candidate links, possible missed duplicates, and weak-link component chaining remain outside this eight-image proposal. Consequently, do not create or describe a leakage-controlled split as ready on the basis of this quarantine alone.

**Recommended next step:** have an independent image reviewer adjudicate the two disputed identity cases, and have a plant-disease expert resolve the cross-class label queue. Then update a separate adjudication ledger and reassess the broader candidate families before proposing any split.
