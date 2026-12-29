#!/usr/bin/env bash
# Empaqueta MoroGames para cPanel (sin backups ni tooling de desarrollo).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist"
STAGING="$DIST/morogames-web"
ZIP="$DIST/morogames-web.zip"

rm -rf "$STAGING" "$ZIP"
mkdir -p "$STAGING"

# Patrones sin '/' matchean el basename en cualquier carpeta — ser específicos.
rsync -a \
  --exclude '.git/' \
  --exclude '.github/' \
  --exclude '.DS_Store' \
  --exclude 'dist/' \
  --exclude 'scripts/' \
  --exclude 'docs/' \
  --exclude '.nojekyll' \
  --exclude '*backup*.json' \
  --exclude 'fullDB.json' \
  --exclude 'db.json' \
  --exclude 'records (1).json' \
  --exclude 'populate_mass.js' \
  --exclude 'generate_batch5.py' \
  --exclude 'data/' \
  --exclude 'DDS_Digital_Vault.pptx' \
  --exclude 'exportpreguntas.csv' \
  --exclude 'preguntas.csv' \
  --exclude 'database2.json' \
  --exclude 'fulldatabase.json' \
  --exclude 'records2.json' \
  "$ROOT/" "$STAGING/"

# Legado solo en la raíz del hub (los juegos conservan el suyo)
rm -f "$STAGING/fs-helper.js"

cp "$ROOT/.htaccess" "$STAGING/.htaccess"

(
  cd "$DIST"
  rm -f morogames-web.zip
  zip -r -q morogames-web.zip morogames-web
)

echo "OK: $ZIP"
du -sh "$ZIP" "$STAGING"
test -f "$STAGING/casi-casi/fs-helper.js"
test -f "$STAGING/ftl/fs-helper.js"
test -f "$STAGING/tq/fs-helper.js"
test -f "$STAGING/shared/mode.js"
test ! -f "$STAGING/tq/fullDB.json"
test ! -d "$STAGING/docs"
echo "package checks passed"
