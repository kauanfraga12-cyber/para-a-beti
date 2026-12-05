@echo off
setlocal
set "NODE=%LOCALAPPDATA%\opencode-tools\node-v22.14.0-win-x64"
set "PY=%LOCALAPPDATA%\opencode-tools\python313\python.exe"
set "PATH=%NODE%;%PATH%"

echo [1/3] Validando projeto...
call "%NODE%\npm.cmd" run check:update
if errorlevel 1 exit /b 1

echo [2/3] Gerando HTML single-file...
call "%PY%" make_single.py
if errorlevel 1 exit /b 1

echo [3/3] Empacotando ZIP de entrega...
call "%PY%" scripts\package_release.py
if errorlevel 1 exit /b 1

echo Concluido.
endlocal
