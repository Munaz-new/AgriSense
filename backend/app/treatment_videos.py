"""Generate concise, plain-English animated treatment guide MP4 clips locally."""
from dataclasses import dataclass
from io import BytesIO
import os
from pathlib import Path
import re
import subprocess
from threading import Lock
from typing import Callable

from PIL import Image, ImageDraw, ImageFont

WIDTH = 720
HEIGHT = 406
FPS = 12

_FONT_REGULAR = Path('/usr/share/fonts/Adwaita/AdwaitaSans-Regular.ttf')
_GEN_LOCKS: dict[str, Lock] = {}
_GEN_LOCKS_GUARD = Lock()


@dataclass(frozen=True)
class VideoGuide:
    key: str
    title: str
    subtitle: str
    steps: tuple[tuple[str, str], ...]  # (icon_kind, plain_text)


def _font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    if _FONT_REGULAR.is_file():
        return ImageFont.truetype(str(_FONT_REGULAR), size)
    return ImageFont.load_default(size=size)


def _wrap(draw: ImageDraw.ImageDraw, text: str, font, max_width: int) -> list[str]:
    lines: list[str] = []
    for paragraph in text.split('\n'):
        words = paragraph.split()
        current = ''
        for word in words:
            candidate = f'{current} {word}'.strip()
            if draw.textlength(candidate, font=font) <= max_width:
                current = candidate
            else:
                if current:
                    lines.append(current)
                current = word
        if current:
            lines.append(current)
    return lines


def _draw_illustration(draw: ImageDraw.ImageDraw, kind: str, cx: int, cy: int, phase: float):
    # Soft circular stage on the left side of each step scene.
    draw.ellipse((cx - 86, cy - 86, cx + 86, cy + 86), fill=(228, 240, 224), outline=(33, 100, 73), width=3)
    bob = int(4 * (phase - 0.5))
    if kind == 'prune':
        # Branch + spotted leaf/fruit being trimmed away
        draw.line((cx - 58, cy + 28, cx + 52, cy - 22), fill=(104, 72, 48), width=7)
        draw.ellipse((cx - 38, cy - 42 + bob, cx + 10, cy + 2 + bob), fill=(176, 84, 58), outline=(120, 48, 36), width=3)
        draw.ellipse((cx - 22, cy - 26 + bob, cx - 10, cy - 14 + bob), fill=(72, 34, 24))
        draw.ellipse((cx + 12, cy - 52, cx + 58, cy - 10), fill=(52, 138, 86), outline=(28, 88, 55), width=3)
        # Shears cut line
        draw.line((cx - 10, cy + 16, cx + 16, cy - 14), fill=(214, 62, 50), width=4)
    elif kind == 'water':
        # Soil line + green plant + water drop aiming strictly at roots
        draw.rectangle((cx - 60, cy + 30, cx + 60, cy + 48), fill=(116, 84, 58))
        draw.line((cx, cy + 30, cx, cy - 28), fill=(46, 130, 82), width=6)
        draw.ellipse((cx - 34, cy - 46, cx - 2, cy - 18), fill=(62, 148, 94))
        draw.ellipse((cx + 2, cy - 50, cx + 36, cy - 22), fill=(62, 148, 94))
        dy = cy - 10 + int(phase * 28)
        draw.polygon([(cx + 28, dy - 14), (cx + 18, dy + 2), (cx + 38, dy + 2)], fill=(45, 138, 212))
        draw.ellipse((cx + 18, dy - 4, cx + 38, dy + 12), fill=(45, 138, 212))
    elif kind == 'airflow':
        # Sun + breeze curves around open plant
        draw.ellipse((cx - 54, cy - 58, cx - 22, cy - 26), fill=(242, 184, 48))
        draw.line((cx, cy + 40, cx, cy - 18), fill=(46, 130, 82), width=6)
        draw.ellipse((cx - 28, cy - 34, cx + 28, cy + 10), fill=(64, 152, 98))
        shift = int(phase * 14)
        for offset in (-12, 6, 24):
            draw.line((cx - 52 + shift, cy + offset, cx + 42 + shift, cy + offset), fill=(66, 148, 178), width=4)
    elif kind == 'clean':
        # Basket/bin + broom/clean leaves symbol
        draw.rectangle((cx - 38, cy - 8, cx + 38, cy + 44), fill=(240, 224, 198), outline=(124, 92, 58), width=3)
        draw.ellipse((cx - 22, cy - 28 + bob, cx + 4, cy - 6 + bob), fill=(164, 86, 62))
        draw.ellipse((cx + 2, cy - 24 - bob, cx + 26, cy - 4 - bob), fill=(138, 72, 52))
        draw.line((cx - 46, cy + 52, cx + 46, cy + 52), fill=(33, 100, 73), width=5)
    else:
        # Inspection / magnifying glass over leaf
        draw.ellipse((cx - 42, cy - 34, cx + 26, cy + 28), fill=(68, 156, 102), outline=(28, 88, 55), width=3)
        draw.ellipse((cx - 12 + bob, cy - 20, cx + 32 + bob, cy + 24), fill=(244, 249, 244), outline=(33, 100, 73), width=5)
        draw.line((cx + 26 + bob, cy + 18, cx + 52 + bob, cy + 46), fill=(33, 100, 73), width=7)


