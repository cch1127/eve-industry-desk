@echo off
title Put EVE Industry Desk on GitHub
cd /d "%~dp0"

where git >nul 2>nul
if errorlevel 1 goto :nogit

for /f "delims=" %%e in ('git config --global user.email') do set GE=%%e
if not defined GE (
  set /p GN=Your name for commits, e.g. Chris: 
  set /p GE=Email for commits, your GitHub email: 
)
if defined GN git config --global user.name "%GN%"
git config --global user.email "%GE%"

echo.
echo First create an EMPTY public repository on github.com (no README), e.g. "eve-industry-desk".
echo Opening the GitHub page for that now...
start "" https://github.com/new
echo.
set /p URL=Paste the repository URL here (https://github.com/you/eve-industry-desk.git): 
if "%URL%"=="" goto :fail

if exist github-release-workflow.yml (
  if not exist .github\workflows mkdir .github\workflows
  move /y github-release-workflow.yml .github\workflows\release.yml >nul
)
if not exist .git git init -b main
git add -A
git commit -m "EVE Industry Desk"
git branch -M main
git remote remove origin >nul 2>nul
git remote add origin %URL%
echo.
echo Uploading. A GitHub sign-in window may open the first time.
git push -u origin main
if errorlevel 1 goto :fail

echo.
echo Done. Your code is on GitHub. Run release.bat to publish the first version.
pause
exit /b 0

:nogit
echo Git is not installed. Install it from https://git-scm.com/download/win (default options are fine),
echo then run this file again.
start "" https://git-scm.com/download/win
pause
exit /b 1

:fail
echo.
echo Something went wrong. See the messages above.
pause
exit /b 1
