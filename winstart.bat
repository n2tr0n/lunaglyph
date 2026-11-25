@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "MOEB5_LOCAL_CONFIG="
set "ELECTRON_RUN_AS_NODE="
call npm start
