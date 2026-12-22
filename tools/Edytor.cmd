@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 goto fallback
node editor-server.cjs --open
if errorlevel 1 pause
exit /b
:fallback
start "" "Edytor.html"
