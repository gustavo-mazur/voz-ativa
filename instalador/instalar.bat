@echo off
REM Instala e inicia o Voz Ativa (Windows). Requer Docker Desktop.
cd /d "%~dp0"
where docker >nul 2>&1
if errorlevel 1 (
  echo Docker nao encontrado. Instale o Docker Desktop: https://www.docker.com/products/docker-desktop/
  pause
  exit /b 1
)
echo Construindo e iniciando os servicos (primeira vez leva alguns minutos)...
docker compose --env-file instalador.env up --build -d
if errorlevel 1 (
  echo.
  echo Falha ao iniciar. Confira se o Docker Desktop esta aberto.
  pause
  exit /b 1
)
echo.
echo Pronto!
echo   App do cidadao : http://localhost:3000
echo   Painel admin   : http://localhost:3001
echo   API de blur    : http://localhost:8000
echo.
echo Para parar: parar.bat
start http://localhost:3000
pause
