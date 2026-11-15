# Tomato image grouping validation v3

**Decision: BLOCKED for final split creation.** The review supports the powdery-mildew augmentation families and improves pair-level evidence, but it does not establish complete family boundaries across all classes. No final split manifest was created and no labels were changed.

## Scope and review provenance

The source dataset is `<dataset-root>`; the unchanged curated manifest is `model/data/tomato_splits.json` (31,441 entries; SHA-256 `3605fb12256d269cc1ba8c348f9f8a91d2308265523d9ea00dff5e83621290a6`). The existing 317-item prioritized queue was read. This pass analyzed all 157 powdery-mildew lineage groups; inspected all 38 cross-class cases; reviewed all 55 sampled pHash pairs, 16 blinded controls, and 33 noncandidate recall probes; and checked all 18 other prioritized filename-lineage groups. Four of those 18 have low pixel alignment for 30-degree augmented variants and remain unresolved pending independent review.

Image comparisons were performed by the assistant using contact sheets and reproducible image metrics. These are not independent human reviews or domain-expert decisions. Control dispositions were recorded before opening the existing key; comparisons below are an audit of that assistant review against a curated key, not a blinded human validation study. Disease labels remain as recorded in the manifest.

## Powdery-mildew lineage findings

All **157 groups / 1,256 images** consist of one unmodified base and seven filenames with explicit augmentation suffixes. The normalized root is unique within the class. Each group has eight members, labels agree, and all variants have high orientation-invariant grayscale correlation to the base: group-level minimum ranged **0.9552–0.9984** (median of group minima **0.9904**). The comparison uses EXIF-transposed grayscale pixels, no crop, and the best Pearson correlation over the eight rotations/reflections after bilinear dimension alignment. This is machine-derived image evidence combined with explicit transformation filenames; it is not domain-expert review of disease labels.

The groups are suitable as **provisional family units** for future leakage-controlled assignment. **152/157 cross existing split boundaries**: 83 span train/validation/test, 50 span train/validation, and 19 span train/test; five are train-only. A future split must keep each of these groups intact. This resolves the prior over-quarantine mechanism for powdery mildew: preserve all 1,256 together by family rather than excluding the entire class. It does not establish that similar images with different filename roots are absent.

Per-group evidence, file paths, suffixes, splits, dimensions, and correlations are in [tomato-powdery-lineage-validation-v3.csv](tomato-powdery-lineage-validation-v3.csv).

## Cross-class cases and label handling

The 38 existing cross-class cases remain split into **21 prior confirmed-same-source pairs** and **17 uncertain pairs**. Assistant image inspection is recorded alongside the prior pair disposition; it does not resolve disease identity. Same-source cases with differing labels are still label conflicts, not grounds for automatic relabeling. All 38 are in the prioritized [expert label-conflict queue](tomato-expert-label-conflict-queue-v3.csv), with original labels and candidate-family members retained. Expert adjudication is required before using these images as labeled evaluation examples. The new disposition ledger records evidence and provenance in [tomato-prioritized-review-dispositions-v3.csv](tomato-prioritized-review-dispositions-v3.csv).

## Sampled pHash pairs and controls

Among the 55 selected pHash-only samples, assistant review classified **29 as same-source, 12 as distinct, and 14 as uncertain**. The same-source calls rely on visible matching image content and/or explicit source/augmentation filenames; the pHash edge itself is never used as sufficient proof. These selected samples are not a representative precision estimate. Within this selected sample, 29/41 determinate assistant calls were same-source and 12/41 were distinct; 14/55 were abstentions. This is a review outcome, not an independently measured precision estimate. The 26 distinct/uncertain pairs are not family unions; uncertain cases need an independent reviewer. pHash-only links remain non-transitive and must not join families automatically.

For the 16 held-key controls, the assistant’s pre-key results compared with the curated key were **13 agreements, two abstentions, and one disagreement**. The disagreement was `BLIND-CD5B5D0A22`, called same-source by the assistant but marked distinct by the key; it is a false positive against this control key. One positive control was left uncertain (`BLIND-1CC2F8750A`); one negative was left uncertain (`BLIND-D3476F2AB0`). Among determinate calls, 13/14 matched; for the key’s eight positives, 7 were called same-source and one abstained; for eight negatives, six were called distinct, one was falsely called same-source, and one abstained. This small, selected, assistant-reviewed set is not an independent estimate of method precision/recall. See [tomato-blinded-control-audit-v3.csv](tomato-blinded-control-audit-v3.csv).

