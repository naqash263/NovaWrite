#!/usr/bin/env bash
# Opens every outside link of a draft from the live server: scripts/check-links.sh article.html
# Prints the links that do not answer with a page. Exit code 1 when one is dead (404 or 410).
set -euo pipefail
file=${1:?usage: check-links.sh article.html}
repo=repos/naqash263/novawrite
links=$(grep -oE 'href="https://[^"]+"' "$file" | sed 's/^href="//; s/"$//; s/&amp;/\&/g' | grep -v '^https://naqashthaheem\.com' | sort -u)
[ -n "$links" ] || { echo "No outside links in $file"; exit 1; }
id="$(date -u +%Y%m%d%H%M%S)-$RANDOM"
jq -n --arg payload "$(gzip -9 <<<"$links" | base64 -w0)" --arg id "$id" '{ref: "main", inputs: {payload: $payload, request_id: $id}}' |
  gh api -X POST "$repo/actions/workflows/check-links.yml/dispatches" --input -
for _ in $(seq 40); do
  sleep 5
  run=$(gh api "$repo/actions/workflows/check-links.yml/runs?event=workflow_dispatch&per_page=10" \
    --jq ".workflow_runs[] | select(.display_title | endswith(\"$id\")) | \"\(.id) \(.status) \(.conclusion)\"")
  [[ $run == *" completed "* ]] && break
done
[[ $run == *" completed "* ]] || { echo "No result after 3 minutes: look at the workflow run."; exit 2; }
job=$(gh api "$repo/actions/runs/${run%% *}/jobs" --jq '.jobs[0].id')
said=$(gh api "$repo/actions/jobs/$job/logs" | grep -oE '(REJECTED|LINK [a-z0-9 ]+): .*' | sort -u || true)
printf '%s\n' "$said"
# Dead links are a successful run, so the words decide as well
[[ $run == *" success" && $said == *"LINK check: "* ]] && ! grep -qE '^(REJECTED|LINK (404|410)): ' <<< "$said"
