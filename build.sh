#!/bin/sh
# Packs the app for the web: copies public/ to dist/, then bundles and minifies the JavaScript and CSS with esbuild
# (shared code goes into hashed chunk files that browsers may keep for a year; see public/_headers).
set -e
meta="$(mktemp)"
trap 'rm -f "$meta"' EXIT HUP INT TERM
rm -rf dist
cp -r public dist
rm -rf dist/core
# The legacy Android package is linked to the original domain, not this new website.
rm -f dist/LaserSVGMaker.apk dist/.well-known/assetlinks.json dist/b75f3e50c974c103722563efaba72190.txt
npx --yes esbuild@0.28.2 public/app.js public/build-worker.js public/ui.js public/dashboard.js --bundle --minify --splitting --format=esm \
  --outdir=dist --outbase=public --external:node:* --legal-comments=none --log-level=warning --allow-overwrite --metafile="$meta"
node scripts/module-preloads.mjs "$meta" dist/index.html
npx --yes esbuild@0.28.2 public/style.css --minify --outfile=dist/style.css --log-level=warning --allow-overwrite
