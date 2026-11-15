# Tomato duplicate-review workload analysis v1

## Decision

**BLOCKED — the evidence supports a smaller, group-first review process, but not yet a defensible leakage-controlled 11-class evaluation split.** A deterministic quarantine simulation retains all classes numerically, but leaves only 16 held-out test images each for `powdery_mildew` and `Tomato_mosaic_virus`; broader family-boundary and missed-match risks remain.

The companion [prioritized review queue](tomato-duplicate-review-priority-queue-v4.csv) is a 317-item bounded first pass. It preserves the existing case IDs and image paths, promotes unresolved cross-class conflicts and the two deferred controls, and flags all submitted export decisions as pending independent verification. It is not an exhaustive listing of all candidate edges.

## Candidate evidence inventory

The 35,810-edge denominator is reproduced from the full 36,000-edge candidate file after removing the 190 exact pairs covered by the prior cross-class disposition ledger and duplicate-control table. Those older dispositions are not equivalent to independent human or expert verification. The remaining evidence is:

| Candidate evidence | Remaining edges | Cross current-split edges | Interpretation |
|---|---:|---:|---|
| Filename augmentation lineage only | 4,004 | 1,954 | Shared normalized stem and explicit transform clue; strong lineage evidence, still subject to parser and source-root errors |
| Filename lineage plus pHash | 17,162 | 8,283 | The filename clue should drive grouping; pHash adds retrieval evidence but is not independent proof |
| pHash only | 14,644 | 7,430 | Weak similarity candidates; never merge from pHash alone |
| **Total** | **35,810** | **17,667** | All rows remain pair candidates, not confirmed families |

The 17,667 cross-split edges are the immediate leakage-risk inventory. The highest cross-split candidate volumes by class are `Tomato_mosaic_virus` (3,365), `healthy` (2,576), `Leaf_Mold` (2,118), and `powdery_mildew` (2,118). These counts are edges touching each class, not unique images or families. `powdery_mildew` has 1,598 cross-split edges with both signals and 520 pHash-only; its 157 explicit eight-image lineage groups are valuable grouping units, but 152 already cross current splits.

Cross-class candidates are a separate label-review queue, not part of the 35,810 residual edges after prior dispositions. The 145 historically dispositioned cross-class candidate pairs were all pHash-only; the prior ledger records 21 same-source, 107 distinct, and 17 uncertain. The later expert queue contains 38 cross-class cases (21 previously assessed same-source and 17 uncertain). The exported CSV marks all 38 same-source and all 38 “needs expert review,” but the uniform export is not independent identity review or disease-expert adjudication. Keep both labels unchanged and exclude these connected conflict members from labeled evaluation until an expert decides them.

## Controls and automation limits

On the selected 67-pair control set (49 prior shared-source controls, 8 distinct controls, and 10 unresolved controls), the stored retrieval rules behave as follows:

| Rule | Shared-source controls retrieved | Distinct controls emitted | Unresolved controls emitted |
|---|---:|---:|---:|
| Corrected pHash Hamming distance ≤4 | 47/49 | 7/8 | 10/10 |
| Filename-lineage rule | 36/49 | 0/8 | 3/10 |
| Combined candidate search | 49/49 | 7/8 | 10/10 |

This is a small, selected control set, and its dispositions are not an independent population estimate. It supports using filename lineage as a high-specificity *candidate grouping clue* and pHash as a retrieval tool; it does not justify automatically declaring every filename or visual match a duplicate. The combined search has an 87.5% false-positive fraction among the eight selected distinct controls (7 emitted), so it is unsafe to union all candidate edges.

Visual evidence is not available uniformly for the 35,810 edges, so there is no defensible count of “strong visual matches” across that inventory. In the 55 selected pHash-only sample, the prior assistant visual review called 29 same-source, 12 distinct, and 14 uncertain; those are not independent human decisions. The 61-row export has 61 identical source decisions (“same source”) and no reviewer notes. Treat all 61 as pending independent verification. The 16 held-key controls in the later review also included a control-key disagreement and abstentions; they do not establish reliable automated grouping performance.

## How to reduce review work without merging weak links

The 21,166 remaining edges with filename evidence should be triaged by normalized source-family root, not reviewed as 21,166 separate pairs. The original audit reports 3,274 normalized filename candidate groups. A single group-level review can inspect the base and representative variants, then check remaining suffixes mechanically; any cross-class root, missing/ambiguous base, or poor visual alignment stays unresolved. This compresses the filename-lineage queue from 21,166 edge records to at most 3,274 group tasks, but does not remove the need to validate the parser or inspect exceptions.

