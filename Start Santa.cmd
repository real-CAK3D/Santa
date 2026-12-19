@echo off
title Santa
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_santa.ps1" %*
pause
