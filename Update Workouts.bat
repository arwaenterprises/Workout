@echo off
cd /d "%~dp0"
echo Looking for new videos...
node build.js
if errorlevel 1 goto failed
git add -A
git diff --cached --quiet
if not errorlevel 1 goto push
git commit -q -m "Update workouts"
if errorlevel 1 goto failed
:push
echo Uploading...
git push -q origin main main:gh-pages
if errorlevel 1 goto failed
echo.
echo Done. In a few minutes the new workouts appear at:
echo   https://arwaenterprises.com/Workout/
echo.
pause
exit /b 0
:failed
echo.
echo Something went wrong. Check your internet connection and try again.
pause
exit /b 1
