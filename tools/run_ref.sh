#!/bin/bash
# 看图复刻：把 refs/<编号>/r*.jpg|png 作为参考图用 -i 附给 codex exec
# usage: bash tools/run_ref.sh FA-042
# 目录约定（相对交接包根目录）：
#   codex_work/   Codex 隔离工作目录（work/<编号>/、prompts/、logs/）   可用 AESTHETIC_WORK 覆盖
#   refs/<编号>/  参考图（不进 replicas 仓库）                          可用 AESTHETIC_REFS 覆盖
set -u
RUN=(codex); if command -v timeout >/dev/null 2>&1; then RUN=(timeout 1500 codex); elif command -v gtimeout >/dev/null 2>&1; then RUN=(gtimeout 1500 codex); fi
sid=${1:?usage: run_ref.sh FA-NNN}
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../.." && pwd)
sid=$(PYTHONPATH="$here" python3 -c 'import sys; from style_ids import canonical_id; print(canonical_id(sys.argv[1]))' "$sid") || exit 2
base=${AESTHETIC_WORK:-$root/codex_work}; refs=${AESTHETIC_REFS:-$root/refs}
mkdir -p "$base"/{work,logs,prompts} "$base/work/$sid"
prompt="$base/prompts/${sid}_ref.txt"
[ -f "$prompt" ] || { echo "NO PROMPT: $prompt"; exit 2; }
python3 "$here/sanitize_check.py" "$prompt" || { echo "SANITIZE FAIL $sid"; exit 3; }
imgs=()
for folder in "$refs/$sid" "$refs/STY-${sid#FA-}"; do
  shopt -s nocaseglob
  for f in "$folder"/r*.{jpg,jpeg,png,webp}; do
    [ -f "$f" ] && imgs+=(-i "$f")
  done
  [ ${#imgs[@]} -gt 0 ] && break
done
[ ${#imgs[@]} -eq 0 ] && { echo "NO REFS for $sid"; exit 4; }
cp "$here/seek.js" "$here/motion.js" "$base/work/$sid/"
echo "attach: ${#imgs[@]} args (-i x image)"; s=$(date +%s)
( cd "$base" && "${RUN[@]}" exec -m gpt-6.3-astra -c model_reasoning_effort="xhigh" -s workspace-write --skip-git-repo-check -C "work/$sid" "${imgs[@]}" -o "logs/$sid.ref.last.txt" - < "$prompt" > "logs/$sid.ref.log" 2>&1 )
rc=$?; e=$(date +%s)
echo "$sid(ref) rc=$rc secs=$((e-s))" | tee -a "$base/logs/timing.txt"
