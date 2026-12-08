#!/bin/bash
# usage: run_card.sh STY-043
TO=(); if command -v timeout >/dev/null 2>&1; then TO=(timeout); elif command -v gtimeout >/dev/null 2>&1; then TO=(gtimeout); fi
sid=$1; here=$(cd "$(dirname "$0")" && pwd); base=${AESTHETIC_WORK:-$here/../../codex_work}; mkdir -p "$base"/{work,logs,prompts}; [ -f "$base/mkprompt.py" ] || cp "$here"/mkprompt.py "$base/"; base=$(cd "$base" && pwd)
cd $base && python3 mkprompt.py $sid || exit 2
python3 "$here/sanitize_check.py" prompts/$sid.txt || { echo "SANITIZE FAIL $sid"; exit 3; }
cp "$here/seek.js" "$here/motion.js" "$base/"; rm -rf work/$sid; mkdir -p work/$sid; cp seek.js work/$sid/seek.js; cp motion.js work/$sid/motion.js
s=$(date +%s)
"${TO[@]}" 1500 codex exec -m gpt-6.2-astra -c model_reasoning_effort="xhigh" -s workspace-write --skip-git-repo-check -C work/$sid -o logs/$sid.last.txt - < prompts/$sid.txt > logs/$sid.log 2>&1
rc=$?
e=$(date +%s)
echo "$sid rc=$rc secs=$((e-s))" | tee -a logs/timing.txt
