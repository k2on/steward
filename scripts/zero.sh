#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
. ./scripts/env.sh
root=$(pwd -P)

# The server prepares the database, then listens.
until curl -s -o /dev/null localhost:3000; do sleep 0.2; done

# zero-cache workers run in their own sessions, so they must be stopped explicitly.
trap 'pkill -KILL -f "$root/.*zero-cache" || true' EXIT
trap 'exit 0' INT TERM HUP
cd apps/server
PATH=$root/apps/server/node_modules/.bin:$PATH zero-cache-dev &
wait $!
