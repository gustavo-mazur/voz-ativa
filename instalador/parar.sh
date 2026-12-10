#!/usr/bin/env sh
cd "$(dirname "$0")"
docker compose --env-file instalador.env down
