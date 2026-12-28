#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
. ./scripts/env.sh

[ -d "$PGDATA" ] || initdb -U postgres --auth=trust >/dev/null
exec postgres -p 5433 -c wal_level=logical -c unix_socket_directories=''
