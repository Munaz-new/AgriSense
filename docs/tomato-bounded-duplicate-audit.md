# Tomato bounded duplicate-candidate audit

**Scope:** read-only review of the seven visually uncertain cross-class pHash links in `tomato-image-family-review.csv`, plus nine previously screened visual controls. No full-dataset pair search was run for this audit. The dataset root was `<dataset-root>`; the curated manifest is `model/data/tomato_splits.json` (SHA-256 `3605fb12256d269cc1ba8c348f9f8a91d2308265523d9ea00dff5e83621290a6`). Paths under `train/` and `valid/` are physical dataset locations; the table reports logical manifest membership, so a manifest `test` member may have a physical path beginning `train/`.

## Seven uncertain cross-class links

The distances below were recalculated using the fixed pairwise orientation procedure described later. `Prior d` is the value preserved in the review CSV. pHash distance is a similarity signal only; it does not prove the images share a source or that either disease label is correct.

| Family links | Original manifest split and label | Prior d | Fixed d | Visual evidence and disposition |
|---|---|---:|---:|---|
| `train/Spider_mites Two-spotted_spider_mite/db678f0b-cd38-408c-9029-33296dcd568d___Com.G_SpM_FL 8522.JPG` ↔ `valid/Target_Spot/1dcaf64c-19e6-4854-8d99-53c30dbefcef___Com.G_TgS_FL 0999_180deg.JPG` | test Spider mites ↔ validation Target Spot | 4 | 6 | Same plain gray background, similar leaf outline and shadow. Orientation/crop differ; no decisive matching lesion or pixel landmark established. **Unresolved; suspected visual family only.** |
| Spider mites image above ↔ `train/Target_Spot/1dcaf64c-19e6-4854-8d99-53c30dbefcef___Com.G_TgS_FL 0999.JPG` | test Spider mites ↔ train Target Spot | 4 | 6 | Same broad silhouette/background; surface detail and visible marks do not establish identity. **Unresolved.** |
| Spider mites image above ↔ `train/Target_Spot/1dcaf64c-19e6-4854-8d99-53c30dbefcef___Com.G_TgS_FL 0999_flipTB.JPG` | test Spider mites ↔ train Target Spot | 4 | 6 | This Target Spot file is a transformed version of the preceding Target Spot source. Its match to the Spider mites image remains uncertain. **Unresolved.** |
| `valid/Tomato_mosaic_virus/ba31b5ca-1a78-46f9-a76a-c203d81077d4___PSU_CG 2401_newPixel25.JPG` ↔ `train/Leaf_Mold/b2ba5e8d-5cbd-472c-b736-84949fa2b8ad___Crnl_L.Mold 6744.JPG` | validation TMV ↔ train Leaf Mold | 4 | 6 | The leaf silhouette, gray background and cast shadow look notably alike, but the TMV image is highly overexposed and differently framed. **Suspected same-source image; not confirmed.** |
| TMV image above ↔ `train/Leaf_Mold/b2ba5e8d-5cbd-472c-b736-84949fa2b8ad___Crnl_L.Mold 6744_flipTB.JPG` | validation TMV ↔ train Leaf Mold | 4 | 6 | Same uncertainty; the Leaf Mold file is an augmentation of the prior Leaf Mold source. **Suspected family link.** |
| TMV image above ↔ `train/Leaf_Mold/b2ba5e8d-5cbd-472c-b736-84949fa2b8ad___Crnl_L.Mold 6744_180deg.JPG` | validation TMV ↔ train Leaf Mold | 4 | 6 | Same uncertainty; this is another transformed Leaf Mold variant. **Suspected family link.** |
| `train/Bacterial_spot/BS_(9).jpg` ↔ `valid/Late_blight/71c944d61b08f6373a9a38d3c250cb2e_jpg.rf.67f2fbcb48473be05cd0e322b188b729.jpg` | train Bacterial spot ↔ validation Late blight | 2 | 0 | The same tomato plant scene, leaf shape, lesion placement, fruit and background are visible; one image is a crop/rescale of the other. **Visually confirmed shared scene/photo family at crop-rescale level; cross-class label conflict candidate.** The disease label itself remains unadjudicated. |

