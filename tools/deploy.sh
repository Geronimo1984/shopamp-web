#!/bin/sh
# Выкладывает сборку в ветку gh-pages: npm run deploy
set -e
cd "$(dirname "$0")/.."
npm test
npm run build
url=$(git remote get-url origin); name=$(git config user.name); email=$(git config user.email)
tmp=$(mktemp -d)
cp -R dist/. "$tmp"
touch "$tmp/.nojekyll"
cd "$tmp"
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -q -m "Сборка сайта"
git push -q --force "$url" gh-pages
echo "Выложено"
