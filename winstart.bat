@echo off
rem This script should start the uncompiled version on most Windows 11 setups.
rem Earlier versions of windows are not currently supported.
setlocal
cd /d "%~dp0" || exit /b 1
set "MOEB5_LOCAL_CONFIG="
set "ELECTRON_RUN_AS_NODE="
call npm start
