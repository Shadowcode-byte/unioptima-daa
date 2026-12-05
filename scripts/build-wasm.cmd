@echo off
setlocal

set "EMSDK_DIR=%USERPROFILE%\emsdk"
if not exist "%EMSDK_DIR%\emsdk_env.bat" (
  echo Emscripten was not found at "%EMSDK_DIR%".
  echo Install the SDK or update scripts\build-wasm.cmd with its location.
  exit /b 1
)

call "%EMSDK_DIR%\emsdk_env.bat" >nul
if errorlevel 1 exit /b 1

if not exist public\wasm mkdir public\wasm
emcc src\algorithms\scheduler.c src\algorithms\routes.c src\algorithms\budget.c src\algorithms\infrastructure.c src\algorithms\analysis.c --no-entry -O2 -s MODULARIZE=1 -s EXPORT_ES6=1 -s ENVIRONMENT=web,node -s "EXPORTED_FUNCTIONS=['_unioptima_schedule','_unioptima_shortest_paths','_unioptima_optimize_budget','_unioptima_minimum_spanning_tree','_unioptima_binary_search','_unioptima_sort','_malloc','_free']" -s "EXPORTED_RUNTIME_METHODS=['HEAP32']" -o public\wasm\scheduler.js
exit /b %errorlevel%
