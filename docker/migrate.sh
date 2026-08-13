#!/bin/sh
set -eu

psql -X -v ON_ERROR_STOP=1 <<'SQL'
CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
  "id" VARCHAR(36) PRIMARY KEY,
  "checksum" VARCHAR(64) NOT NULL,
  "finished_at" TIMESTAMPTZ,
  "migration_name" VARCHAR(255) NOT NULL,
  "logs" TEXT,
  "rolled_back_at" TIMESTAMPTZ,
  "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "applied_steps_count" INTEGER NOT NULL DEFAULT 0
);
SQL

for migration_file in /migrations/*/migration.sql; do
  if [ ! -f "$migration_file" ]; then
    echo "Не найдены SQL-миграции" >&2
    exit 1
  fi

  migration_name="$(basename "$(dirname "$migration_file")")"
  case "$migration_name" in
    ""|*[!A-Za-z0-9_]*)
      echo "Недопустимое имя миграции: $migration_name" >&2
      exit 1
      ;;
  esac
  checksum="$(sha256sum "$migration_file" | cut -d ' ' -f 1)"
  applied="$(psql -X -v ON_ERROR_STOP=1 -At \
    -c "SELECT checksum || '|' || (finished_at IS NOT NULL)::text FROM \"_prisma_migrations\" WHERE migration_name = '$migration_name' AND rolled_back_at IS NULL ORDER BY started_at DESC LIMIT 1")"

  if [ -n "$applied" ]; then
    applied_checksum="${applied%%|*}"
    is_finished="${applied#*|}"
    if [ "$applied_checksum" != "$checksum" ]; then
      echo "Контрольная сумма миграции $migration_name изменилась" >&2
      exit 1
    fi
    if [ "$is_finished" != "true" ]; then
      echo "Предыдущий запуск миграции $migration_name не завершён" >&2
      exit 1
    fi
    echo "Миграция $migration_name уже применена"
    continue
  fi

  migration_id="$(printf '%s' "$migration_name" | sha256sum | cut -c 1-36)"
  psql -X -v ON_ERROR_STOP=1 --single-transaction \
    -c "INSERT INTO \"_prisma_migrations\" (id, checksum, migration_name) VALUES ('$migration_id', '$checksum', '$migration_name')" \
    -f "$migration_file" \
    -c "UPDATE \"_prisma_migrations\" SET finished_at = now(), applied_steps_count = 1 WHERE id = '$migration_id'"
  echo "Миграция $migration_name применена"
done
