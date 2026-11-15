# Tomato leakage-controlled split strategy proposal v1

## Decision

**BLOCKED — the currently eligible pool retains all 11 classes, but image-family boundaries are not established well enough to create a defensible leakage-controlled split.** The counts below are a reproducible eligibility accounting under the explicit quarantine rules in this proposal. They are not a new split and do not certify that remaining images are leakage-free.

## Evidence and proposed grouping rules

Sources reviewed:

- Full manifest audit: [tomato-leakage-controlled-audit-v1.md](tomato-leakage-controlled-audit-v1.md) and its [candidate edge list](tomato-full-duplicate-candidates-v1.csv).
- Lineage-first review: [tomato-grouping-validation-v3.md](tomato-grouping-validation-v3.md), [class retention accounting](tomato-grouping-class-retention-v3.csv), and the 61-case [manual review queue](tomato-manual-review-package-v3.csv).
- Exported decisions validation: [tomato-human-review-decisions-validation-v1.md](tomato-human-review-decisions-validation-v1.md) and `path/to/tomato-review-decisions.csv`.
- The limited eight-image [disputed-identity quarantine proposal](tomato-disputed-identity-quarantine-proposal-v1.md).

For a future split, use these rules:

1. Treat exact decoded-image matches and individually verified source/augmentation lineage as family links. Assign stable family IDs from sorted member paths and keep each family wholly in one split. The 157 powdery-mildew lineage groups (1,256 images) are a promising provisional set because each has a base plus explicit transformations and strong image alignment; they are not independent human-verified, and do not prove there are no other powdery-mildew duplicates.
2. Do not union images solely because pHash distance is small. It is a candidate retrieval signal: the full audit’s selected controls included distinct pairs at distance zero, and the v3 sample contains many pHash-only cases called distinct or uncertain. Never apply connected-component transitivity to weak pHash edges.
3. Until reviewed, quarantine both endpoints of any unresolved cross-split candidate pair, plus the entire **otherwise verified lineage family** containing either endpoint. Do not expand quarantine through additional weak pHash edges. Escalate uncertain cases for independent image review; record reviewer provenance separately from algorithmic evidence.
4. Exclude all members of unresolved cross-class label-conflict families from the experiment. Preserve the original labels. A domain expert must adjudicate each case before any label correction or use in labeled evaluation. Shared image identity does not establish the correct disease label.
5. Once the candidate review supports family boundaries, allocate whole families with a deterministic, class-aware stratifier (proposed seed `20261010`, target proportions 70/15/15 for train/validation/test). Freeze and version the resulting manifest, record the original manifest hash and exclusions, then seal test membership before model selection. Do not tune with the held-out test results.

## Explicit quarantine accounting

For the counts below, exclude the union of:

- **53 paths** in the 38 cross-class conflict queue’s candidate-family member lists, including both endpoints. Their labels stay unchanged; the domain-expert queue remains pending.
- **22 paths** in the four low-alignment 30-degree lineage cases (`LIN-3DA6B54C7B`, `LIN-60DE6CBB9A`, `LIN-8AFC918730`, `LIN-D78FD8B0D2`). These are held until independent identity review.
- **8 paths** in the two disputed source-identity cases and their submitted same-source-linked variants, as described in the limited quarantine proposal. Those source links are not independently corroborated.

The three sets overlap. Their union is **78 unique paths** (not 83), leaving **31,363 provisionally eligible paths**. The 78 exclusions comprise 37 train, 26 validation, and 15 test entries according to the *original* manifest membership. This accounting does not use weak pHash transitivity and does not reassign any image.

### Eligible counts by class and original manifest split

These are exact counts remaining in each original split after the 78-path quarantine. They describe the available pool for a future grouped allocation, **not** counts in a proposed new split.

| Class | Train | Validation | Held-out test | Eligible total |
|---|---:|---:|---:|---:|
| Bacterial_spot | 2,391 | 729 | 422 | 3,542 |
| Early_blight | 1,800 | 618 | 315 | 2,733 |
| Late_blight | 2,504 | 777 | 439 | 3,720 |
| Leaf_Mold | 2,025 | 708 | 357 | 3,090 |
| Septoria_leaf_spot | 2,442 | 742 | 431 | 3,615 |
| Spider_mites Two-spotted_spider_mite | 1,483 | 435 | 262 | 2,180 |
| Target_Spot | 1,549 | 453 | 272 | 2,274 |
| Tomato_Yellow_Leaf_Curl_Virus | 1,734 | 498 | 305 | 2,537 |
| Tomato_mosaic_virus | 1,824 | 576 | 317 | 2,717 |
| healthy | 2,465 | 800 | 434 | 3,699 |
| powdery_mildew | 854 | 252 | 150 | 1,256 |
| **Total** | **21,071** | **6,588** | **3,704** | **31,363** |

All **11 classes** retain substantial numerical support in all three original membership buckets after this limited quarantine. A group-aware reallocation may shift these figures; precise new train/validation/test counts cannot be reported until families and unresolved candidate links are adjudicated.

## Why this is still blocked

- The full audit emitted **36,000 candidate edges** across 19,431 paths and 5,095 components; **17,782** edges cross current splits. The later lineage-first inventory still reports **35,810 unreviewed edges**, including **17,667 cross-split**. These are candidate links, not confirmed duplicate families, and most have not been adjudicated.
- The 38 cross-class cases remain unreviewed by a domain expert. The export marks all 61 reviewed cases “same source” and “needs expert review,” but its uniform decisions need independent identity verification; none of the 38 disease-label questions is resolved.
- The 14 previously uncertain pHash pairs, two uncertain no-candidate probes, additional unresolved control cases, and other class lineage groups have not all been independently adjudicated. The two no-candidate probes raise a possible missed-duplicate risk. The pHash candidate rule does not cover severe crops, unrecognized transformations, or dissimilar-looking views of the same source.
- Lineage review is incomplete outside powdery mildew. The v3 diagnostics report 793 lineage groups with low correlation and 383 with missing or ambiguous bases across the broader inventory. The four sampled low-alignment groups are included in the 22-path hold, but the broader counts still require review.
- Candidate retrieval controls are selected rather than prevalence-sampled: the full audit observed 49/56 resolved emitted controls as shared-source (87.5%), while the lineage-first control pass found a disagreement and abstentions. These results do not establish a dataset-wide error rate.

Therefore, retaining 31,363 images and all 11 classes is numerically possible under the limited quarantine, but it would be misleading to call a split from those images leakage-controlled. The remaining risk is not fixed by placing the existing split buckets into a new manifest or by grouping every candidate component.

## Next gate

Before generating a versioned split, complete independent review of cross-split candidate edges using the lineage-first rules, resolve the two disputed identity cases, independently check the human export’s uniform source decisions, and obtain domain-expert dispositions for all 38 cross-class label cases. Recompute path-level quarantine and class counts from those recorded outcomes, verify that no unresolved candidate pair can straddle the proposed splits, and confirm all 11 classes retain adequate support. Then create the new manifest and verify disjoint family IDs and paths across all splits.

No source images, manifest, labels, checkpoints, or weights were changed. No split was created; no training, commit, or push occurred.
