#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
cd frontend && npm run build
cd ../backend
uvicorn main:app --host 0.0.0.0 --port 8000
