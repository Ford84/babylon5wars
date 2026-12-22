#!/usr/bin/env bash
# Keep the browser tool install separate from the npm ci application tree.
set -euo pipefail
version="${1:?Pass the pinned Playwright version}"
: "${RUNNER_TEMP:?GitHub Actions runner temp directory is required}"
git config --global --add safe.directory "$(pwd -P)"
git rev-parse --is-inside-work-tree >/dev/null
tool_dir="$(mktemp -d "$RUNNER_TEMP/b5w-playwright.XXXXXX")"
# Fail early if the application install is already broken.
node --input-type=module -e 'await import("rollup"); console.log("Locked Rollup loads before browser setup")'
npm install --prefix "$tool_dir" --no-save --package-lock=false --no-audit --no-fund "playwright@$version"
# Existing test scripts use normal ESM package resolution from the repository.
# Do not overwrite an existing application dependency or mutate the lockfile.
for package in playwright playwright-core; do
  test ! -e "node_modules/$package" && test ! -L "node_modules/$package"
  test -d "$tool_dir/node_modules/$package"
  ln -s "$tool_dir/node_modules/$package" "node_modules/$package"
done
if [[ "${B5W_PREBUILT_PLAYWRIGHT_VERSION:-}" != "" ]]; then
  test "$version" = "$B5W_PREBUILT_PLAYWRIGHT_VERSION"
  node --input-type=module -e 'import {chromium} from "playwright"; const browser=await chromium.launch({headless:true}); try { const page=await browser.newPage(); const ok=await page.evaluate(()=>Boolean(document.createElement("canvas").getContext("webgl"))); if(!ok) throw Error("WebGL unavailable"); } finally { await browser.close(); }'
else
  "$tool_dir/node_modules/.bin/playwright" install --with-deps chromium
fi
node --input-type=module -e 'await import("rollup"); await import("playwright"); console.log("Locked Rollup and isolated Playwright load after browser setup")'
git diff --exit-code HEAD -- package.json package-lock.json