The 18 other filename-lineage samples share normalized source roots and explicit transform suffixes. Four groups include arbitrary 30-degree transformations that score poorly under the orientation set used here; they remain provisional rather than confirmed. Their member paths and scores are in [tomato-nonpowdery-lineage-sample-validation-v3.csv](tomato-nonpowdery-lineage-sample-validation-v3.csv) and the four groups are in the manual review package.

The 33 no-candidate recall probes produced **31 visually distinct calls and two uncertain**; none was confirmed as a missed duplicate. This only establishes that no miss was confirmed in this small queue sample; it does not estimate the false-negative rate. Two possible spider-mite similarities remain in the manual queue.

Earlier controls remain relevant but selected: the prior audit retrieved 49/49 selected positives with the combined candidate search (pHash alone found 47/49), emitted 7/8 known distinct controls, and emitted all 10 unresolved controls. The resolved selected-control precision was 49/56 (87.5%), which cannot be generalized to the dataset. Weak pHash remains useful for retrieval, not family definition.

## Family proposal and class retention

Use explicit, verified augmentation lineage as the primary grouping signal. Add only individually verified same-source links; never merge connected components by transitive closure over weak pHash edges. Keep conflicting-label connected members out of labeled evaluation until expert review. Under the prior provisional conflict-quarantine accounting, **53/31,441 images** are withheld and **31,388 remain**, with all 11 classes represented. This retention is a proposal, not an approved split. If the 22 paths in four low-alignment lineage groups are additionally held pending review, the retained proposal is 31,366; Target_Spot retains 2,274 and Tomato_mosaic_virus 2,717, with all 11 classes still represented. Powdery mildew retains **1,256/1,256 (100%)** in 157 validated family units. The full class accounting and residual candidate counts are in [tomato-grouping-class-retention-v3.csv](tomato-grouping-class-retention-v3.csv).

| Class | Original | Conflict quarantine | Retain after conflict hold | Retain if 22 low-alignment paths held | Cross-split candidate edges left unreviewed |
|---|---:|---:|---:|---:|---:|
| Bacterial_spot | 3556 | 13 | 3543 | 3543 | 1655 |
| Early_blight | 2743 | 10 | 2733 | 2733 | 1118 |
| Late_blight | 3731 | 11 | 3720 | 3720 | 1744 |
| Leaf_Mold | 3094 | 4 | 3090 | 3090 | 2118 |
| Septoria_leaf_spot | 3621 | 6 | 3615 | 3615 | 1677 |
| Spider_mites Two-spotted_spider_mite | 2182 | 2 | 2180 | 2180 | 369 |
| Target_Spot | 2284 | 0 | 2284 | 2274 | 917 |
| Tomato_Yellow_Leaf_Curl_Virus | 2537 | 0 | 2537 | 2537 | 10 |
| Tomato_mosaic_virus | 2735 | 6 | 2729 | 2717 | 3365 |
| healthy | 3702 | 1 | 3701 | 3701 | 2576 |
| powdery_mildew | 1256 | 0 | 1256 | 1256 | 2118 |


The candidate inventory still contains **35,810 unreviewed edges**, of which **17,667 cross existing split boundaries**: 8,283 with filename plus pHash evidence, 7,430 pHash-only, and 1,954 filename-only. These are candidate edges, not confirmed duplicate relationships. The broader normalized lineage inventory also has 3,678 groups / 15,324 images; it is not fully verified across all classes, and prior diagnostics identified 793 groups with low correlation and 383 with a missing/ambiguous base. Only the powdery subset was checked group by group in this pass.

Thus all 11 classes remain numerically represented under the conservative proposal, but class coverage does not resolve family-boundary risk. A split based only on currently verified families could still leak through unreviewed same-source edges, especially across the 17,667 candidate edges spanning current splits, and through pairs missed by candidate search.

## Required next review and recommendation

The 61-case manual package at [tomato-manual-review-package-v3.csv](tomato-manual-review-package-v3.csv) contains the 38 label-conflict cases plus unresolved pHash, recall-probe, low-alignment lineage, and control-disagreement cases. Prioritize independent/domain-expert review of the 38 cross-class cases; then review the 14 uncertain pHash pairs, the two uncertain noncandidate probes, the four low-alignment lineage groups, and the three control issues. After these checks, validate the other classes’ lineage groups and perform a bounded stratified audit of cross-split candidate edges and no-candidate pairs before deciding whether a new split is defensible.

**Status remains BLOCKED.** Do not create a final split yet: control review exposed a false positive, two controls were abstentions, 17 cross-class cases remain uncertain, 21 conflicting-label same-source cases lack domain adjudication, and most of the 35,810 candidate edges have not been reviewed. The current evidence does support retaining powdery mildew as explicit family groups rather than quarantining it wholesale.
