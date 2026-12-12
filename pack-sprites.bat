@echo off
rem Packs the PNGs in the sprites folder into the game (see tools/pack-sprites.js).
cd /d "%~dp0"
node tools\pack-sprites.js
pause
