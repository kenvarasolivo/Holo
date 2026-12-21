@echo off
cd /d "%~dp0"
if exist "windows\bin\Holo.exe" if exist "windows\bin\site\index.html" goto launch
if not exist node_modules call npm.cmd ci
if errorlevel 1 goto failed
call npm.cmd run build:windows
if errorlevel 1 goto failed
:launch
start "" "windows\bin\Holo.exe"
exit /b
:failed
pause
exit /b 1
