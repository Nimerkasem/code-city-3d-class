@echo off
cd /d "%~dp0"
title Code City 3D - Classroom
start "" /b cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:8080"
if exist node.exe (node.exe server.js) else (node server.js)
pause
