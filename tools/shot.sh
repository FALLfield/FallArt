#!/bin/bash
# usage: bash tools/shot.sh demo/index.html out.png [t_seconds] [reduced]
# 竖屏 1080x1920 静态截图；带 t_seconds 时用 ?t=<秒> 跳到该时刻并暂停（只截图，不录屏）
# 浏览器选择：环境变量 SHOT_BROWSER 指向 Chrome/Chromium 可执行文件；否则依次找
#   google-chrome, google-chrome-stable, chromium, chromium-browser，
#   macOS 的 /Applications/Google Chrome.app、/Applications/Chromium.app；
#   都没有时用 Playwright（npx playwright / 全局 playwright）。
here=$(cd "$(dirname "$0")" && pwd)
url="file://$(python3 -c 'import os,sys;print(os.path.realpath(sys.argv[1]))' "$1")"
[ -n "$3" ] && url="$url?t=$3"
extra=(); [ "$4" = "reduced" ] && extra=(--force-prefers-reduced-motion)
bin=${SHOT_BROWSER:-}
# macOS 默认没有 timeout：有就用，没有就直接运行
TO=(); if command -v timeout >/dev/null 2>&1; then TO=(timeout 90); elif command -v gtimeout >/dev/null 2>&1; then TO=(gtimeout 90); fi
if [ -z "$bin" ]; then
  for c in google-chrome google-chrome-stable chromium chromium-browser; do command -v "$c" >/dev/null 2>&1 && { bin=$(command -v "$c"); break; }; done
fi
if [ -z "$bin" ]; then
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Chromium.app/Contents/MacOS/Chromium"; do [ -x "$c" ] && { bin=$c; break; }; done
fi
if [ -n "$bin" ]; then
  "${TO[@]}" "$bin" --headless=new --no-sandbox --disable-gpu --hide-scrollbars --window-size=540,960 --force-device-scale-factor=2 --virtual-time-budget=20000 "${extra[@]}" --screenshot="$2" "$url" >/dev/null 2>&1
else
  NODE_PATH="$here/../node_modules:$here/../../node_modules:$(npm root -g 2>/dev/null)" node "$here/playwright_shot.js" "$url" "$(python3 -c 'import os,sys;print(os.path.abspath(sys.argv[1]))' "$2")" 540 960 2 "${4:-}"
fi