These seven links involve ten distinct image paths because several links share transformed source images. They form three visual clusters. The Bacterial spot/Late blight pair is a visually confirmed shared scene/photo family at crop-rescale level. The three Leaf Mold/TMV links remain suspected; the three Target Spot/Spider mites links remain unresolved. None is an exact decoded-pixel duplicate according to the manifest digests.

### Case status summary

- **Confirmed:** one Bacterial spot/Late blight pair shares the same photographed plant/scene under crop and rescaling. No pair is an exact decoded-pixel duplicate.
- **Suspected:** the three Leaf Mold/TMV links may connect one source family, but exposure and framing leave identity uncertain.
- **Rejected:** none of the seven is rejected solely from this review. In the separate control sample, two visually distinct pairs are rejected as source duplicates despite fixed pHash distances of 0 and 2 (`Septoria-Leaf-Spot (1).jpg` ↔ `unnamed.jpg`; `a142b58c-1713-4e17-a68c-96eaf4b5ae23___PSU_CG 2219_new30degFlipLR.JPG` ↔ `0c4b06d5-4053-44fc-99b6-504934fdd3a9___GH_HL Leaf 199.1_new30degFlipLR.JPG`).
- **Unresolved:** the three Target Spot/Spider mites links do not establish whether the leaves are the same specimen. Disease-label correctness remains unadjudicated for all seven links; shared image identity does not determine the correct disease class.

## Why the latest pHash result exploded

The earlier screen is described in the CSV as an “orientation-canonical pHash” with a 63-bit signature and Hamming threshold `<=4`, but its original script and complete hit list were not saved. Therefore its **14,005** reported cross-split pair count cannot be independently reproduced from a tracked implementation.

The temporary latest recomputation script (`/tmp/build_tomato_families.py`) did an all-cross-split comparison and emitted 3,401,119 CSV lines. After subtracting its 12,806 filename-family rows and the header, that corresponds to **1,694,156 pHash pair edges**. That output should be discarded as an analysis result: it was far larger than the earlier screen and its implementation was not validated before running the full comparison.

The concrete methodological defect is how orientation was reduced. It computed eight transformed hashes per image and selected the **numerically smallest hash integer** independently for each image, then compared those two selected values. This is not the minimum Hamming distance between the two images’ orientation variants; numeric ordering is unrelated to Hamming distance. On these seven links, the earlier values marked six links at distance 4 and one at distance 2, whereas explicit pairwise comparison across orientations yielded six at distance 6 and one at distance 0. This disagreement shows that the stored candidates depend on the reduction method. The lost original implementation and hit list prevent attributing the entire 14,005-to-1,694,156 increase to this defect alone.

## Fixed bounded procedure and diagnostic counts

For the bounded recalculation (Python 3.14.7, NumPy 2.5.2, Pillow 12.3.0), each image was EXIF-transposed, converted to 8-bit grayscale, resized to 32×32 with Pillow LANCZOS, then transformed using a 2-D orthonormal DCT. For `N=32`, the basis was `D[k,n] = sqrt(2/N) * alpha[k] * cos(pi*(2*n+1)*k/(2*N))`, with `alpha[0]=1/sqrt(2)` and `alpha[k]=1` otherwise; coefficients were `D @ image @ D.T`. The top-left 8×8 coefficients excluding DC were flattened row-major and thresholded at their median; each bit is 1 when its coefficient is above the median, yielding 63 bits. For orientation tolerance, hashes were computed for rotations 0°, 90°, 180°, 270° and each horizontal-flip state. Pair distance is the **minimum Hamming distance over all 64 cross-image orientation-hash comparisons**. This avoids selecting a hash by numeric magnitude.

