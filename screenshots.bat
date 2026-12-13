@echo off
rem Takes pictures of the game's screens at every UI size (see tools/screenshots.js).
rem They go to the screenshots folder.
cd /d "%~dp0"
node tools\screenshots.js %*
pause
