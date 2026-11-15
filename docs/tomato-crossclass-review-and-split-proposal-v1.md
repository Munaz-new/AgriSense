# Tomato cross-class candidate review and split proposal

**Decision: BLOCKED.** The reviewed dispositions and conservative quarantine are recorded, but they do not leave a usable 11-class dataset. No new split manifest was retained.

## Cross-class image review

Reviewed all 124 previously unreviewed cross-class candidate edges and the seven unresolved/suspected cross-class control cases. The disposition ledger is [tomato-crossclass-candidate-dispositions-v1.csv](tomato-crossclass-candidate-dispositions-v1.csv). It records the image paths, original splits and labels, family candidate, evidence, disposition, confidence, explanation, and explicit instruction to retain original labels.

For the 124 new edges, 12 were confirmed as same-source image pairs, 98 were judged distinct, and 14 remain uncertain. Among the seven additional cross-class controls, four were judged distinct and three remain uncertain. The combined disposition CSV also preserves prior reviewed cross-class controls; across all 145 rows it has 21 confirmed same-source, 107 distinct, and 17 uncertain dispositions. Confirmed same-source pairs with different labels remain label conflicts. No image was relabeled.

The visual decision used source/augmentation filenames and direct inspection of the actual image pairs, looking for matching leaf contours, lesion placement, veins, and scene details. A pHash match alone was not treated as proof. Similar crop/color/leaf appearance without unique matching landmarks was left uncertain. Uncertain new edge IDs are XCLASS-019, 025, 031–032, 081–089, and 122. In particular, the `b2ba...` Leaf_Mold and `ba31...` Tomato_mosaic_virus augmentation families (XCLASS-081–089 and CTRL017–019) remain unresolved and must stay flagged for human/domain review.

## Conservative quarantine and counts

The candidate graph was built from the full 36,000-edge audit. Visually distinct edges were removed from the graph. Every connected component containing any unreviewed edge, uncertain edge, or confirmed cross-class same-source conflict was quarantined in full. A component would be retained only if every remaining candidate edge were confirmed same-source and same-class. No component met that retention rule.

| Measure | Count |
|---|---:|
| Original curated manifest entries | 31,441 |
| Quarantined paths | 19,378 |
| Remaining candidate-free paths | 12,063 |
| Fully confirmed same-class candidate components retained | 0 |
| Unreviewed candidate edges still affecting components | 35,810 |
| Cross-class dispositions reviewed (new candidates) | 124 / 124 |
| Additional unresolved/suspected cross-class controls reviewed | 7 / 7 |

The path-level quarantine, with original split, class, candidate-component ID, and reason, is [tomato-leakage-quarantine-v1.csv](tomato-leakage-quarantine-v1.csv). It does not alter the source images or original manifest. Candidate-family IDs are deterministic SHA-256 prefixes over sorted component paths.

## Proposed class coverage

Counts below show original manifest support, paths quarantined, and paths left eligible. A deterministic, family-aware 80/10/10 allocation was calculated for diagnostics only; the counts are in the CSV and are not a released split manifest.

| Class | Original | Quarantined | Eligible |
|---|---:|---:|---:|
| Bacterial_spot | 3,556 | 1,730 | 1,826 |
| Early_blight | 2,743 | 2,252 | 491 |
| Late_blight | 3,731 | 2,244 | 1,487 |
| Leaf_Mold | 3,094 | 2,746 | 348 |
| Septoria_leaf_spot | 3,621 | 2,074 | 1,547 |
| Spider_mites Two-spotted_spider_mite | 2,182 | 777 | 1,405 |
| Target_Spot | 2,284 | 1,100 | 1,184 |
| Tomato_Yellow_Leaf_Curl_Virus | 2,537 | 63 | 2,474 |
| Tomato_mosaic_virus | 2,735 | 2,643 | 92 |
| healthy | 3,702 | 2,493 | 1,209 |
| powdery_mildew | 1,256 | 1,256 | **0** |
| **Total** | **31,441** | **19,378** | **12,063** |

Machine-readable counts are in [tomato-leakage-controlled-split-stats-v1.csv](tomato-leakage-controlled-split-stats-v1.csv). This diagnostic allocation totals 9,650 train, 1,206 validation, and 1,207 test images. It cannot provide the required 11 classes, and the remaining class sizes are severely imbalanced. A stratified split cannot repair the missing `powdery_mildew` class or support representative evaluation for classes with only 92 or 348 images, so no split manifest was emitted.

## Verification and limits

The original manifest remains unchanged (SHA-256 `3605fb12256d269cc1ba8c348f9f8a91d2308265523d9ea00dff5e83621290a6`). All 31,441 original manifest entries are accounted for exactly once across the quarantine proposal and eligible remainder. Every eligible path was checked against `<dataset-root>`; all ten classes with eligible images have valid class IDs. Under the adjudicated candidate graph, no non-distinct candidate edge has eligible endpoints assigned across different splits. No final split was generated, so this is a quarantine feasibility check rather than split-disjointness certification.

The original candidate search is bounded and reproducible (exact hashes, filename augmentation lineage, and corrected 63-bit pHash with Hamming distance at most 4). These rules can miss source relationships outside their candidate envelope. The 35,810 unreviewed edges also mean the broad within-class candidate graph is not adjudicated. The quarantine therefore avoids relying on unverified matches, but it is too broad to yield a useful dataset and does not prove there are no detector-missed duplicates in the eligible remainder.

## Exact next action

Obtain human/domain-expert review for the uncertain cross-class cases and a validated second-stage within-class candidate review strategy that can reduce false-positive connected components without accepting unverified links. Then recompute the quarantine and class coverage. Generate a new manifest only if all 11 classes have adequate support and every retained candidate family can be kept wholly within one split.
