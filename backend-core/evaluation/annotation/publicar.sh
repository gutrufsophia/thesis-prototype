#!/bin/sh
# Copies the annotation tool to the site, where it is served at /anotacao/.
# Run from the repository root after changing the tool, rebuilding tasks.js or the guide.
set -eu
src=backend-core/evaluation/annotation
dst=public/anotacao
mkdir -p "$dst"
cp "$src/annotate.html" "$dst/index.html"
cp "$src/annotate.css" "$src/annotate.js" "$src/tasks.js" "$dst/"
[ -f "$src/guia.pdf" ] && cp "$src/guia.pdf" "$dst/guia.pdf"
echo "publicar.sh: copied the annotation tool to $dst"
