#!/bin/bash
# Run psql on the production server with the credentials in backend/.env.
# Never put database credentials in this repository.
# Uses no PHP: the server's command-line PHP cannot always load Laravel.
# Usage: bash scripts/db-psql.sh -c "SELECT 1;"   (or pipe SQL on stdin)
set -e

ENV_FILE="$(cd "$(dirname "${BASH_SOURCE[0]}")/../backend" && pwd)/.env"

# Read one value the way Laravel does: 'literal', "escaped" or unquoted # comment
read_env() {
  local value
  value="$(sed -n "s/^[[:space:]]*$1[[:space:]]*=[[:space:]]*//p" "$ENV_FILE" | tail -n 1 | tr -d '\r')"
  case "$value" in
    \'*) value="${value#\'}"; value="${value%%\'*}" ;;
    \"*) value="$(printf '%s\n' "$value" | sed -E 's/^"(([^"\\]|\\.)*)".*$/\1/; s/\\(["\\$])/\1/g')" ;;
    *) value="${value%%#*}"; value="${value%"${value##*[![:space:]]}"}" ;;
  esac
  if [ -z "$value" ]; then
    echo "❌ $1 is not set in backend/.env" >&2
    return 1
  fi
  printf '%s' "$value"
}

PGPASSWORD="$(read_env DB_PASSWORD)"
PGUSER="$(read_env DB_USERNAME)"
PGDATABASE="$(read_env DB_DATABASE)"
export PGPASSWORD PGUSER PGDATABASE

# Sourcing this file only loads the credentials
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  exec psql -h localhost "$@"
fi
