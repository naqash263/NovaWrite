#!/usr/bin/env bash
# Sends one researched case to the live site: scripts/publish-case.sh case.json [--dry-run]
# Prints what the server says. Exit code 0 only when the case passed (and was published).
set -euo pipefail
file=${1:?usage: publish-case.sh case.json [--dry-run]}
dry=false; [ "${2:-}" = "--dry-run" ] && dry=true
repo=repos/naqash263/novawrite
jq -e 'type == "object"' "$file" >/dev/null
id="$(date -u +%Y%m%d%H%M%S)-$RANDOM"
jq -n --arg payload "$(gzip -9c "$file" | base64 -w0)" --arg id "$id" --argjson dry "$dry" \
  '{ref: "main", inputs: {payload: $payload, request_id: $id, dry_run: ($dry | tostring)}}' |
  gh api -X POST "$repo/actions/workflows/publish-case.yml/dispatches" --input -
for _ in $(seq 60); do
  sleep 5
  run=$(gh api "$repo/actions/workflows/publish-case.yml/runs?event=workflow_dispatch&per_page=10" \
    --jq ".workflow_runs[] | select(.display_title | endswith(\"$id\")) | \"\(.id) \(.status) \(.conclusion)\"")
  [[ $run == *" completed "* ]] && break
done
[[ $run == *" completed "* ]] || { echo "No result after 5 minutes. Look at the workflow run before you try again: it may still publish."; exit 2; }
job=$(gh api "$repo/actions/runs/${run%% *}/jobs" --jq '.jobs[0].id')
said=$(gh api "$repo/actions/jobs/$job/logs" | grep -oE '(REJECTED|CHECKED|PUBLISHED): .*' | sort -u || true)
printf '%s\n' "$said"
# A refused trial check is a successful run, so there the words decide
[[ $run == *" success" ]] && { [ "$dry" = false ] || [[ $said == *"CHECKED: "* ]]; }
