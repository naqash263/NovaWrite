#!/bin/bash
# Were files outside the public folder requested through /api/storage before December 30, 2026?
# The output is public (GitHub Actions), so it holds counts and file names only: no visitor addresses.
PATTERN='/storage/[^ "]*(%25(2e|2f|5c)|%2e%2e|\.\./)'
TOOL=' "[A-Z]+ [^"]*framework[^"]*\.gitignore' # my own harmless test

shopt -s nullglob
files=(~/access-logs/* ~/logs/*.gz /usr/local/apache/domlogs/"$USER"/*)
echo "Web server logs: ${#files[@]} files"
for f in "${files[@]}"; do
  [ -f "$f" ] && [ -r "$f" ] || continue
  read_log() { case "$f" in *.gz) zcat -- "$f" ;; *) cat -- "$f" ;; esac; }
  range=$(read_log | grep -oE '\[[0-9]{2}/[A-Za-z]{3}/[0-9]{4}' | tr -d '[' | sed -n '1p;$p' | paste -sd' ')
  hits=$(read_log | grep -iE "$PATTERN" | grep -vE "$TOOL")
  echo "- $(basename "$f" | sed -E 's/[^A-Za-z0-9._-]//g'): $range, requests: $(printf '%s' "$hits" | grep -c .)"
  # Status and requested path, without the query
  [ -z "$hits" ] || printf '%s\n' "$hits" | sed -nE 's/.*"[A-Z]+ ([^ ?"]+)[^"]*" ([0-9]{3}).*/\2 \1/p' | cut -c1-160 | sort | uniq -c | sort -rn | head -20
done

echo "Application logs (failed tries):"
for f in ~/naqashthaheem.com/backend/storage/logs/*.log ~/naqashthaheem.com/public_html/api/storage/logs/*.log; do
  echo "- $(basename "$f"): $(grep -c 'requested_path":"[^"]*\.\.' "$f")"
done
