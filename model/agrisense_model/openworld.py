"""Offline BioCLIP botanical species detector + disease-morphology open-world fusion."""
from dataclasses import dataclass
import glob
from io import BytesIO
import logging
import os
from pathlib import Path

from PIL import Image, ImageOps
import torch

from .multicrop import normalize_crop_name

OPENWORLD_ARCHITECTURE = 'bioclip-openworld-fusion-v1'


@dataclass(frozen=True)
class CropEntry:
    slug: str
    common_name: str
    scientific_name: str
    in_plantvillage: bool = False


CROP_CATALOG: tuple[CropEntry, ...] = (
    CropEntry('apple', 'Apple', 'Malus domestica', True),
    CropEntry('blueberry', 'Blueberry', 'Vaccinium corymbosum', True),
    CropEntry('cherry', 'Cherry', 'Prunus cerasus', True),
    CropEntry('corn', 'Corn (Maize)', 'Zea mays', True),
    CropEntry('grape', 'Grapevine', 'Vitis vinifera', True),
    CropEntry('orange', 'Orange / Citrus', 'Citrus sinensis', True),
    CropEntry('peach', 'Peach', 'Prunus persica', True),
    CropEntry('pepper', 'Bell Pepper', 'Capsicum annuum', True),
    CropEntry('potato', 'Potato', 'Solanum tuberosum', True),
    CropEntry('raspberry', 'Raspberry', 'Rubus idaeus', True),
    CropEntry('soybean', 'Soybean', 'Glycine max', True),
    CropEntry('squash', 'Squash', 'Cucurbita pepo', True),
    CropEntry('strawberry', 'Strawberry', 'Fragaria x ananassa', True),
    CropEntry('tomato', 'Tomato', 'Solanum lycopersicum', True),
    CropEntry('black pepper', 'Black Pepper', 'Piper nigrum', False),
    CropEntry('chili pepper', 'Chili Pepper', 'Capsicum frutescens', False),
    CropEntry('mango', 'Mango', 'Mangifera indica', False),
    CropEntry('banana', 'Banana', 'Musa acuminata', False),
    CropEntry('rice', 'Rice', 'Oryza sativa', False),
    CropEntry('wheat', 'Wheat', 'Triticum aestivum', False),
    CropEntry('rose', 'Rose', 'Rosa chinensis', False),
    CropEntry('hibiscus', 'Hibiscus', 'Hibiscus rosa-sinensis', False),
    CropEntry('coffee', 'Coffee', 'Coffea arabica', False),
    CropEntry('tea', 'Tea', 'Camellia sinensis', False),
    CropEntry('cucumber', 'Cucumber', 'Cucumis sativus', False),
    CropEntry('eggplant', 'Eggplant (Brinjal)', 'Solanum melongena', False),
    CropEntry('okra', 'Okra', 'Abelmoschus esculentus', False),
    CropEntry('papaya', 'Papaya', 'Carica papaya', False),
    CropEntry('guava', 'Guava', 'Psidium guajava', False),
    CropEntry('pomegranate', 'Pomegranate', 'Punica granatum', False),
    CropEntry('watermelon', 'Watermelon', 'Citrullus lanatus', False),
    CropEntry('lemon', 'Lemon / Lime', 'Citrus limon', False),
    CropEntry('coconut', 'Coconut Palm', 'Cocos nucifera', False),
    CropEntry('turmeric', 'Turmeric', 'Curcuma longa', False),
    CropEntry('ginger', 'Ginger', 'Zingiber officinale', False),
    CropEntry('onion', 'Onion', 'Allium cepa', False),
    CropEntry('garlic', 'Garlic', 'Allium sativum', False),
    CropEntry('cabbage', 'Cabbage', 'Brassica oleracea', False),
    CropEntry('spinach', 'Spinach', 'Spinacia oleracea', False),
    CropEntry('cotton', 'Cotton', 'Gossypium hirsutum', False),
    CropEntry('sugarcane', 'Sugarcane', 'Saccharum officinarum', False),
    CropEntry('basil', 'Basil', 'Ocimum basilicum', False),
    CropEntry('mint', 'Mint', 'Mentha spicata', False),
    CropEntry('sunflower', 'Sunflower', 'Helianthus annuus', False),
)

_CROP_BY_SLUG: dict[str, CropEntry] = {entry.slug: entry for entry in CROP_CATALOG}


def lookup_crop_entry(slug_or_name: str | None) -> CropEntry | None:
    if not slug_or_name:
        return None
    cleaned = slug_or_name.strip().lower()
    if cleaned in _CROP_BY_SLUG:
        return _CROP_BY_SLUG[cleaned]
    normalized = normalize_crop_name(cleaned)
    if normalized and normalized in _CROP_BY_SLUG:
        return _CROP_BY_SLUG[normalized]
    return None


