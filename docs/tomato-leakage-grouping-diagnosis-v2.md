# Tomato leakage grouping diagnosis and review plan v2

**Decision: BLOCKED for split creation.** The prior quarantine applied transitive closure to every candidate edge, including weak pHash-only matches. A lineage-first proposal would preserve all 11 classes, but 17,667 unreviewed candidate edges still cross current split boundaries. Those candidates have not been adjudicated, so the evidence does not yet support a leakage-controlled split.

## Why the prior quarantine removed powdery mildew

The previous policy joined all non-rejected edges, then quarantined an entire connected component if it contained any unreviewed, uncertain, or cross-class edge. All **1,256/1,256 powdery_mildew** images fell into 157 components of exactly eight images. Each component has 28 candidate edges; 4,374 of the class's candidate edges remained unreviewed, 19 were previously marked confirmed same-source, and 3 uncertain. In the representative `pm1` family, the eight filenames are `pm1.jpg` plus `pm1_change_180`, `pm1_change_270`, `pm1_change_90`, `pm1_hight`, `pm1_lower`, `pm1_mirror`, and `pm1_mirror_vertical`. Visual comparison of this family shows rotations, flips, and brightness variants of one photographed leaf. The prior policy still quarantined all eight because the edges had not each been adjudicated. The first 1,099 transformed members form filename-lineage groups; the base image was attached through pHash edges in the old edge annotations. This is direct evidence that the prior rule over-quarantined a whole class.

The same component rule excluded 2,252/2,743 Early_blight images, 2,746/3,094 Leaf_Mold, and 2,643/2,735 Tomato_mosaic_virus images. It retained only 12,063 total images. These losses reflect candidate-graph connectivity and the “one unresolved edge quarantines all members” rule; they are not findings that those images are duplicates or unusable.

## Candidate evidence and unresolved edges

The full audit contains 36,000 edges. The edge evidence labels are not equally strong:

| Evidence annotation | All edges | Still unreviewed | Meaning |
|---|---:|---:|---|
| Filename lineage only | 4,006 | 4,004 | Shared normalized augmentation stem; strong source-family clue, but filename rules still need audit |
| Filename lineage + pHash | 17,185 | 17,162 | Lineage clue plus perceptual similarity |
| pHash only | 14,809 | 14,644 | Weak visual candidate; must not be unioned into a family without review |

The pHash search used the corrected orientation-aware 63-bit hash and Hamming distance <=4 described in the prior audit. The previous validation set retrieved 49/49 selected positives, but also emitted 7/8 visually distinct controls (87.5% precision among the 56 resolved selected controls). This selected control set is not a prevalence estimate. In particular, low pHash distance or even distance zero does not prove same source.

After applying the existing pair dispositions, **35,810 edges remain unreviewed**: 17,162 with both signals, 14,644 pHash-only, and 4,004 filename-lineage-only. “Unreviewed” means no pair-level visual adjudication in the ledger; the filename signals remain useful grouping evidence but are not all equally uncertain. Of these, **17,667 cross current split boundaries**: 8,283 both-signal, 7,430 pHash-only, and 1,954 lineage-only. Those counts show why split assignment must group verified transformation families together and why weak pHash overlap still needs review or an explicitly accepted residual risk.

The class-by-class candidate and retention figures are in [tomato-grouping-retention-and-candidates-v2.csv](tomato-grouping-retention-and-candidates-v2.csv). It reports unreviewed edges by evidence, cross-split edges, candidate components, old quarantine impact, and the lineage-first proposal. The component-level inventory is [tomato-candidate-component-diagnostics-v2.csv](tomato-candidate-component-diagnostics-v2.csv), one row per legacy candidate component; its component IDs are candidate graph IDs, not confirmed family IDs.

## Transitive chaining

The all-edge candidate graph has 5,095 non-singleton components, and 3,503 cross current split boundaries. Most are small, but the component sizes have a long tail: 1,742 size-2, 1,938 size-3, 762 size-4-to-7, 630 size-8-to-10, 18 size-11-to-20, and five above 20. The largest contains **332 paths, 729 edges, 340 cross-split edges, and three labels** (249 healthy, 63 Tomato_mosaic_virus, 20 Target_Spot). Its edges include 345 pHash-only, 90 both-signal, and 294 filename-lineage-only links. The 14,809-edge pHash-only graph by itself has a largest component of 58 paths; the filename-lineage-only graph's largest component is seven under the original annotation. Thus pHash links create or extend long transitive chains. The largest quarantine component after removing reviewed-distinct edges still contained 249 healthy images, and its only quarantine reason was the presence of unreviewed candidate edges.

Do not interpret any of these all-edge components as duplicate families. A single weak edge can join otherwise separate lineage groups; its transitive closure can then pull hundreds of unrelated-looking files into one quarantine component.

## Conservative two-stage grouping proposal

**Stage 1: assign provisional source families using strong, auditable evidence.**

1. Keep exact decoded-pixel duplicates together (the existing audit found none among the 31,441 manifest images).
2. Normalize only explicit known augmentation suffixes (`change_N`, mirror/flip, rotation, brightness and documented `new*` forms) from filenames. Group files only when the normalized stem is shared, at least one member has an explicit transformation suffix, and the original class labels agree. Preserve path/class provenance. Cross-class root collisions must be routed to expert review, never merged silently.
3. Add visually confirmed same-source pairs to the corresponding group. Keep the 21 confirmed cross-class pairs and 17 uncertain cross-class cases as label-conflict families; quarantine all connected normalized-lineage members from evaluation pending domain review. Never relabel automatically.
4. Do not union pHash-only candidates. Keep pHash as a retrieval signal and review queue.

