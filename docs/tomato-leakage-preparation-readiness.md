# Tomato leakage-controlled preparation: readiness gate

**Status: BLOCKED.** No full-dataset duplicate search or new manifest was produced. The previous corrected pilot explicitly failed its scale-up gate, and its documented hash validation cannot be rerun in the current environment because Python has no NumPy or Pillow installed. Installing dependencies would exceed this read-only preparation; no files outside this report were changed.

## Inputs checked

- Dataset root exists: `<dataset-root>`.
- Curated manifest: `model/data/tomato_splits.json`, SHA-256 `3605fb12256d269cc1ba8c348f9f8a91d2308265523d9ea00dff5e83621290a6`.
- Manifest has 11 classes and 31,441 entries: train 21,108, validation 6,614, test 3,719. The manifest hash/counts were read again for this gate; individual file resolution was not re-run.
- Read: `tomato-image-family-review.csv`, `tomato-bounded-duplicate-audit.md`, `tomato-duplicate-pilot-summary.md`, and `tomato-duplicate-pilot.csv`.

## Validation evidence and issues

The corrected pilot is a bounded 1,122-image sample (34 per class per logical split), with 419,628 cross-split comparisons. It reports 43 pHash candidate edges at Hamming distance <=4, 39 filename-lineage edges, zero exact decoded-RGB cross-split matches, and 45 reviewed union edges. Its human dispositions were 40 confirmed near-duplicate links, 3 suspected links, and 2 rejected pHash matches. It reports no cross-class candidate in this sample. These are sample results, not full-corpus coverage.

The pilot itself says the procedure is **not yet reliable enough to scale unchanged**: it recommends a larger independently adjudicated positive/negative set first. The earlier bounded audit also records that its own fixed-distance table used the transposed DCT and is invalid; its 16-pair counts and six reported distances must not be treated as validation evidence. The corrected pilot summary supersedes those values.

This turn could not independently recompute even the bounded controls. The current `python3` has none of `numpy`, `Pillow`, `cv2`, or `imagehash`; the earlier temporary pilot script therefore cannot run here. No dependency was installed. The repo has no tracked, self-contained implementation of the corrected hash procedure. Consequently there is no fresh control-pair pass/fail result in this gate.

Existing audit evidence includes a visually confirmed cross-class shared-scene pair (Bacterial spot vs Late blight), suspected Leaf Mold/Tomato mosaic virus similarities, and unresolved Target Spot/Spider mites similarities. The corrected pilot's lack of cross-class candidates does not clear these known cases: they were outside its sample and the old audit's corrected distances are invalid. Their class labels are unresolved conflicts, not confirmed mislabels.

## Scalable candidate search to validate before use

The next implementation should be fixed and versioned before a full scan:

1. Resolve every manifest path and verify its recorded digest. Compute a byte-level SHA-256 and decoded, EXIF-transposed RGB digest for each file; exact digest matches are confirmed byte/pixel duplicate evidence, respectively.
2. Normalize filename stems only by repeatedly removing a documented allowlist of augmentation suffixes. Emit shared-stem candidates with the removed suffixes and never use filename similarity alone to auto-merge.
3. Compute the pilot's corrected orientation-aware 63-bit pHash: EXIF transpose, grayscale, 32x32 Pillow LANCZOS, orthonormal DCT `D.T @ image @ D`, top-left 8x8 excluding DC, median bit threshold, eight rotations/reflections; compare minimum Hamming distance across orientation hashes. Preserve this exact implementation and test fixture.
4. Avoid a quadratic all-pairs scan with a multi-index hash: index each of the 8 orientation hashes by five fixed disjoint bit blocks. For radius 4 across 63 bits, at least one of five blocks must be unchanged, so querying each block yields a superset of distance<=4 pairs; verify this guarantee in code/tests. Deduplicate candidate pairs and calculate exact orientation-min Hamming distance before emitting. Track bucket sizes, pair counts, memory, and runtime. Set hard per-bucket and total candidate caps that abort the run and report incomplete coverage; never truncate silently.
5. Before scale-up, rerun a versioned control set containing confirmed exact copies, transformed and cropped same-source images, visually distinct pHash lookalikes (including the known d=0 and d=2 false positives), and all unresolved cross-class cases. Require every known positive to be emitted; manually adjudicate all negatives and uncertain candidates. This tests recall on controls and review burden, not general recall.
6. Run first on a deterministic stratified sample and preserve a complete candidate edge file. If any expected positive is missed, any control is unavailable, candidate caps are hit, or manual review is incomplete, stop without a split. Only after the sample gate passes should the bounded indexed full-corpus search run.

The current reports do not demonstrate that the indexed search implementation has been built or validated, and the pilot sample has not been independently re-adjudicated in this environment. No full-dataset candidate count, image coverage, unresolved-case count, missed-duplicate estimate, or final family count can therefore be stated. Filename lineage covers only recognized transformations; pHash cannot guarantee detection of severe crops, edits, or unrelated images with similar texture. These remain explicit false-negative risks.

## Split decision

Do not create a new manifest yet. A split made from the current family CSV would inherit unreviewed structural candidates, incomplete pHash coverage, and unresolved cross-class cases. No reliable group assignments exist for all 31,441 manifest entries, so class-distribution impact and no-overlap verification cannot be calculated without overstating evidence.

Once the candidate audit passes, make a new versioned manifest from the original entries only: keep confirmed families indivisible; keep suspected/unresolved families together conservatively or quarantine them from evaluation until human review; exclude unresolved conflicting-label families from validation/test metrics; assign independent groups with a fixed seed to train/development/confirmation/test while preserving per-class proportions as feasible. Keep the original held-out test entries out of all group-based assignment and selection decisions unless the approved protocol explicitly replaces the test split; never use test outcomes to optimize a model. Publish the manifest hash, per-class counts, group counts, quarantines, deviations, and an automated cross-split family-overlap check.

## Single recommended next action

Restore a reproducible local analysis environment with the exact recorded NumPy/Pillow versions (without touching project data), then independently rerun and preserve the corrected implementation against a larger adjudicated control set including the known cross-class cases. Revisit the full-dataset audit and split only if every control positive is found and all candidate edges are reviewable under the stated caps.
