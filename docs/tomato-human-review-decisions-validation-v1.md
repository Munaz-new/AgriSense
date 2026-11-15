# Human review decisions CSV validation v1

**Result: structurally valid export; review status remains unresolved for leakage control.** The single matching file found in Downloads was `path/to/tomato-review-decisions.csv`. Its SHA-256 is `fa8b20e9e692d292cbf1a7907b2f5945e4ecfdaedd2f26a3c8d37dd2a7bf98a5`. The file was read only; no decision file, source image, manifest, label, checkpoint, or model was changed.

## Validation results

- **61 rows / 61 unique case IDs**, exactly matching the 61-case manual package. There are no duplicate IDs, extra or missing cases, or duplicate unordered image pairs.
- All source decisions and label-review values are present and from the allowed choices. The file has no reviewer notes.
- Case IDs, priorities, paths, and class labels match the review package. All referenced images exist and are manifest entries. The 38 cross-class IDs exactly match the separate expert queue.
- **Four lineage rows have split-field problems**: `LIN-3DA6B54C7B`, `LIN-60DE6CBB9A`, `LIN-8AFC918730`, and `LIN-D78FD8B0D2`. The export’s `split_a` is a family-level `train|valid` value, not the manifest split for image A; `split_b` is blank. The manifest shows the endpoint splits are test/train for `LIN-3DA6B54C7B`, validation/train for `LIN-60DE6CBB9A` and `LIN-D78FD8B0D2`, and validation/test for `LIN-8AFC918730`. Use manifest membership for those cases, not the exported split columns.

## Decision totals

| Source decision | Cases |
|---|---:|
| Same source | 61 |
| Distinct | 0 |
| Uncertain | 0 |

| Label-review decision | Cases |
|---|---:|
| Needs expert review | 61 |
| Reviewed, no issue | 0 |
| Conflict confirmed | 0 |

These are the decisions recorded in the export. The file does not identify the reviewer or establish domain-expert qualification, so none is treated as expert-confirmed ground truth. All 61 rows have the same two selections; verify that this uniform pattern was intentional before treating it as evidence.

## Evidence differences to recheck

- All 38 cross-class pairs are marked **same source** and **needs expert review**. This preserves the label hold. The earlier assistant ledger had 21 same-source assessments and 17 uncertain cases. The export therefore matches the former and resolves the latter as reviewer decisions, but all 38 still have differing class labels and need a domain expert to adjudicate disease labels before evaluation use.
- The 19 same-class/control cases are also all marked same source. Fourteen pHash cases (`PH-030C5CBF90, PH-1A99AF5B58, PH-2E6F702DBF, PH-49D6F35209, PH-58D819782B, PH-5D8B2AF7AB, PH-5E4CD3D68F, PH-65B76D9C40, PH-787DEF7589, PH-8B984657BA, PH-DB2B131D0B, PH-E85A40E3F5, PH-F1DBD34DA2, PH-FDC2E06DC0`) and two no-candidate probes (`NC-C9DEDD4F5D, NC-DC4368ACAE`) were previously uncertain. The two no-candidate probe pairs cross current splits (`NC-C9DEDD4F5D, NC-DC4368ACAE`); if the source decisions hold after independent review, they indicate possible candidate-search misses. They are not confirmed detector misses yet.
- The export marks three blinded controls as same source. Against the existing curated control key, `BLIND-1CC2F8750A` agrees with the key’s positive disposition; `BLIND-CD5B5D0A22` and `BLIND-D3476F2AB0` disagree with key dispositions of distinct. The key is a comparison reference, not expert ground truth. Re-review those two controls without relying on pHash distance.
- Four lineage cases (`LIN-3DA6B54C7B, LIN-60DE6CBB9A, LIN-8AFC918730, LIN-D78FD8B0D2`) are marked same source. Their filenames share explicit lineage roots, but the earlier orientation-invariant image comparison had very low correlations (about -0.034 to 0.077) for the 30-degree transformed variants. Keep those families provisional until the variants are independently inspected.

There are **43 submitted same-source pairs whose endpoints occupy different manifest splits**: 21 cross-class pairs, 18 of the 19 same-class/control pairs, and all four lineage pairs. This is a direct overlap signal, not a validated count of distinct families; repeated family members can connect through related cases.

## Remaining conflicts and leakage risks

All **38 cross-class cases remain label conflicts** because every label-review decision says “needs expert review”; no row says “reviewed, no issue” or “conflict confirmed.” Keep both labels and quarantine affected connected members from labeled evaluation until domain review. The user decisions do not settle which disease label is correct.

The earlier audit reported 35,810 unreviewed candidate edges, including 17,667 crossing existing split boundaries. Those audit totals have not been recomputed with this export. Weak pHash links remain candidate evidence, and the two no-candidate same-source decisions raise a possible false-negative issue. Do not use transitive closure over weak links to assign families.

## Recommended next step

Create an adjudication ledger that records the source decision and reviewer provenance separately from expert label adjudication. First independently recheck the two control disagreements, the 14 pHash cases, the two no-candidate pairs, and the four low-alignment lineage groups. Have a plant-disease expert review all 38 cross-class label cases. Correct the four per-image split references from the existing manifest in any future review export. Then rerun a bounded candidate audit and verify that proposed family groups are disjoint across a new versioned split while preserving all 11 classes. **Do not approve or create the split from this export alone.**
