#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PLUG="$ROOT/plugin/rcvda-national-density"
DATA_REF="${RCVDA_DATA_REF:-main}"
SIB="$ROOT/../england-vcse-density/data"
CDN="https://cdn.jsdelivr.net/gh/rcvda/england-vcse-density@${DATA_REF}/data"
refresh() {
  local f="$1" pat="$2" dst="$PLUG/assets/data/$1"
  if [ "${RCVDA_SKIP_FETCH:-}" = "1" ]; then echo "skip $f (RCVDA_SKIP_FETCH)"; return; fi
  if [ -f "$SIB/$f" ] && grep -q "$pat" "$SIB/$f"; then cp "$SIB/$f" "$dst"; echo "$f from sibling"; return; fi
  if command -v curl >/dev/null 2>&1 && curl -fsSL "$CDN/$f" -o "$dst.tmp" && grep -q "$pat" "$dst.tmp"; then mv "$dst.tmp" "$dst"; echo "$f from CDN"; return; fi
  rm -f "$dst.tmp" 2>/dev/null || true; echo "WARNING: could not refresh $f - keeping bundled copy."
}
refresh "national-vcse-density.json" "\"lads\""
refresh "geo/england-lad-2026-buc.geojson" "FeatureCollection"
mkdir -p "$ROOT/dist"
( cd "$ROOT/plugin" && rm -f "$ROOT/dist/rcvda-national-density.zip" && zip -rq "$ROOT/dist/rcvda-national-density.zip" rcvda-national-density )
echo "Build complete: dist/rcvda-national-density.zip"