Keep the 14,644 pHash-only edges as pair candidates and rank cross-split pairs first (7,430). Review the existing stratified 55-pair sample with an independent image reviewer and keep its held-key controls hidden until decisions are recorded. Expand in bounded batches based on false positives, disagreement, and class coverage. Do not infer that unreviewed pairs are distinct from a sample result. For unresolved cross-split pHash pairs, a conservative fallback is to quarantine both endpoints and their already established filename-family members; do not transitively merge the pHash graph.

The immediate human workload represented in the companion queue is **317 review tasks**: 38 cross-class expert cases, 175 lineage-family audits, 55 pHash pairs, 33 noncandidate recall probes, and 16 blinded controls. The 38 label cases specifically need plant-disease expert input. The other 279 tasks need an independent image reviewer or a documented, auditable lineage check. This is only a first bounded batch; it does not mean the remaining 35,810 pairs have been reviewed. At full pairwise scale, 14,644 pHash-only candidates remain; group-level review can reduce the lineage work, but no evidence-supported total human-hours estimate is available.

## Conservative quarantine feasibility scenario

To test whether quarantine can retain all classes without pHash transitive merging, a deterministic *simulation only* was run:

1. Form image groups from filename-lineage edges only; this yields 3,274 multi-image groups (plus singleton paths). Never union pHash-only edges.
2. Expand the existing 78-path proposal (53 cross-class conflict members, 22 low-alignment lineage members, and 8 disputed-identity members, with overlap) to whole filename groups.
3. Allocate remaining same-class groups by a deterministic largest-first greedy 70/15/15 target, using SHA-1 of sorted member paths as the tie-break.
4. Quarantine both whole filename groups for every still-unreviewed pHash-only edge whose endpoints would land in different splits.

This removed **9,818** images and retained **21,623** across all 11 classes. The resulting class-by-split counts were:

| Class | Train | Validation | Test | Retained |
|---|---:|---:|---:|---:|
| Bacterial_spot | 2,148 | 334 | 310 | 2,792 |
| Early_blight | 1,429 | 127 | 127 | 1,683 |
| Late_blight | 2,076 | 250 | 273 | 2,599 |
| Leaf_Mold | 1,551 | 98 | 120 | 1,769 |
| Septoria_leaf_spot | 2,078 | 270 | 300 | 2,648 |
| Spider_mites Two-spotted_spider_mite | 1,372 | 219 | 226 | 1,817 |
| Target_Spot | 1,383 | 186 | 197 | 1,766 |
| Tomato_Yellow_Leaf_Curl_Virus | 1,766 | 371 | 377 | 2,514 |
| Tomato_mosaic_virus | 904 | 24 | 16 | 944 |
| healthy | 1,974 | 239 | 230 | 2,443 |
| powdery_mildew | 608 | 24 | 16 | 648 |
| **Total** | **17,289** | **2,142** | **2,192** | **21,623** |

This simulation is a conservative risk illustration, not a proposed manifest: its filename groups are not fully human-validated, the greedy allocator is not optimized, and selected false positives may cause substantial unnecessary exclusion. It retains all classes numerically but leaves very small test groups for two classes and low validation support for `Tomato_mosaic_virus`; no minimum evaluation support has been agreed. It therefore does not establish a usable, representative 11-class evaluation split.

## Remaining risks and next action

- Candidate search misses remain possible: the two cross-split no-candidate probes were uncertain, and selected controls do not estimate recall outside the search envelope.
- Only powdery-mildew lineage groups were checked group by group in the prior assistant pass. The broader inventory reports 793 low-correlation groups and 383 groups with missing or ambiguous bases; overlap between these categories has not been reconciled into unique manual tasks.
- Weak pHash endpoints can bridge separate filename groups. Quarantine avoids treating those links as truth, but may erase a large share of the evaluation pool. The simulation shows nominal 11-class representation is possible, not adequate statistical support.
- Cross-class label conflicts remain open. Source identity review cannot determine the disease label.

**Smallest next action:** have an independent reviewer complete the existing 55-pair pHash sample and 16 blinded controls, and have a plant-disease expert adjudicate the 38 cross-class label cases. Record decisions with reviewer identity and evidence, then rerun the deterministic quarantine simulation with a predeclared minimum per-class evaluation count. Expand the edge review only where the results fail the predeclared thresholds. Until that gate passes, do not create a split.

## Provenance and validation

The analysis uses the unchanged manifest `model/data/tomato_splits.json` (SHA-256 `3605fb12256d269cc1ba8c348f9f8a91d2308265523d9ea00dff5e83621290a6`), dataset audit reports, and the human export validation. No source image, manifest, label, model, checkpoint, or weight was changed. No model inference, training, final split creation, commit, or push was performed.