The review threshold remains `<=4` solely as a candidate-queue threshold from the earlier audit; it is not a duplicate decision rule. Distances 5–8 are retained for the bounded diagnostic but are not queued at this threshold. Exact decoded-image digest remains the separate proof of pixel identity.

| Bounded sample | `d = 0` | `d <= 2` | `d <= 4` | `d <= 6` | Interpretation |
|---|---:|---:|---:|---:|---|
| Seven uncertain links | 1 / 7 | 1 / 7 | 1 / 7 | 7 / 7 | Only the Bacterial spot/Late blight scene pair passes `<=4`; six visually uncertain links land at 6. |
| Five visually matched cross-class controls | 5 / 5 | 5 / 5 | 5 / 5 | 5 / 5 | All same-scene pairs score 0 under the fixed method. |
| Four visually distinct pHash controls | 1 / 4 | 2 / 4 | 2 / 4 | 4 / 4 | Two distinct-leaf controls still pass `<=4`, including one at distance 0. |
| Combined 16-pair diagnostic set | 7 / 16 | 8 / 16 | 8 / 16 | 16 / 16 | A small, deliberately selected diagnostic set, not a representative accuracy estimate. |

The visually distinct controls included examples with distance 0 and 2. Thus even this fixed hash and threshold can produce false candidates. Keep pHash as a review aid; never auto-merge or relabel from it.

### Reproducible candidate-counting protocol for a future bounded run

1. Freeze and record the manifest file hash, dataset root, code/version, Pillow and NumPy versions, EXIF policy, grayscale conversion, resize kernel, DCT basis/normalization, bit ordering, and transform set above.
2. First validate on a fixed, human-adjudicated control set containing exact duplicates, transformed/cropped same-source pairs, and visually distinct lookalikes. Record the pair distances and candidate counts at `d=0`, `d<=2`, and `d<=4` before searching more data. A threshold is useful only as a queue setting after these controls are agreed.
3. For an initial bounded pilot, select 34 paths per class from each logical manifest split by ascending SHA-256 of `seed || manifest-relative path`, with seed `20261010`. This caps the sample at 1,122 images (374 per split) and the cross-split comparison at 419,628 pairs. Keep the 16 reviewed controls in the run even if they fall outside this deterministic sample. Do not expand beyond this pilot without reviewing its results.
4. Emit pair edges with distances; do not create transitive families from pHash edges. Report `d=0`, `d<=2`, and `d<=4` counts and unique paths separately from pair counts. If more than 200 pairs meet `d<=4`, stop the pilot for review rather than silently truncating the candidate list. Visually inspect every emitted edge and retain `confirmed`, `suspected`, `rejected`, or `unresolved` status with evidence. Do not extrapolate the small control-set rates to the full dataset.

## Coverage and decision

The existing family CSV includes 2,894 filename-derived cross-boundary groups and the 22 cross-class pHash links from the earlier screen. Its filename families are structural candidates, not individually image-reviewed. It does not enumerate the earlier screen’s same-class pHash-only edges. The original pHash script/hit list is unavailable, and the latest all-cross-split recomputation is invalidated by its unvalidated orientation reduction. Consequently, candidate coverage is incomplete and the reported pair counts from the two broad screens are not comparable as reliable measurements.

**Family assignments are not yet sufficiently reliable for leakage-controlled split design.** The visually obvious filename/augmentation families can serve as a review queue, but suspected cross-class clusters need adjudication and a bounded, validated candidate-generation pass must produce an auditable edge list. Until then, do not treat the CSV’s proposed IDs as final split groups. The next step is to approve a bounded image-family adjudication pass using the fixed hash method and explicit candidate limit, followed by review of the resulting edges. No source images, manifest, existing review CSV, model code, checkpoints or weights were changed; no split was created, and no training or GitHub operation occurred.
