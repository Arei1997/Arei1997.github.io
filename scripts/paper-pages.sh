#!/usr/bin/env sh
# Renders a paper's PDF into the page images the Research reader shows.
# Needs pdftoppm (poppler). Usage: scripts/paper-pages.sh public/research/edge-intensity.pdf
set -e
pdf="${1:-public/research/edge-intensity.pdf}"
out="$(dirname "$pdf")/pages"
rm -rf "$out"
mkdir -p "$out"
pdftoppm -r 130 -jpeg -jpegopt quality=72,progressive=y "$pdf" "$out/p"
echo "Rendered $(ls "$out" | wc -l) pages into $out. Update pageCount in src/content.ts if it changed."
