@echo off
setlocal
cd /d "%~dp0"
set "NODE_DIR=%CD%\.tools\node-v24.16.0-win-x64"
set "PATH=%NODE_DIR%;%PATH%"

if not exist "%NODE_DIR%\npm.cmd" (
  echo Portable Node.js was not found at:
  echo %NODE_DIR%
  echo.
  echo Ask Codex to recreate the local Node.js runtime, or install Node.js from https://nodejs.org/
  exit /b 1
)

if not exist "node_modules" (
  call "%NODE_DIR%\npm.cmd" install || exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
)

call "%NODE_DIR%\npm.cmd" run db:push || exit /b 1
call "%NODE_DIR%\npm.cmd" run db:seed || exit /b 1
call "%NODE_DIR%\npm.cmd" run dev -- -H 127.0.0.1 -p 3000
