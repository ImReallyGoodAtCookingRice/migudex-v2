@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.12 or newer with npm, then reopen this file.
  pause
  exit /b 1
)
if exist "migudex\assets\creative\stage.js" if exist "migudex\assets\creative\stage.css" goto play
call npm.cmd run setup
if errorlevel 1 goto failed
call npm.cmd run build
if errorlevel 1 goto failed
:play
call "migudex\Start MIGUDEX.cmd"
exit /b %errorlevel%
:failed
echo Setup or the build failed. See the messages above and START HERE - MIGUDEX.txt.
pause
exit /b 1
