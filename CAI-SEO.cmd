@echo off
cd /d "%~dp0.."
node kit/install-seo.mjs
if errorlevel 1 goto end
call npm run build
:end
pause
