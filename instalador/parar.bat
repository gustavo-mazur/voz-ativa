@echo off
cd /d "%~dp0"
docker compose --env-file instalador.env down
pause
