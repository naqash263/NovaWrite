#!/bin/bash
# Change the key that signs logins (JWT_SECRET). Everyone has to log in again.
# Makes the key on the server and never prints it. Started by the "Change Login Key" workflow.
# If any step fails, the old key is put back.
# Not touched: APP_KEY. It encrypts saved API keys and the mail password, which would become unreadable.
set -eE -o pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SITE_URL="${SITE_URL:-https://naqashthaheem.com}"
SETTINGS="$ROOT/public_html/api/bootstrap/cache/config.php"
HELPER="$ROOT/scripts/login-key.php"
ENVS=("$ROOT/backend/.env" "$ROOT/public_html/api/.env")

for file in "$SETTINGS" "${ENVS[@]}"; do
  if [ ! -f "$file" ]; then echo "❌ ${file#"$ROOT"/} is missing. Nothing changed."; exit 1; fi
done
OLD="$(php "$HELPER" read "$SETTINGS")" || { echo "❌ Could not read the saved settings. Nothing changed."; exit 1; }
NEW="$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')"
[ "${#NEW}" = 64 ]

# A normal account, never an administrator, is enough to see which key the site accepts
ACCOUNT="${CHECK_USER_ID:-$(bash "$ROOT/scripts/db-psql.sh" -qAtc "SELECT id FROM users WHERE role IS DISTINCT FROM 'admin' ORDER BY id LIMIT 1")}"
if ! [[ "$ACCOUNT" =~ ^[0-9]+$ ]]; then echo "❌ No normal account to check with. Nothing changed."; exit 1; fi

# HTTP status of a login signed with the key in $1. The token goes through stdin, not the process list.
status_with() {
  local token
  token="$(KEY="$1" php "$HELPER" token "$ACCOUNT")"
  printf 'header = "Authorization: Bearer %s"\n' "$token" |
    curl -sS -m 20 -o /dev/null -w '%{http_code}' -H 'Accept: application/json' -K - "$SITE_URL/api/auth/me?check=$RANDOM" 2>/dev/null || true
}
site_works() { curl -fsS -m 20 "$SITE_URL/api/cv-templates?check=$RANDOM" 2>/dev/null | grep -q '"success":true'; }

if ! site_works; then echo "❌ The site is not healthy right now. Nothing changed."; exit 1; fi
if [ "$(status_with "$OLD")" != 200 ] || [ "$(status_with "$NEW")" != 401 ]; then
  echo "❌ The check of the current key does not work as expected. Nothing changed."
  exit 1
fi

umask 077
BACKUP="$(mktemp -d)"
for i in "${!ENVS[@]}"; do cp "${ENVS[$i]}" "$BACKUP/$i"; done

rollback() {
  trap - ERR INT TERM HUP
  set +e
  echo "❌ Something failed, putting the old key back..."
  local ok=1
  for i in "${!ENVS[@]}"; do cat "$BACKUP/$i" > "${ENVS[$i]}" || ok=0; done
  NEW_KEY="$OLD" php "$HELPER" save "$SETTINGS" || ok=0
  if [ "$ok" = 1 ]; then rm -rf "$BACKUP"; echo "↩️ Old key restored"; else echo "🚨 Could not restore everything. Settings backup: $BACKUP"; fi
  exit 1
}
trap rollback ERR INT TERM HUP

# cat keeps each file's owner and permissions
for i in "${!ENVS[@]}"; do
  sed -E '/^[[:space:]]*JWT_SECRET[[:space:]]*=/d' "$BACKUP/$i" > "$BACKUP/new"
  # A file without a last line break would glue the key to the line before it
  [ -z "$(tail -c1 "$BACKUP/new")" ] || echo >> "$BACKUP/new"
  echo "JWT_SECRET=$NEW" >> "$BACKUP/new"
  cat "$BACKUP/new" > "${ENVS[$i]}"
  echo "✅ Updated ${ENVS[$i]#"$ROOT"/}"
done
NEW_KEY="$NEW" php "$HELPER" save "$SETTINGS"
echo "✅ Updated ${SETTINGS#"$ROOT"/}"

WORKS=0
for _ in 1 2 3 4 5; do
  sleep "${CHECK_DELAY:-4}"
  if site_works && [ "$(status_with "$NEW")" = 200 ] && [ "$(status_with "$OLD")" = 401 ]; then WORKS=1; break; fi
done
[ "$WORKS" = 1 ]

trap - ERR INT TERM HUP
rm -rf "$BACKUP"
echo "✅ The site accepts logins with the new key and refuses the old one. Everyone has to log in again."
