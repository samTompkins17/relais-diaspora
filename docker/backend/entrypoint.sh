#!/bin/sh
set -eu

mkdir -p \
    storage/app/private \
    storage/app/public \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache

# Fallback dev APP_KEY partagé via le volume privé si APP_KEY n'est pas fourni
# (évite tout secret codé en dur dans docker-compose.yml tout en gardant la
# même clé entre backend, reverb et worker).
KEY_FILE="storage/app/private/.docker_app_key"
if [ -z "${APP_KEY:-}" ]; then
    if [ ! -f "$KEY_FILE" ]; then
        php -r "echo 'base64:' . base64_encode(random_bytes(32));" > "$KEY_FILE"
        chmod 600 "$KEY_FILE"
    fi
    APP_KEY="$(cat "$KEY_FILE")"
    export APP_KEY
fi

php artisan package:discover --ansi --no-interaction >/dev/null 2>&1 || true

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    php artisan migrate --force --no-interaction
    if [ "${APP_ENV:-local}" = "local" ]; then
        php artisan db:seed --force --no-interaction
    fi
fi

exec "$@"
