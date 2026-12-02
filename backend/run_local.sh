#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
CALLER_HOST="${HOST:-}"
CALLER_PORT="${PORT:-}"
if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT/.env"
  set +a
fi
export HOST="${CALLER_HOST:-${HOST:-127.0.0.1}}"
export PORT="${CALLER_PORT:-${PORT:-8000}}"
export PYTHONPATH="$ROOT"
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-4}"
export AGRISENSE_CHECKPOINT_PATH="${AGRISENSE_CHECKPOINT_PATH:-$ROOT/model/checkpoints/tomato_gpu_v2_warmstart_epoch10_run2/best.pt}"
exec "$ROOT/model/.venv/bin/python" -m uvicorn backend.app.main:app --host "$HOST" --port "$PORT" --workers 1 --no-access-log
