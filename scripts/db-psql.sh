#!/bin/bash
# Run psql on the production server with the credentials in backend/.env.
# Never put database credentials in this repository.
# Usage: bash scripts/db-psql.sh -c "SELECT 1;"   (or pipe SQL on stdin)
set -e

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../backend" && pwd)"

# Parse .env the way Laravel does, so quoted and special characters match.
read_env() {
  BACKEND_DIR="$BACKEND_DIR" php -r '
    $dir = getenv("BACKEND_DIR");
    require $dir . "/vendor/autoload.php";
    $env = Dotenv\Dotenv::parse(file_get_contents($dir . "/.env"));
    if (($env[$argv[1]] ?? "") === "") {
        fwrite(STDERR, $argv[1] . " is not set in backend/.env\n");
        exit(1);
    }
    echo $env[$argv[1]];
  ' -- "$1" < /dev/null
}

PGPASSWORD="$(read_env DB_PASSWORD)"
PGUSER="$(read_env DB_USERNAME)"
PGDATABASE="$(read_env DB_DATABASE)"
export PGPASSWORD PGUSER PGDATABASE

exec psql -h localhost "$@"