def _classify_step_icon(text: str) -> str:
    lower = text.lower()
    if any(w in lower for w in ('prune', 'remove', 'pick off', 'discard', 'bag', 'mummified', 'canker')):
        return 'prune'
    if any(w in lower for w in ('water', 'drip', 'irrigation', 'soil', 'wetting', 'moisture')):
        return 'water'
    if any(w in lower for w in ('airflow', 'air', 'sunlight', 'ventilation', 'spacing', 'canopy')):
        return 'airflow'
    if any(w in lower for w in ('rake', 'clean', 'sanitize', 'store', 'mulch', 'fallen', 'rotate')):
        return 'clean'
    return 'inspect'


def format_video_title(disease: str) -> str:
    if disease.startswith('fresh_') or disease.startswith('rotten_'):
        status, fruit = disease.split('_', 1)
        fruit_title = fruit.replace('_', ' ').title()
        return f'{fruit_title} Fruit — {"Fresh / Healthy" if status == "fresh" else "Rotten / Spoiled"}'
    if '___' in disease:
        raw_crop, raw_cond = disease.split('___', 1)
        crop = raw_crop.replace(',', ' ').replace('_', ' ').strip().title()
        cond = raw_cond.replace('_', ' ').strip().title()
        return f'{crop} — {cond}'
    return disease.replace('_', ' ').title()


def build_video_guide(disease: str, summary: str, steps: list[str]) -> VideoGuide:
    cleaned_steps = tuple((_classify_step_icon(step), step) for step in steps[:4])
    return VideoGuide(
        key=disease,
        title=format_video_title(disease),
        subtitle=summary or 'Follow these clear field care steps and confirm locally before spraying.',
        steps=cleaned_steps,
    )


