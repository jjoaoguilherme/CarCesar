@echo off
setlocal
title CarCesar
powershell.exe -NoLogo -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0scripts\Abrir-CarCesar.ps1"
if errorlevel 1 pause
