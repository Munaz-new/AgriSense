# AgriSense: Plant Disease Detection and Health Monitoring

**AgriSense** is a full-stack agricultural plant disease diagnosis and health monitoring platform powered by a Hybrid CNN-Transformer deep learning architecture, OpenCLIP semantic plant suitability verification, and dual-stage leaf/lesion pixel severity measurement.

---

## 1. System Capabilities & Architecture

AgriSense provides end-to-end plant health management:
1. **11-Class Tomato Disease Classification**:
   - Hybrid CNN-Transformer architecture combining local convolution feature extraction with global self-attention.
   - Evaluated on a leakage-controlled, held-out test dataset across 11 classes:
     - `healthy`
     - `Bacterial_spot`
     - `Early_blight`
     - `Late_blight`
     - `Leaf_Mold`
     - `Septoria_leaf_spot`
     - `Spider_mites Two-spotted_spider_mite`
     - `Target_Spot`
     - `Tomato_Yellow_Leaf_Curl_Virus`
     - `Tomato_mosaic_virus`
     - `powdery_mildew`
2. **Plant-Content Suitability Screening**:
   - Zero-shot semantic screening using OpenCLIP ViT-B/32.
   - Validates that uploaded imagery contains plant/leaf content before invoking the disease classifier, rejecting non-plant images and abstaining on ambiguous photos.
3. **AI Disease Severity Measurement (Experimental)**:
   - `TomatoSeveritySegmenter` dual-stage pixel segmentation calculating:
     $$\text{Severity (\%)} = \frac{\text{Diseased Lesion Pixels}}{\text{Total Leaf Pixels}} \times 100$$
   - Enforces lesion mask containment within the segmented leaf mask.
   - Returns uncalibrated percentage of leaf area affected or rejects measurement if segmentation confidence or leaf coverage is insufficient.
4. **Disease Progression Tracking (Experimental)**:
   - Compares successive, chronological observations of the same plant and matching leaf tracking reference (`tracking_ref`).
   - Calculates signed percentage-point delta ($\Delta$) and absolute magnitude:
     $$\Delta = \text{round}(\text{latest} - \text{previous}, 2)$$
     $$\text{abs\_change} = \text{round}(|\Delta|, 2)$$
   - Categorizes trends into **improving** ($\Delta < -1.0\%$), **worsening** ($\Delta > +1.0\%$), or **stable** ($|\Delta| \le 1.0\%$).
   - Returns a full progression timeline for visualization in a timeline chart.
   - Enforces scientific safeguards: rejects duplicate images, disordered timestamps, synthetic mock records, and cross-disease comparisons.
5. **Local Observation Journaling**:
   - Offline-capable SQLite database (Schema v3) with transactional migrations.
   - Records optional environmental parameters (temperature, humidity, soil condition, soil type) and user notes.
   - Idempotent request retry support via client-generated `request_id`.

---

## 2. Checkpoints & Provenance

AgriSense includes two verified model checkpoints:

| Checkpoint Role | Path | SHA-256 Checksum |
| :--- | :--- | :--- |
| **Phase 5 Fine-Tuned (Active Default)** | `model/checkpoints/tomato_gpu_v2_warmstart_epoch10_run2/best.pt` | `567afcee0559e7360beddda6040580593ef3be8986aa541f60e7a6fee1bec61a` |
| **Phase 2 Baseline (Historical Preserved)** | `model/checkpoints/tomato_gpu_epoch5_retry2/best.pt` | `3317932c75f8b655ae7de0d9f1d2af4d1e20d9bdba3bf67d87a35f0121b98e9f` |

Verification command:
```bash
sha256sum model/checkpoints/tomato_gpu_epoch5_retry2/best.pt model/checkpoints/tomato_gpu_v2_warmstart_epoch10_run2/best.pt
```

---

## 3. Technology Stack

- **Backend**: Python 3.10+, FastAPI, Pydantic v2, Uvicorn, PyTorch, Torchvision, OpenCLIP, SQLite3.
- **Frontend**: React Native, Expo (Web + Standalone Android), TypeScript.
- **Image Processing**: Pillow (PIL), NumPy, OpenCV.
- **Testing**: Pytest, Node Test Runner (`node:test`).

---

## 4. Installation & Setup

### Prerequisites
- Python 3.10+ (Python 3.11 / 3.12 / 3.14 tested)
- Node.js 18+ and npm
- Linux, macOS, or Windows (WSL recommended)

### Step 1: Clone Repository
```bash
git clone <repository_url> AgriSense
cd AgriSense
```

### Step 2: Backend & Model Virtual Environment
```bash
cd model
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cd ..
```

### Step 3: Frontend Dependencies
```bash
cd frontend
npm install
cd ..
```

### Step 4: Environment Configuration
Copy the sample environment file:
```bash
cp .env.example .env
```
Default parameters in `.env` are preconfigured for local development.

---

## 5. Local Startup Instructions

### Starting the Backend
Run the backend startup script from the project root:
```bash
./backend/run_local.sh
```
The FastAPI backend starts at `http://127.0.0.1:8000`.

To verify health and model capabilities:
```bash
curl -s http://127.0.0.1:8000/health | python3 -m json.tool
```
Expected capability response:
```json
{
  "status": "ok",
  "prediction_mode": "real tomato model",
  "is_mock": false,
  "capabilities": {
    "record_only": true,
    "technical_image_validation": true,
    "plant_content_screening": true,
    "tomato_analysis": true,
    "severity_measurement": true,
    "health_progression": true
  }
}
```

### Starting the Frontend Web App
In a separate terminal, serve the pre-built web distribution or start the Expo dev server:

