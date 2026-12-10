#!/usr/bin/env bash
# À lancer depuis la racine du projet : ./scripts/test.sh
export MSYS_NO_PATHCONV=1

docker compose up -d postgres redis
docker compose exec -T postgres createdb -U postgres relais_test 2>/dev/null || true

docker compose run --rm \
  -v "$PWD/backend:/var/www/html" \
  -e APP_ENV=testing \
  -e DB_DATABASE=relais_test \
  --entrypoint php backend vendor/bin/pest "$@"