A reproducible normalization pass over the curated filenames yields 3,678 provisional lineage groups covering 15,324 images, each with 2–8 members; it finds no normalized root shared across labels. The powdery_mildew subset yields 157 groups of eight, covering all 1,256 images; all 157 groups cross current splits. The `pm1` image family was visually checked as a sanity example; the other inferred groups are not all visually adjudicated. The normalized pass is therefore a grouping hypothesis with high confidence for explicit transform names, not a verified exhaustive source map.

**Stage 2: adjudicate weak visual candidates and estimate missed matches.** Review pairs without merging them automatically. Use a stratified first batch: five pHash-only candidates per class across distances 0/2/4 and split relations; review all 157 powdery filename families as group-level checks; review two filename groups per other class; and include both known positive and negative controls under a separate held-back key. For the pHash method, inspect cross-split pairs first, then pairs that connect separate filename families or sit in large legacy components. Record same-source, distinct, or uncertain, evidence, reviewer, and confidence. Have a second reviewer adjudicate cross-class and uncertain conflicts. Expand in bounded batches only after inter-review agreement and control precision meet a predeclared threshold.

Negative controls should include the eight existing visually distinct controls and sampled image pairs with no candidate link; positive controls should include known transformed/source pairs. Keep the existing labels hidden during blinded control review and retain a separate key. These controls remain selected examples, not a random population estimate. To assess missed duplicates, manually sample non-candidate pairs across class and split boundaries, including filename-diverse pairs; otherwise the detector's false-negative rate remains unknown.

The prioritized image review queue is [tomato-grouping-prioritized-review-queue-v2.csv](tomato-grouping-prioritized-review-queue-v2.csv). It contains all 38 confirmed/uncertain cross-class cases for expert review; all 157 powdery lineage groups; two lineage groups per other class where available; five pHash-only edges per class; 16 blinded controls; and 33 bounded same-class, cross-split pairs with no emitted candidate edge and recomputed pHash distance >4. These last pairs are recall probes, not presumed negatives; human review could reveal a detector miss. The pHash implementation used for the probes matched the saved distances on 20 existing candidate edges before recomputation, and all 33 probe distances were above 4. The answer key is [tomato-grouping-blinded-control-key-v2.csv](tomato-grouping-blinded-control-key-v2.csv) and should be held until reviewers record decisions. Queue entries are requests for review, not new adjudications.

## Class retention under the lineage-first proposal

The proposal would quarantine the 53 members of 19 connected confirmed/uncertain cross-class components and leave 31,388 images, with all 11 classes represented. The counts below are not a final split and do not include quarantine for any future same-class uncertainty.

| Class | Original | Previous quarantine | Previous retained | Proposed conflict quarantine | Proposed retained |
|---|---:|---:|---:|---:|---:|
| Bacterial_spot | 3,556 | 1,730 | 1,826 | 13 | 3,543 |
| Early_blight | 2,743 | 2,252 | 491 | 10 | 2,733 |
| Late_blight | 3,731 | 2,244 | 1,487 | 11 | 3,720 |
| Leaf_Mold | 3,094 | 2,746 | 348 | 4 | 3,090 |
| Septoria_leaf_spot | 3,621 | 2,074 | 1,547 | 6 | 3,615 |
| Spider_mites Two-spotted_spider_mite | 2,182 | 777 | 1,405 | 2 | 2,180 |
| Target_Spot | 2,284 | 1,100 | 1,184 | 0 | 2,284 |
| Tomato_Yellow_Leaf_Curl_Virus | 2,537 | 63 | 2,474 | 0 | 2,537 |
| Tomato_mosaic_virus | 2,735 | 2,643 | 92 | 6 | 2,729 |
| healthy | 3,702 | 2,493 | 1,209 | 1 | 3,701 |
| powdery_mildew | 1,256 | 1,256 | 0 | 0 | 1,256 |
| **Total** | **31,441** | **19,378** | **12,063** | **53** | **31,388** |

This shows the 11-class representation is recoverable under a lineage-first policy. It does not establish that a leakage-controlled split is ready: the large unresolved pHash-only and both-signal candidate set still spans the current splits, and some image families can be missed by both filename suffix rules and pHash. No split manifest was created.

## Verification, limits, and next action

All 31,441 manifest paths resolve under `<dataset-root>`; the source manifest SHA-256 remains `3605fb12256d269cc1ba8c348f9f8a91d2308265523d9ea00dff5e83621290a6`. No source image or existing report was modified. The reported retention proposal leaves all class labels intact. It preserves all 11 class counts only by excluding identified cross-class conflict components; it has not resolved those labels.

**Residual risks:** explicit filename variants may still be mislabeled or share a stem by coincidence; the lineage parser has not been visually audited across all 3,678 groups. The 14,644 unreviewed pHash-only edges are weak candidates, while 17,162 edges also carry lineage evidence and should be grouped by validated lineage rather than pHash alone. There are 17,667 unreviewed cross-split edges, and the current control sample does not estimate missed-duplicate rate. Prior pHash controls show enough false positives that pHash transitive closure is indefensible.

**Exact blocker:** no independently reviewed estimate currently supports the family boundary quality or detector false-negative rate across all classes. Complete the queued lineage spot checks, blinded controls, and stratified pHash review; resolve cross-class label conflicts with a domain expert; then reassess group integrity and class coverage. Only after those checks pass should a versioned split be created, with family groups assigned as units and the final test set excluded from model selection.
