#!/usr/bin/env bash
# Vérifie les migrations et les règles d'accès sur un PostgreSQL jetable, sans
# Docker ni compte Supabase. Il faut seulement PostgreSQL installé (initdb, pg_ctl, psql).
#
#   bash supabase/verification/run_local.sh
#
# Avec la pile Supabase locale (Docker) lancée par `npx supabase start`, préférer :
#   npx supabase db reset
#   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f supabase/verification/policies_test.sql
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SUPA="$(dirname "$HERE")"
BIN="${PG_BIN:-$(pg_config --bindir 2>/dev/null || true)}"
[ -n "$BIN" ] && PATH="$BIN:$PATH"
PORT="${PORT:-54399}"
TMP="$(mktemp -d)"

cleanup() {
  pg_ctl -D "$TMP/data" -m fast stop >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT

initdb -D "$TMP/data" -U postgres --auth=trust --encoding=UTF8 --locale=C.UTF-8 >/dev/null
pg_ctl -D "$TMP/data" -l "$TMP/pg.log" -o "-p $PORT -k $TMP -c listen_addresses=''" -w start >/dev/null

PSQL=(psql -X -q -v ON_ERROR_STOP=1 -h "$TMP" -p "$PORT" -U postgres -d postgres)

echo "Environnement Supabase simulé…"
"${PSQL[@]}" -f "$HERE/supabase_stub.sql" >/dev/null

for f in "$SUPA"/migrations/*.sql; do
  echo "Migration $(basename "$f")…"
  "${PSQL[@]}" -f "$f" >/dev/null
done

echo "Scénario de règles d'accès…"
"${PSQL[@]}" -f "$HERE/policies_test.sql" 2>&1 | sed -e 's/^psql:[^ ]* NOTICE:  /  /' -e 's/^NOTICE:  /  /' -e '/^$/d'