**Option A (Static production web bundle):**
```bash
python3 -m http.server 8081 --directory frontend/dist
```
Open `http://localhost:8081` in your browser.

**Option B (Expo development server):**
```bash
cd frontend
npx expo start --web
```

---

## 6. Running Automated Tests

AgriSense includes a comprehensive test suite of **456 automated tests**:

### 1. Model Test Suite (124 tests)
Validates dataset integrity, pipeline transforms, architecture forward pass, inference, and severity segmentation:
```bash
PYTHONPATH=. model/.venv/bin/python -m pytest model/tests
```

### 2. Backend Test Suite (189 tests)
Validates API endpoints, file uploads, request validation, database transactions, suitability screening, severity API, and progression tracking:
```bash
cd backend
PYTHONPATH=. ../model/.venv/bin/python -m pytest tests
cd ..
```

### 3. Frontend Test Suite (143 tests)
Validates rendering, offline state, retry identity, upload contracts, progression math, and treatment guidance:
```bash
cd frontend
node --experimental-strip-types --experimental-test-isolation=none --test tests/*.test.mjs
cd ..
```

---

## 7. API Reference & Workflow

### Core Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Application status, prediction mode, and subsystem capabilities |
| `GET` | `/ready` | Database and model readiness probe |
| `GET` | `/plants` | List all tracked plants |
| `POST` | `/plants` | Create a new plant (`name`, `crop_name`) |
| `GET` | `/plants/{plant_id}/observations` | Chronological list of observations for a plant |
| `POST` | `/plants/{plant_id}/observations` | Multipart upload with image and optional context; executes suitability screening, disease classification, severity segmentation, and persists the record |
| `GET` | `/plants/{plant_id}/progression` | Computes severity progression for a specific `tracking_ref` |
| `POST` | `/predict` | Prediction-only preview endpoint (no persistence) |
| `POST` | `/validate-image` | Technical image integrity check (no inference) |
| `POST` | `/check-plant-suitability`| Plant content screening check (no disease analysis) |

### Complete Workflow Example (CLI)

```bash
# 1. Check Health
curl -s http://127.0.0.1:8000/health

# 2. Create Plant
curl -s -X POST http://127.0.0.1:8000/plants \
  -H "Content-Type: application/json" \
  -d '{"name": "Greenhouse Tomato #4", "crop_name": "tomato"}'

# 3. Save Observation 1
curl -s -X POST http://127.0.0.1:8000/plants/<PLANT_ID>/observations \
  -F "image=@sample_leaf_1.jpg;type=image/jpeg" \
  -F "request_id=obs-sample-001" \
  -F "tracking_ref=leaf-top-01" \
  -F "observed_at=2026-11-01T10:00:00+05:30" \
  -F "temperature=24.5" \
  -F "humidity=60" \
  -F "notes=Initial baseline"

# 4. Save Observation 2 (Follow-up)
curl -s -X POST http://127.0.0.1:8000/plants/<PLANT_ID>/observations \
  -F "image=@sample_leaf_2.jpg;type=image/jpeg" \
  -F "request_id=obs-sample-002" \
  -F "tracking_ref=leaf-top-01" \
  -F "observed_at=2026-11-08T10:00:00+05:30" \
  -F "notes=Follow-up after 7 days"

# 5. Query Disease Progression
curl -s "http://127.0.0.1:8000/plants/<PLANT_ID>/progression?tracking_ref=leaf-top-01"
```

---

## 8. Security & Boundaries

AgriSense incorporates defense-in-depth architectural boundaries:
- **Strict File Upload Restrictions**: Maximum upload size of 10 MB, dimension bounds ($224 \le \text{side} \le 8192$, max 24 megapixels), format validation using magic bytes (JPEG/PNG/WebP only), multi-frame/animation rejection, and decompression bomb protection.
- **Path Traversal Protection**: Uploaded files are stored using generated UUID-4 filenames with format-derived extensions; user-supplied filenames are never used on disk.
- **Database Safety**: Parameterized queries across all database operations; transactional schema migrations with foreign key enforcement.
- **Local Request Boundary**: Origin validation for browser write operations; body size limits enforced before multipart parsing.
- **Production Access Boundary**: When `AGRISENSE_ENV=production` is enabled, `DemoAccessBoundary` validates Cloudflare Access RS256 JWT assertions and checks emails against `AGRISENSE_DEMO_EMAILS`.

---

## 9. Deployment Instructions

### Containerized Deployment (Docker)
A production-ready `Dockerfile` is provided in the repository root:
```bash
# Build Docker image
docker build -t agrisense:latest .

# Run container
docker run -d \
  -p 8000:8000 \
  -v agrisense_data:/data \
  --env-file .env \
  agrisense:latest
```

### Static Frontend Hosting
The frontend web bundle can be hosted on Cloudflare Pages, Netlify, or any static hosting service:
```bash
cd frontend
npx expo export --platform web
# Output directory: frontend/dist
```

---

## 10. Important Limitations & Disclaimers

> [!WARNING]
> **Diagnostic Accuracy & Scope:**
> 1. **Uncalibrated Confidence**: Classification prediction scores represent softmax outputs and are not calibrated statistical probabilities of correctness.
> 2. **Experimental Severity**: Severity values represent 2D pixel area ratios of segmented lesions relative to segmented leaf surfaces on photographed leaves. They do not represent 3D canopy coverage or systemic whole-plant physiological disease burden.
> 3. **Non-Clinical & Non-Diagnostic**: AgriSense is an agricultural research and decision-support tool. It does not provide certified agronomic diagnoses. Always consult local agricultural extension specialists for pest and disease management decisions.
