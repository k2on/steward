#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
. ./scripts/env.sh
root=$(pwd -P)

until pg_isready -q -d "$ZERO_UPSTREAM_DB"; do sleep 0.2; done
psql "$ZERO_UPSTREAM_DB" -q -v ON_ERROR_STOP=1 -f apps/server/schema.sql

# zero-cache workers run in their own sessions, so they must be stopped explicitly.
trap 'pkill -KILL -f "$root/.*zero-cache" || true' EXIT
trap 'exit 0' INT TERM HUP
cd apps/server
PATH=$root/apps/server/node_modules/.bin:$PATH zero-cache-dev &
wait $!