@dataclass(frozen=True)
class SpeciesCandidate:
    slug: str
    common_name: str
    scientific_name: str
    in_plantvillage: bool
    similarity: float


_CONDITION_TEMPLATES: dict[str, dict] = {
    'healthy': {
        'condition_name': 'Healthy Foliage',
        'is_healthy': True,
        'causal_agent': 'None detected',
        'symptoms': [
            'Even green leaf blade without clear necrotic lesions or powdery fungal patches.',
            'No prominent concentric blight rings or severe chlorotic mottling detected.',
        ],
        'treatment_steps': [
            'Continue regular root-zone watering without soaking foliage late in the evening.',
            'Inspect leaf undersides weekly for early mites, aphids, or new spots.',
            'Maintain balanced nutrition and gentle pruning for airflow.',
        ],
        'prevention_steps': [
            'Keep space between plants so dew dries quickly after morning sunlight.',
            'Sanitize pruning shears between different plants.',
        ],
    },
    'virus': {
        'condition_name': 'Viral Mosaic / Yellow Mottling',
        'is_healthy': False,
        'causal_agent': 'Plant Virus (e.g., Mosaic / Yellow Mottle / Leaf Curl) or Severe Micronutrient Chlorosis',
        'symptoms': [
            'Alternating yellow-green mosaic mottling or veinal chlorosis across the leaf blade.',
            'Irregular pale patches without crisp concentric brown target rings.',
        ],
        'treatment_steps': [
            'Inspect leaf undersides immediately for sap-sucking vectors (whiteflies, aphids, mealybugs, thrips) and wash them off gently with water or insecticidal soap.',
            'Isolate symptomatic vines/stems and avoid touching healthy plants immediately after handling mottled foliage without washing hands and tools.',
            'Check whether soil deficiency (magnesium/nitrogen/iron) is contributing; apply a balanced micronutrient foliar/root feed if pests and curl are absent.',
            'If severe viral stunting spreads across new shoots, prune or rogue heavily infected stems after confirming with a local agricultural adviser.',
        ],
        'prevention_steps': [
            'Use certified virus-free cuttings or transplants when propagating.',
            'Control aphids and whiteflies early using sticky traps or horticultural oil.',
        ],
    },
    'bacterial': {
        'condition_name': 'Bacterial Leaf Spot / Blight',
        'is_healthy': False,
        'causal_agent': 'Bacterial pathogen (e.g., Xanthomonas / Pseudomonas spp.)',
        'symptoms': [
            'Dark brown-black lesions often bordered by faint yellow chlorotic halos.',
            'Water-soaked spots concentrated along leaf margins or moist leaf surfaces.',
        ],
        'treatment_steps': [
            'Trim away heavily spotted lower leaves with sanitized shears and discard them away from the bed (do not compost).',
            'Stop overhead watering immediately; water only at soil level in the morning.',
            'Increase spacing and airflow around the canopy so rain and dew dry quickly.',
            'Consult a local plant clinic or extension office before applying approved fixed-copper bactericide sprays.',
        ],
        'prevention_steps': [
            'Avoid working in plants while foliage is wet with rain or dew.',
            'Rotate susceptible crops out of affected soil for at least 2 seasons.',
        ],
    },
    'scorch': {
        'condition_name': 'Fungal Leaf Spot / Anthracnose / Leaf Scorch',
        'is_healthy': False,
        'causal_agent': 'Fungal pathogen (e.g., Colletotrichum / Cercospora / Diplocarpon spp.)',
        'symptoms': [
            'Scattered brown-to-dark sunken or necrotic spots across green leaf tissue.',
            'Possible yellowing halos or coalescing scorched patches near leaf tips or veins.',
        ],
        'treatment_steps': [
            'Pick off severely spotted leaves and clear fallen leaf debris from the soil surface (dispose outside the garden, not in compost).',
            'Keep foliage dry by watering exclusively at the root zone and avoid splashing soil onto lower leaves.',
            'Open crowded branches with light pruning to improve sunlight penetration and air movement.',
            'If infection keeps spreading in humid weather, consult a local agricultural adviser about labeled copper or biological fungicide sprays.',
        ],
        'prevention_steps': [
            'Apply clean organic mulch around the plant base to block spore splash from soil.',
            'Ensure good drainage around roots so humid stress does not weaken leaves.',
        ],
    },
    'early_blight': {
        'condition_name': 'Leaf Blight / Target Spot',
        'is_healthy': False,
        'causal_agent': 'Fungal blight pathogen (e.g., Alternaria / Corynespora / Phytophthora spp.)',
        'symptoms': [
            'Dark brown blight lesions with yellowing margins developing on older or exposed foliage.',
            'Expanding necrotic patches that can lead to premature leaf drop if unchecked.',
        ],
        'treatment_steps': [
            'Remove blighted leaves promptly and dispose of trimmings away from healthy crops.',
            'Improve airflow through staking/trellising and water strictly at the root base.',
            'Check adjacent leaves and stems over the next 5–7 days for lesion expansion.',
            'Seek local extension recommendations if rapidly spreading blight requires protective fungicide.',
        ],
        'prevention_steps': [
            'Rotate planting spots seasonally and clear crop debris thoroughly after harvest.',
            'Avoid heavy nitrogen bursts that produce overly dense, slow-drying foliage.',
        ],
    },
    'mildew': {
        'condition_name': 'Powdery / Downy Mildew',
        'is_healthy': False,
        'causal_agent': 'Fungal or oomycete mildew pathogen',
        'symptoms': [
            'Pale dusty fungal growth or pale yellowish patches spreading across leaf surfaces.',
            'Potential mild leaf distortion or premature senescence on shaded canopy foliage.',
        ],
        'treatment_steps': [
            'Prune shaded crowded shoots to increase sunlight exposure and breeze through the canopy.',
            'Remove heavily coated leaves cleanly without shaking spores onto neighboring plants.',
            'Water at the soil surface early in the day and avoid late-day humidity spikes.',
            'Ask a local garden center or extension officer about labeled sulfur, potassium bicarbonate, or bio-fungicide options.',
        ],
        'prevention_steps': [
            'Choose sunny planting sites with steady cross-ventilation.',
            'Avoid overcrowding seedlings and container plants.',
        ],
    },
    'rust': {
        'condition_name': 'Fungal Leaf Rust',
        'is_healthy': False,
        'causal_agent': 'Rust fungus (Pucciniales)',
        'symptoms': [
            'Small raised orange-brown, cinnamon, or reddish pustules scattered over foliage.',
            'Surrounding chlorotic stippling where fungal pustules erupt through leaf tissue.',
        ],
        'treatment_steps': [
            'Clip and bag rusted leaves carefully so orange spores do not scatter onto nearby foliage.',
            'Avoid overhead misting and keep leaves dry between irrigation cycles.',
            'Improve air circulation and remove nearby alternate weed hosts.',
            'Consult a local agricultural adviser if rust threatens young shoots or yield.',
        ],
        'prevention_steps': [
            'Plant rust-tolerant varieties when replanting and destroy heavily infected debris after harvest.',
        ],
    },
    'pest': {
        'condition_name': 'Mite / Sap-Sucking Pest Stress',
        'is_healthy': False,
        'causal_agent': 'Spider mites, thrips, whiteflies, or sucking insects',
        'symptoms': [
            'Fine pale stippling, bronzing, or localized leaf distortion caused by piercing-sucking pests.',
        ],
        'treatment_steps': [
            'Check the underside of leaves with bright light or a hand lens for tiny mites, webbing, or insects.',
            'Rinse leaf undersides gently with a clean water spray to dislodge mites without damaging foliage.',
            'Keep plants evenly hydrated; drought stress accelerates mite outbreaks.',
            'Use targeted insecticidal soap or horticultural neem oil on undersides only after confirming pests, avoiding broad-spectrum pesticides that harm beneficial predators.',
        ],
        'prevention_steps': [
            'Inspect newly introduced plants for pests for 1–2 weeks before placing near existing beds.',
        ],
    },
}


