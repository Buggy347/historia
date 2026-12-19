@echo off
rem Packs the fonts in the fonts folder into the game (see tools/pack-fonts.js).
cd /d "%~dp0"
node tools\pack-fonts.js
pause
