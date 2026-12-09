#!/bin/bash
# usage: run_card.sh FA-043
RUN=(codex); if command -v timeout >/dev/null 2>&1; then RUN=(timeout 1500 codex); elif command -v gtimeout >/dev/null 2>&1; then RUN=(gtimeout 1500 codex); fi
here=$(cd "$(dirname "$0")" && pwd)
sid=$(PYTHONPATH="$here" python3 -c 'import sys; from style_ids import canonical_id; print(canonical_id(sys.argv[1]))' "${1:?usage: run_card.sh FA-NNN}") || exit 2
base=${AESTHETIC_WORK:-$here/../../codex_work}
mkdir -p "$base"/{work,logs,prompts}
cd "$base" && python3 "$here/mkprompt.py" "$sid" || exit 2
python3 "$here/sanitize_check.py" prompts/$sid.txt || { echo "SANITIZE FAIL $sid"; exit 3; }
cp "$here/seek.js" "$here/motion.js" "$base/"; rm -rf work/$sid; mkdir -p work/$sid; cp seek.js work/$sid/seek.js; cp motion.js work/$sid/motion.js
s=$(date +%s)
"${RUN[@]}" exec -m gpt-6.2-astra -c model_reasoning_effort="xhigh" -s workspace-write --skip-git-repo-check -C work/$sid -o logs/$sid.last.txt - < prompts/$sid.txt > logs/$sid.log 2>&1
rc=$?
e=$(date +%s)
echo "$sid rc=$rc secs=$((e-s))" | tee -a logs/timing.txt