def map_multicrop_disease_family(raw_label: str, lesion_severity: float | None = None) -> str:
    lower = (raw_label or '').lower()
    if 'healthy' in lower:
        # Guard against PlantVillage healthy false-negatives on clearly spotted outdoor leaves.
        if lesion_severity is not None and lesion_severity >= 12.0:
            return 'scorch'
        return 'healthy'
    if 'virus' in lower or 'curl' in lower or 'mosaic' in lower or 'haunglongbing' in lower:
        return 'virus'
    if 'bacterial' in lower:
        return 'bacterial'
    if 'powdery_mildew' in lower or 'leaf_mold' in lower:
        return 'mildew'
    if 'rust' in lower:
        return 'rust'
    if 'spider_mite' in lower:
        return 'pest'
    if 'early_blight' in lower or 'late_blight' in lower or 'northern_leaf_blight' in lower or 'target_spot' in lower or 'leaf_blight' in lower:
        return 'early_blight'
    return 'scorch'


def build_offline_diagnosis(
    crop_entry: CropEntry,
    disease_family: str,
    lesion_severity: float | None,
    analysis_engine: str,
    plant_part: str = 'leaf',
) -> tuple[str, dict]:
    profile = dict(_CONDITION_TEMPLATES.get(disease_family, _CONDITION_TEMPLATES['scorch']))
    condition_name = profile['condition_name']
    severity_note = (
        f' Measured visual leaf discoloration/lesion area is approximately {lesion_severity:.1f}%.'
        if lesion_severity is not None and not profile['is_healthy']
        else ''
    )
    summary = (
        f"Identified plant as {crop_entry.common_name} ({crop_entry.scientific_name}). "
        f"Leaf morphology matches {condition_name}.{severity_note}"
    )
    disease_label = f"{crop_entry.common_name} — {condition_name}"
    details = {
        'plant_common_name': crop_entry.common_name,
        'plant_scientific_name': crop_entry.scientific_name,
        'plant_part': plant_part,
        'condition_name': condition_name,
        'is_healthy': bool(profile['is_healthy']),
        'causal_agent': profile['causal_agent'],
        'summary': summary,
        'symptoms': list(profile['symptoms']),
        'treatment_steps': list(profile['treatment_steps']),
        'prevention_steps': list(profile['prevention_steps']),
        'analysis_engine': analysis_engine,
    }
    return disease_label, details


