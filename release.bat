@echo off
title Release a new version of EVE Industry Desk
cd /d "%~dp0"

where git >nul 2>nul
if errorlevel 1 (echo Git is not installed. Run setup-github.bat first. & pause & exit /b 1)
if not exist .git (echo This folder is not on GitHub yet. Run setup-github.bat first. & pause & exit /b 1)

for /f "delims=" %%v in ('node -p "require('./package.json').version"') do set CUR=%%v
echo Current version: %CUR%
set /p NEW=New version number (e.g. 1.2.1): 
if "%NEW%"=="" goto :fail

if exist github-release-workflow.yml (
  if not exist .github\workflows mkdir .github\workflows
  move /y github-release-workflow.yml .github\workflows\release.yml >nul
)
call npm version %NEW% --no-git-tag-version --allow-same-version
if errorlevel 1 goto :fail
git add -A
git commit -m "Release v%NEW%"
git tag v%NEW%
git push
if errorlevel 1 goto :fail
git push origin v%NEW%
if errorlevel 1 goto :fail

echo.
echo Pushed v%NEW%. GitHub is now building the installer (about 5 minutes).
echo Watch it on the Actions tab of your repository. When it finishes, every installed copy
echo updates itself within a few hours, or right away from "Check for updates".
for /f "delims=" %%u in ('git remote get-url origin') do set RU=%%u
set RU=%RU:.git=%
start "" %RU%/actions
pause
exit /b 0

:fail
echo.
echo Something went wrong. See the messages above.
pause
exit /b 1
