@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "COMMIT=623019134ce8f6fa8c9975365e0b43d9af874203"
set "REPO=https://github.com/czernia98/pustkowos..git"
git bundle verify "Mapa-6230191.bundle" || goto error
git fetch --no-tags "./Mapa-6230191.bundle" refs/heads/main || goto error
git cat-file -e "%COMMIT%^{commit}" || goto error
echo Wysylam edytor i 118 poprawek na GitHub...
git push "%REPO%" "%COMMIT%:refs/heads/main" || goto error
git ls-remote "%REPO%" refs/heads/main | findstr /b "%COMMIT%" >nul || goto error
echo Wyslano i potwierdzono commit 6230191 na main.
pause
exit /b 0
:error
echo Nie potwierdzono wysylki. Pokaz komunikat z tego okna.
pause
exit /b 1