class OpenWorldPlantClassifier:
    """Zero-shot botanical species classifier backed by cached BioCLIP (ViT-B-16)."""

    def __init__(self, weights_path: str | Path | None = None):
        import open_clip

        resolved = Path(weights_path) if weights_path else self._find_cached_weights()
        if not resolved or not resolved.is_file():
            raise FileNotFoundError('Cached BioCLIP weights are unavailable locally.')
        os.environ.setdefault('HF_HUB_OFFLINE', '1')
        self._model, _, self._preprocess = open_clip.create_model_and_transforms(
            'ViT-B-16', pretrained=str(resolved), device='cpu',
        )
        self._model.eval()
        tokenizer = open_clip.get_tokenizer('ViT-B-16')

        templates = (
            'a close-up photograph of a {} {} leaf',
            'a field photo of {} ({}) plant foliage',
            'botanical specimen of {} {} leaf',
        )
        embs = []
        with torch.inference_mode():
            for entry in CROP_CATALOG:
                texts = [tpl.format(entry.slug, entry.scientific_name) for tpl in templates]
                encoded = self._model.encode_text(tokenizer(texts))
                encoded = encoded / encoded.norm(dim=-1, keepdim=True)
                mean_vec = encoded.mean(dim=0)
                mean_vec = mean_vec / mean_vec.norm()
                embs.append(mean_vec)
        self._species_features = torch.stack(embs)
        self.weights_path = resolved.resolve()
        logging.getLogger(__name__).info('BioCLIP open-world botanical classifier loaded locally (%d species)', len(CROP_CATALOG))

    @staticmethod
    def _find_cached_weights() -> Path | None:
        configured = os.getenv('AGRISENSE_BIOCLIP_WEIGHTS')
        if configured:
            return Path(configured)
        matches = glob.glob(str(Path.home() / '.cache/huggingface/hub/models--imageomics--bioclip/snapshots/*/open_clip_pytorch_model.bin'))
        return Path(sorted(matches)[0]) if matches else None

    def identify_species(self, image: bytes, top_k: int = 5) -> list[SpeciesCandidate]:
        with Image.open(BytesIO(image)) as decoded:
            rgb = ImageOps.exif_transpose(decoded).convert('RGB')
            w, h = rgb.size
            side = int(min(w, h) * 0.78)
            left, top = (w - side) // 2, (h - side) // 2
            center = rgb.crop((left, top, left + side, top + side))
            batch = torch.stack([self._preprocess(rgb), self._preprocess(center)])
        with torch.inference_mode():
            features = self._model.encode_image(batch)
            features = features / features.norm(dim=-1, keepdim=True)
            pooled = features.mean(dim=0, keepdim=True)
            pooled = pooled / pooled.norm(dim=-1, keepdim=True)
            sims = (pooled @ self._species_features.T)[0]
        order = sims.argsort(descending=True)[:top_k]
        results: list[SpeciesCandidate] = []
        for idx in order.tolist():
            entry = CROP_CATALOG[idx]
            results.append(SpeciesCandidate(
                slug=entry.slug,
                common_name=entry.common_name,
                scientific_name=entry.scientific_name,
                in_plantvillage=entry.in_plantvillage,
                similarity=float(sims[idx].item()),
            ))
        return results
