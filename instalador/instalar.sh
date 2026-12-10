#!/usr/bin/env sh
# Instala e inicia o Voz Ativa (Linux / macOS). Requer Docker.
set -e
cd "$(dirname "$0")"
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker nao encontrado. Instale o Docker Desktop: https://www.docker.com/products/docker-desktop/"
  exit 1
fi
echo "Construindo e iniciando os servicos (primeira vez leva alguns minutos)..."
docker compose --env-file instalador.env up --build -d
echo
echo "Pronto!"
echo "  App do cidadao : http://localhost:3000"
echo "  Painel admin   : http://localhost:3001"
echo "  API de blur    : http://localhost:8000"
echo
echo "Para parar: ./parar.sh"
