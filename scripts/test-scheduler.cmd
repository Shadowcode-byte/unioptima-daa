@echo off
setlocal

set "EMSDK_DIR=%USERPROFILE%\emsdk"
call "%EMSDK_DIR%\emsdk_env.bat" >nul
if errorlevel 1 exit /b 1

set "TEST_FILE=%TEMP%\unioptima-scheduler-smoke.cjs"
emcc src\algorithms\scheduler.c tests\scheduler_smoke.c -O0 -s ENVIRONMENT=node -o "%TEST_FILE%"
if errorlevel 1 exit /b 1
node "%TEST_FILE%"
exit /b %errorlevel%
