@echo off
setlocal
powershell.exe -NoLogo -NoProfile -File "%~dp0scripts\maven-wrapper.ps1" %*
exit /b %ERRORLEVEL%
