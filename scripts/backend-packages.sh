#!/bin/bash
# Keep the backend's Composer packages working during a deploy.
#   repair  reinstall backend/vendor from scratch when Laravel cannot start from it
#   swap    give the live API the new packages, keeping the previous ones
#   verify  check the live API, and put the previous packages back if it fails
set -e -o pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$ROOT/backend"
API="$ROOT/public_html/api"
WORK="${PACKAGES_WORK_DIR:-$HOME/.naqash-deploy}" # outside the web root
SITE_URL="${SITE_URL:-https://naqashthaheem.com}"

laravel_starts() { php "$ROOT/scripts/check-artisan.php"; }

site_works() {
  curl -fsS -m 20 "$SITE_URL/api/health?check=$RANDOM" 2>/dev/null | grep -q '"healthy"' &&
    curl -fsS -m 20 "$SITE_URL/api/cv-templates?check=$RANDOM" 2>/dev/null | grep -q '"success":true'
}

case "$1" in
  repair)
    if laravel_starts; then exit 0; fi
    echo "🔧 Reinstalling the backend packages from scratch..."
    mkdir -p "$WORK"
    rm -rf "$WORK/vendor-broken"
    if [ -d "$BACKEND/vendor" ]; then mv "$BACKEND/vendor" "$WORK/vendor-broken"; fi
    if (cd "$BACKEND" && php composer.phar install --no-dev --optimize-autoloader --no-interaction --no-ansi --no-progress 2>&1 | tail -n 15) && laravel_starts; then
      rm -rf "$WORK/vendor-broken"
      echo "✅ Packages reinstalled"
    else
      rm -rf "$BACKEND/vendor"
      if [ -d "$WORK/vendor-broken" ]; then mv "$WORK/vendor-broken" "$BACKEND/vendor"; fi
      echo "❌ Reinstalling did not help. The live site keeps its current packages."
      exit 1
    fi
    ;;

  swap)
    mkdir -p "$WORK"
    rm -rf "$WORK/vendor-new" "$WORK/vendor-previous" "$WORK/cache-previous"
    cp -r "$BACKEND/vendor" "$WORK/vendor-new"
    if [ -d "$API/bootstrap/cache" ]; then cp -r "$API/bootstrap/cache" "$WORK/cache-previous"; fi
    if [ -d "$API/vendor" ]; then mv "$API/vendor" "$WORK/vendor-previous"; fi
    mv "$WORK/vendor-new" "$API/vendor"
    # Laravel's list of installed packages has to match the packages
    cp "$BACKEND"/bootstrap/cache/{packages,services}.php "$API/bootstrap/cache/" 2>/dev/null || true
    echo "✅ Live packages replaced"
    ;;

  verify)
    for _ in 1 2 3 4 5 6; do
      sleep "${CHECK_DELAY:-5}"
      if site_works; then
        rm -rf "$WORK/vendor-previous" "$WORK/cache-previous"
        echo "✅ The live API works"
        exit 0
      fi
    done
    if [ ! -d "$WORK/vendor-previous" ]; then
      echo "❌ The live API is not working"
      exit 1
    fi
    echo "❌ The live API failed with the new packages, putting the previous ones back..."
    mv "$API/vendor" "$WORK/vendor-failed"
    mv "$WORK/vendor-previous" "$API/vendor"
    if [ -d "$WORK/cache-previous" ]; then
      rm -f "$API"/bootstrap/cache/{packages,services}.php
      cp "$WORK"/cache-previous/{packages,services}.php "$API/bootstrap/cache/" 2>/dev/null || true
      # The saved settings too: the deploy may have changed their AI part
      if [ -f "$WORK/cache-previous/config.php" ]; then cp "$WORK/cache-previous/config.php" "$API/bootstrap/cache/config.php"; fi
    fi
    rm -rf "$WORK/vendor-failed" "$WORK/cache-previous"
    sleep "${CHECK_DELAY:-5}"
    if site_works; then echo "↩️ The live API works again with the previous packages"; else echo "🚨 The live API is still not working"; fi
    exit 1
    ;;

  *)
    echo "Usage: $0 repair|swap|verify" >&2
    exit 2
    ;;
esac
