#!/bin/sh
# Renders the store images with headless Chrome (run from WSL with Chrome on
# Windows). Needs `python3 -m http.server 8765` running in the project root.
set -eu
CHROME="${CHROME:-/mnt/c/Program Files/Google/Chrome/Application/chrome.exe}"
ROOT=$(cd "$(dirname "$0")/.." && pwd)
OUT=$(wslpath -w "$ROOT/store/imagens")
WINTEMP=$(cmd.exe /c "echo %TEMP%" 2>/dev/null | tr -d '\r')
BASE=http://localhost:8765

# render <file> <css width> <css height> <scale> <url>
render() {
  profile="polyglot-store-$1-$$"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion \
    --user-data-dir="$WINTEMP\\$profile" --window-size="$2,$3" --force-device-scale-factor="$4" \
    --virtual-time-budget=25000 --screenshot="$OUT\\$1.png" "$5" >/dev/null 2>&1
  rm -rf "$(wslpath "$WINTEMP")/$profile"
  echo "wrote store/imagens/$1.png"
}

# Output is always 1280x800 (800x500 at 1.6x, 1000x625 at 1.28x).
for locale in pt_BR en; do
  page="$BASE/dev/store.html?locale=$locale"
  render "$locale-1-dicionario" 800 500 1.6 "$page&scene=garden&select=w-ephemeral&theme=light"
  render "$locale-2-traducao" 800 500 1.6 "$page&scene=fr&select=s-fr&theme=sepia"
  render "$locale-3-wikipedia" 1000 625 1.28 "$page&scene=leaves&select=w-photosynthesis&theme=dark&tab=wikipedia"
done

# Chrome enforces a minimum window width, so the small tile is drawn at half scale.
render promo-440x280 880 560 0.5 "$BASE/store/fontes/promo.html"
