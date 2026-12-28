# Local dev settings. Source from the repo root. State lives in .data; delete it to start fresh.
export PGDATA=$PWD/.data/pg
export ZERO_UPSTREAM_DB=postgres://postgres@localhost:5433/postgres
export ZERO_REPLICA_FILE=$PWD/.data/zero.db
export ZERO_QUERY_URL=http://localhost:3000/query
export ZERO_MUTATE_URL=http://localhost:3000/mutate
export ZERO_QUERY_FORWARD_COOKIES=true ZERO_MUTATE_FORWARD_COOKIES=true # the session
export ZERO_APP_PUBLICATIONS=steward_synced
export STEWARD_DEV=1 BASE_URL=http://localhost:3001 AUTH_SECRET=only-for-development-on-this-machine
export ZERO_UPSTREAM_PG_RESUME_ORPHANED_SLOT_GRACE_PERIOD_MS=0 # skip the 20s wait on restart
