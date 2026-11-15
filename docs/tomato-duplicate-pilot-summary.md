# Tomato duplicate-detection pilot summary

## Pilot design

The deterministic sample contains **1,122 images**: 34 images for each of 11 classes in each logical manifest split (train, validation, test), selected by ascending SHA-256 of `20261010\0<manifest-relative-path>`. Manifest SHA-256: `3605fb12256d269cc1ba8c348f9f8a91d2308265523d9ea00dff5e83621290a6`. All sampled image paths resolved under `<dataset-root>`. I recomputed the decoded-RGB digest from each sampled file and matched the manifest digest for **1,122 / 1,122 images**; there were zero cross-split exact-digest matches. The 374 images per split yield **419,628** cross-split comparisons. No model inference or evaluation was run.

The pHash preprocessing was EXIF transpose → 8-bit grayscale → Pillow LANCZOS resize to 32×32 → orthonormal 2-D DCT (`D.T @ image @ D`) → row-major top-left 8×8 coefficients excluding DC → median threshold to 63 bits. Eight orientations (four rotations, each unflipped/horizontally flipped) were hashed; pair distance is the minimum Hamming distance across the 64 orientation pairs. Candidate threshold: **distance ≤4**. Exact decoded-RGB digests use the existing manifest digest. Filename candidates require a shared normalized stem and at least one recognized augmentation suffix.

This corrects a defect found in the prior temporary implementation and in the fixed-distance numbers in `tomato-bounded-duplicate-audit.md`: that DCT basis was applied as `D @ image @ D.T`, the transpose of the forward transform for the stated basis. Its distances and candidate totals are invalid and superseded by this pilot. The original full-screen output also used an unvalidated per-image numeric-min orientation reduction; it is not used here.

## Candidate results

- pHash edges at distance 0: **37**; distance 2: **3**; distance 4: **3**; total ≤4: **43**.
- Filename-lineage edges: **39**, of which 37 overlap pHash edges.
- Exact decoded-RGB cross-split edges: **0**.
- Union after evidence deduplication: **45 pair edges**, spanning **77 paths** and **35 proposed IDs**. All candidate edges were visually reviewed (**45/45**). There were **0 cross-class candidate edges** in this sample.
- Pair decisions: **40 confirmed near-duplicate links across 30 proposed groups**, **3 suspected links/groups**, **2 rejected pHash-only matches**, and **0 undecided emitted edges**. The three suspected links remain distinct from confirmed family assignments.
- Of the six pHash-only edges, four were visually supported as same-image families and two were rejected as false positives (different leaves despite similar pHash). pHash alone therefore did not establish duplicate identity.

The reviewable edge list is [tomato-duplicate-pilot.csv](tomato-duplicate-pilot.csv). Each row includes logical split and class membership, stable proposed family ID, evidence, pHash distance, confidence, decision, and a reviewer note. A `test` member can have a physical path under `train/`; split columns always follow the curated manifest. Cross-class labels remain separately flagged; none appeared among these 45 candidates.

## Runtime and limits

Hashing and the bounded comparison took **4.278 seconds** in the current local Python environment (Python 3.14.7, NumPy 2.5.2, Pillow 12.3.0); this excludes interactive visual-review time. The pilot stayed within the documented 1,122-image / 419,628-comparison cap and below the 200-candidate review stop rule.

The sample is small and does not estimate full-dataset duplicate prevalence. It does not inspect same-class pairs outside the sample or pHash distances above 4; source-family IDs from filenames are evidence, not proof. Visual review was limited to these 45 emitted edges, not every sample image or every possible candidate in the dataset. No cross-class edge appeared in this sample, which does not clear previously identified cross-class candidates outside it. The earlier audit’s hand-picked 16-pair distance table used the transposed DCT and must not be relied upon.

**Scale decision:** the corrected preprocessing is now reproducible and produced a manageable candidate set on this pilot, but it is **not yet reliable enough to scale unchanged**. First preserve this pilot as a regression fixture, correct the earlier audit’s stale DCT results, and test the implementation against a larger, independently adjudicated positive/negative set. A full-dataset audit and leakage-controlled split remain out of scope.

No source images, manifest, model, checkpoints, or weights were changed; no split or training run was created.