def render_treatment_video(guide: VideoGuide, output_path: Path) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    key_lock: Lock
    with _GEN_LOCKS_GUARD:
        key_lock = _GEN_LOCKS.setdefault(str(output_path), Lock())

    with key_lock:
        if output_path.is_file() and output_path.stat().st_size > 0:
            return output_path

        title_font = _font(30)
        sub_font = _font(19)
        badge_font = _font(15)
        step_font = _font(21)
        footer_font = _font(14)

        scenes: list[tuple[int, Callable[[float], Image.Image]]] = []

        def make_intro(progress: float) -> Image.Image:
            img = Image.new('RGB', (WIDTH, HEIGHT), (28, 79, 56))
            draw = ImageDraw.Draw(img)
            draw.rounded_rectangle((28, 28, WIDTH - 28, HEIGHT - 28), radius=22, outline=(146, 204, 162), width=2)
            draw.text((54, 54), 'AGRISENSE TREATMENT VIDEO GUIDE', font=badge_font, fill=(212, 230, 201))
            y = 104
            for line in _wrap(draw, guide.title, title_font, WIDTH - 108):
                draw.text((54, y), line, font=title_font, fill=(255, 255, 255))
                y += 38
            y += 14
            for line in _wrap(draw, guide.subtitle, sub_font, WIDTH - 108)[:4]:
                draw.text((54, y), line, font=sub_font, fill=(228, 240, 224))
                y += 28
            bar_w = int((WIDTH - 108) * progress)
            draw.rectangle((54, HEIGHT - 56, WIDTH - 54, HEIGHT - 48), fill=(48, 108, 80))
            draw.rectangle((54, HEIGHT - 56, 54 + bar_w, HEIGHT - 48), fill=(212, 230, 201))
            return img

        scenes.append((FPS * 3, make_intro))

        total_steps = max(1, len(guide.steps))
        for idx, (icon_kind, step_text) in enumerate(guide.steps, start=1):
            def make_step(progress: float, idx=idx, icon_kind=icon_kind, step_text=step_text) -> Image.Image:
                img = Image.new('RGB', (WIDTH, HEIGHT), (244, 247, 242))
                draw = ImageDraw.Draw(img)
                draw.rectangle((0, 0, WIDTH, 66), fill=(28, 79, 56))
                draw.text((28, 20), f'{guide.title} · Step {idx} of {total_steps}', font=sub_font, fill=(255, 255, 255))
                _draw_illustration(draw, icon_kind, 132, 218, progress)
                draw.rounded_rectangle((244, 96, WIDTH - 28, HEIGHT - 64), radius=16, fill=(255, 255, 255), outline=(214, 224, 212), width=2)
                draw.text((266, 114), f'WHAT TO DO (STEP {idx})', font=badge_font, fill=(33, 100, 73))
                y = 148
                for line in _wrap(draw, step_text, step_font, WIDTH - 294)[:6]:
                    draw.text((266, y), line, font=step_font, fill=(24, 38, 30))
                    y += 30
                draw.text((28, HEIGHT - 34), 'Guidance only — confirm locally before applying sprays.', font=footer_font, fill=(104, 118, 110))
                overall = (idx - 1 + progress) / total_steps
                draw.rectangle((28, HEIGHT - 50, WIDTH - 28, HEIGHT - 44), fill=(220, 228, 218))
                draw.rectangle((28, HEIGHT - 50, 28 + int((WIDTH - 56) * overall), HEIGHT - 44), fill=(33, 100, 73))
                return img

            scenes.append((FPS * 4, make_step))

        tmp_path = output_path.with_suffix('.tmp.mp4')
        cmd = [
            'ffmpeg', '-y', '-loglevel', 'error',
            '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{WIDTH}x{HEIGHT}', '-r', str(FPS),
            '-i', 'pipe:0',
            '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
            str(tmp_path),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
        assert proc.stdin is not None
        try:
            for frame_count, renderer in scenes:
                for f in range(frame_count):
                    frame = renderer(f / max(1, frame_count - 1))
                    proc.stdin.write(frame.tobytes())
            proc.stdin.close()
            stderr = proc.stderr.read().decode('utf-8', errors='replace') if proc.stderr else ''
            ret = proc.wait(timeout=30)
            if ret != 0 or not tmp_path.is_file():
                raise RuntimeError(f'Video encoding failed: {stderr}')
            os.replace(tmp_path, output_path)
        finally:
            tmp_path.unlink(missing_ok=True)
        return output_path


_LEAF_SPOT_STEPS = (
    '1. Remove heavily spotted lower leaves and avoid handling plants while wet.',
    '2. Water at the base of the plant so foliage stays dry.',
    '3. Prune and space plants for good sunlight and airflow.',
    '4. Ask a local agricultural adviser before choosing any spray.',
)
_HEALTHY_LEAF_STEPS = (
    '1. No clear disease pattern detected, though hidden pests or early spots can still exist.',
    '2. Water evenly at the soil base and keep leaves dry.',
    '3. Inspect leaf undersides regularly and clear fallen plant debris.',
)

TREATMENT_SCRIPTS: dict[str, tuple[str, tuple[str, ...]]] = {
    'Bacterial_spot': ('Bacterial leaf spot causes dark water-soaked leaf spots.', _LEAF_SPOT_STEPS),
    'Early_blight': ('Early blight causes dark target-ring spots starting on older leaves.', _LEAF_SPOT_STEPS),
    'Septoria_leaf_spot': ('Septoria leaf spot creates small gray-centered spots on lower leaves.', _LEAF_SPOT_STEPS),
    'Late_blight': (
        'Late blight spreads rapidly in cool, wet weather.',
        (
            '1. Remove and bag infected leaves immediately; do not compost.',
            '2. Stop overhead watering and keep foliage as dry as possible.',
            '3. Seek prompt confirmation from a local plant diagnostic adviser.',
        ),
    ),
    'Leaf_Mold': (
        'Leaf mold thrives in high humidity on greenhouse and tunnel tomatoes.',
        (
            '1. Open vents, increase airflow, and prune crowded leaves.',
            '2. Water only at the soil base using drip irrigation.',
            '3. Remove badly yellowed leaves and sanitize tools.',
        ),
    ),
    'Spider_mites Two-spotted_spider_mite': (
        'Two-spotted spider mites cause stippled yellowing and fine webbing under leaves.',
        (
            '1. Check leaf undersides with a magnifier to confirm mites and webbing.',
            '2. Water plants well to avoid drought stress and rinse dust off leaves.',
            '3. Avoid broad-spectrum insecticides that kill helpful mite predators.',
        ),
    ),
    'Tomato_Yellow_Leaf_Curl_Virus': (
        'Tomato yellow leaf curl virus spreads via whiteflies and stunts new shoots.',
        (
            '1. Inspect plants for tiny whiteflies on leaf undersides.',
            '2. Seek local extension advice for whitefly control and plant removal.',
            '3. Use virus-free transplants and resistant varieties next season.',
        ),
    ),
    'Tomato_mosaic_virus': (
        'Tomato mosaic virus spreads easily by touch on hands, tools, and sap.',
        (
            '1. Wash hands and sanitize pruners between plants.',
            '2. Avoid touching healthy plants after handling infected foliage.',
            '3. Ask a local adviser about sanitation and resistant seeds.',
        ),
    ),
    'powdery_mildew': (
        'Powdery mildew leaves a white dusty fungal coating on tomato leaves.',
        (
            '1. Water steadily at the roots and avoid drought stress.',
            '2. Prune overcrowded leaves to let sunlight and air reach the canopy.',
            '3. Ask a local adviser if young plants show severe spread.',
        ),
    ),
    'healthy': ('No obvious tomato leaf disease pattern was detected.', _HEALTHY_LEAF_STEPS),
    'Apple___Apple_scab': (
        'Apple scab is a fungal infection causing olive-green to dark spots on leaves and fruit.',
        (
            '1. Pick off spotted leaves and rake up all fallen leaves around the tree.',
            '2. Prune crowded inner branches for better sunlight and airflow.',
            '3. Water at the base of the tree rather than wetting leaves.',
            '4. Ask a local extension office about spring bud-break preventive sprays.',
        ),
    ),
    'Apple___Black_rot': (
        'Black rot is a fungal disease causing purple-brown leaf spots, fruit rot, and bark cankers.',
        (
            '1. Prune out dead wood, branch cankers, and shriveled mummified fruit.',
            '2. Clean up fallen leaves and rotting fruit under the tree.',
            '3. Water at the root zone and keep mulch away from the trunk.',
            '4. Consult a local adviser about bloom-time protective sprays.',
        ),
    ),
    'Apple___Cedar_apple_rust': (
        'Cedar apple rust causes bright yellow-orange spots and cycles between apple and cedar trees.',
        (
            '1. Check nearby cedar/juniper trees in spring and prune out rust galls.',
            '2. Remove severely spotted apple leaves and prune for airflow.',
            '3. Water at soil level and keep the tree healthy.',
            '4. Ask your local extension about pink-bud sprays or rust-resistant varieties.',
        ),
    ),
    'Apple___healthy': ('No obvious apple leaf disease pattern was detected.', _HEALTHY_LEAF_STEPS),
    'Cherry_(including_sour)___Powdery_mildew': (
        'Powdery mildew leaves a white powdery coating on cherry leaves and shoots.',
        (
            '1. Prune coated shoots and open the canopy for sunlight and airflow.',
            '2. Water at the roots and avoid heavy late-season nitrogen.',
            '3. Ask a local extension adviser about labeled spray options.',
        ),
    ),
    'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot': (
        'Gray leaf spot causes rectangular tan-gray lesions between corn veins.',
        (
            '1. Remove heavily affected lower leaves and avoid overhead watering.',
            '2. Rotate crops and clear infected corn residue after harvest.',
            '3. Choose resistant hybrids next season.',
        ),
    ),
    'Corn_(maize)___Common_rust_': (
        'Common rust produces small cinnamon-brown pustules on corn leaves.',
        (
            '1. Avoid wetting foliage when watering and monitor young sweet corn.',
            '2. Plant rust-resistant corn varieties next season.',
            '3. Ask a local agronomist if young plants show heavy rust.',
        ),
    ),
    'Corn_(maize)___Northern_Leaf_Blight': (
        'Northern leaf blight causes long cigar-shaped gray-tan lesions on corn leaves.',
        (
            '1. Rotate corn out of the same plot and clear crop residue.',
            '2. Water at soil level to keep leaves dry.',
            '3. Select resistant varieties and ask local extension if spreading early.',
        ),
    ),
    'Grape___Black_rot': (
        'Grape black rot causes brown circular leaf spots and shriveled black berries.',
        (
            '1. Remove mummified berries and infected leaves from vines and ground.',
            '2. Prune and trellis vines for maximum airflow and sunlight.',
            '3. Ask a local extension adviser about early-season preventive sprays.',
        ),
    ),
    'Grape___Esca_(Black_Measles)': (
        'Esca is a wood-vascular disease creating tiger-stripe patterns on grape leaves.',
        (
            '1. Prune during dry weather and sanitize tools between vines.',
            '2. Remove dead wood well below discolored trunk tissue.',
            '3. Seek local viticulture diagnostic help before spraying.',
        ),
    ),
    'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)': (
        'Grape leaf blight causes dark brown angular spots that can drop leaves early.',
        (
            '1. Rake and discard fallen grape leaves and prune for airflow.',
            '2. Water at the base rather than overhead.',
            '3. Consult local extension for suitable management options.',
        ),
    ),
    'Orange___Haunglongbing_(Citrus_greening)': (
        'Citrus greening (HLB) is a serious bacterial disease spread by psyllid insects.',
        (
            '1. Contact your local agricultural extension service promptly for confirmation.',
            '2. Do not move cuttings or nursery plants from affected trees.',
            '3. Manage psyllids according to local official guidance.',
        ),
    ),
    'Peach___Bacterial_spot': (
        'Bacterial spot causes small dark leaf spots and pitted spots on peach fruit.',
        (
            '1. Prune for an open canopy and water only at the root zone.',
            '2. Avoid excess nitrogen fertilizer that pushes soft susceptible growth.',
            '3. Ask a local adviser about dormant copper and resistant varieties.',
        ),
    ),
    'Pepper,_bell___Bacterial_spot': (
        'Bacterial leaf spot causes dark water-soaked spots on pepper leaves.',
        _LEAF_SPOT_STEPS,
    ),
    'Potato___Early_blight': (
        'Early blight causes dark target-ring spots on older potato leaves.',
        _LEAF_SPOT_STEPS,
    ),
    'Potato___Late_blight': (
        'Late blight spreads rapidly to neighboring potatoes and tomatoes in damp weather.',
        (
            '1. Remove and bag infected foliage immediately; do not compost.',
            '2. Avoid overhead watering and use certified disease-free seed potatoes.',
            '3. Seek prompt confirmation from a local plant clinic.',
        ),
    ),
    'Squash___Powdery_mildew': (
        'Powdery mildew creates white dusty spots across squash leaves.',
        (
            '1. Space plants well, prune crowded shaded leaves, and water at the soil base.',
            '2. Plant powdery-mildew-resistant squash varieties next season.',
            '3. Ask a local garden adviser about labeled organic or synthetic sprays.',
        ),
    ),
    'Strawberry___Leaf_scorch': (
        'Strawberry leaf scorch causes dark purple spots that dry out leaf margins.',
        (
            '1. Remove and discard heavily spotted leaves and old mulch after harvest.',
            '2. Use drip irrigation and wide spacing so foliage dries fast.',
            '3. Plant resistant strawberry varieties when renewing beds.',
        ),
    ),
}

for _t_key in (
    'Bacterial_spot', 'Early_blight', 'Late_blight', 'Leaf_Mold',
    'Septoria_leaf_spot', 'Spider_mites Two-spotted_spider_mite',
    'Tomato_Yellow_Leaf_Curl_Virus', 'Tomato_mosaic_virus', 'healthy',
):
    TREATMENT_SCRIPTS[f'Tomato___{_t_key}'] = TREATMENT_SCRIPTS[_t_key]

for _h_crop in (
    'Blueberry', 'Cherry_(including_sour)', 'Corn_(maize)', 'Grape',
    'Peach', 'Pepper,_bell', 'Potato', 'Raspberry', 'Soybean', 'Strawberry',
):
    TREATMENT_SCRIPTS[f'{_h_crop}___healthy'] = (
        f'No obvious {_h_crop.split("_")[0].lower()} leaf disease pattern was detected.',
        _HEALTHY_LEAF_STEPS,
    )

for _fruit in ('apple', 'banana', 'grape', 'guava', 'jujube', 'orange', 'pomegranate', 'strawberry'):
    _fname = _fruit.title()
    TREATMENT_SCRIPTS[f'fresh_{_fruit}'] = (
        f'This {_fruit} fruit appears fresh and free of obvious surface rot.',
        (
            f'1. Handle {_fruit} gently to avoid bruising, which invites storage rot.',
            '2. Keep harvested fruit cool, dry, and away from any moldy fruit.',
            '3. Inspect nearby leaves for leaf-level fungal spots.',
        ),
    )
    TREATMENT_SCRIPTS[f'rotten_{_fruit}'] = (
        f'This {_fruit} fruit shows signs of rot, decay, or surface damage.',
        (
            f'1. Remove rotting {_fruit} from the plant or cluster so rot does not spread.',
            '2. Keep rotting fruit out of storage crates and clean bins and pruners.',
            '3. Check nearby leaves and branches and scan a leaf photo for leaf-level diseases.',
            '4. Ask a local extension adviser about harvest timing and orchard sanitation.',
        ),
    )


def get_or_create_treatment_video(video_dir: Path, disease_key: str) -> Path | None:
    if disease_key not in TREATMENT_SCRIPTS:
        return None
    summary, steps = TREATMENT_SCRIPTS[disease_key]
    safe_name = re.sub(r'[^A-Za-z0-9_-]', '_', disease_key) + '.mp4'
    target = video_dir / safe_name
    if target.is_file() and target.stat().st_size > 0:
        return target
    guide = build_video_guide(disease_key, summary, list(steps))
    return render_treatment_video(guide, target)


def get_or_create_observation_video(
    video_dir: Path,
    observation_id: str,
    disease: str,
    summary: str | None = None,
    steps: list[str] | tuple[str, ...] | None = None,
) -> Path | None:
    if disease in TREATMENT_SCRIPTS and not steps:
        return get_or_create_treatment_video(video_dir, disease)
    safe_id = ''.join(ch for ch in (observation_id or '') if ch.isalnum() or ch in ('-', '_'))
    if not safe_id:
        return None
    step_list = [s.strip() for s in (steps or []) if s and s.strip()]
    if not step_list:
        step_list = list(_LEAF_SPOT_STEPS)
    target = video_dir / 'observations' / f'{safe_id}.mp4'
    if target.is_file() and target.stat().st_size > 0:
        return target
    guide = build_video_guide(
        disease,
        (summary or '').strip() or 'Follow these practical crop care steps and confirm locally.',
        step_list,
    )
    return render_treatment_video(guide, target)
