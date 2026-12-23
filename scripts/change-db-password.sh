#!/bin/bash
# Change the database password on the server and in every place the site reads it.
# Usage: bash scripts/change-db-password.sh
# Makes a random password on the server, or uses NEW_DB_PASSWORD when that is set.
# Started by the "Change Database Password" workflow. Never prints either password.
# If any step fails, the old password and settings files are put back.
set -eE -o pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SITE_URL="${SITE_URL:-https://naqashthaheem.com}"
NEW="$NEW_DB_PASSWORD"
if [ -z "$NEW" ]; then
  NEW="$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"
  echo "🔑 Made a random password on the server"
fi

if ! [[ "$NEW" =~ ^[A-Za-z0-9_-]{20,64}$ ]]; then
  echo "❌ The new password must be 20 to 64 characters: letters, numbers, - and _ only. Nothing changed."
  exit 1
fi

source "$ROOT/scripts/db-psql.sh"
OLD="$PGPASSWORD"
export PGHOST=localhost PGCONNECT_TIMEOUT=10

can_login() { PGPASSWORD="$1" psql -w -qAt -c 'SELECT 1' > /dev/null 2>&1; }
# $1 logs in, $2 becomes the password. SQL goes through stdin, not the process list.
set_password() {
  local quoted=${2//\'/\'\'}
  PGPASSWORD="$1" psql -w -q -v ON_ERROR_STOP=1 > /dev/null 2>&1 <<SQL
SET standard_conforming_strings = on;
ALTER ROLE CURRENT_USER PASSWORD '$quoted';
SQL
}
site_works() { curl -fsS -m 20 "$SITE_URL/api/cv-templates?check=$RANDOM" 2>/dev/null | grep -q '"success":true'; }

if [ "$NEW" = "$OLD" ]; then echo "❌ That is already the password. Nothing changed."; exit 1; fi
if ! can_login "$OLD"; then echo "❌ The password in backend/.env does not work. Nothing changed."; exit 1; fi
if can_login "wrong-$RANDOM$RANDOM"; then
  echo "❌ The database accepts any password from this server, so a change could not be checked. Nothing changed."
  exit 1
fi
if ! site_works; then echo "❌ The site is not healthy right now. Nothing changed."; exit 1; fi

FILES=()
for dir in backend public_html/api; do
  for file in "$ROOT/$dir/.env" "$ROOT/$dir/bootstrap/cache/config.php"; do
    if [ -f "$file" ]; then FILES+=("$file"); fi
  done
done

umask 077
BACKUP="$(mktemp -d)"
CHANGED=0
for i in "${!FILES[@]}"; do cp "${FILES[$i]}" "$BACKUP/$i"; done

rollback() {
  trap - ERR INT TERM HUP
  set +e
  echo "❌ Something failed, putting the old password back..."
  for i in "${!FILES[@]}"; do cat "$BACKUP/$i" > "${FILES[$i]}"; done
  if [ "$CHANGED" = 1 ] && ! can_login "$OLD"; then set_password "$NEW" "$OLD"; fi
  if can_login "$OLD"; then
    rm -rf "$BACKUP"
    echo "↩️ Old password restored"
  else
    echo "🚨 Could not restore the old password. Set it in the hosting panel. Settings backup: $BACKUP"
  fi
  exit 1
}
trap rollback ERR INT TERM HUP

CHANGED=1
set_password "$OLD" "$NEW"
can_login "$NEW"
! can_login "$OLD" || false
echo "✅ Database password changed"

# cat keeps each file's owner and permissions
for i in "${!FILES[@]}"; do
  file="${FILES[$i]}"
  case "$file" in
    */.env)
      sed -E "s/^[[:space:]]*DB_PASSWORD[[:space:]]*=.*/DB_PASSWORD=$NEW/" "$BACKUP/$i" > "$BACKUP/new"
      grep -qxF "DB_PASSWORD=$NEW" "$BACKUP/new"
      ;;
    *)
      # Laravel's cached settings hold the password as a PHP string
      OLD="$OLD" NEW="$NEW" php -r '
        $code = file_get_contents($argv[1]);
        $count = 0;
        $code = str_replace("\x27password\x27 => " . var_export(getenv("OLD"), true), "\x27password\x27 => " . var_export(getenv("NEW"), true), $code, $count);
        if (!$count) { exit(1); }
        echo $code;
      ' -- "$BACKUP/$i" > "$BACKUP/new"
      ;;
  esac
  cat "$BACKUP/new" > "$file"
  echo "✅ Updated ${file#"$ROOT"/}"
done

WORKS=0
for _ in 1 2 3 4 5; do
  sleep "${CHECK_DELAY:-4}"
  if site_works; then WORKS=1; break; fi
done
[ "$WORKS" = 1 ]

trap - ERR INT TERM HUP
rm -rf "$BACKUP"
echo "✅ The site loads data with the new password. It is saved as DB_PASSWORD in backend/.env on the server."
