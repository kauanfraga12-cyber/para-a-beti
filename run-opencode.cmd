@echo off
REM Double-click wrapper: runs run-opencode.ps1 without touching the execution policy.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-opencode.ps1" %*
