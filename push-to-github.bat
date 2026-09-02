@echo off
chcp 65001 >nul
title Alerte Résidence CI - Publication GitHub
cls

echo ========================================================
echo   Alerte Résidence CI - Publication vers GitHub
echo   Dépôt : https://github.com/ivancompliance0-boop/Alerte-Residence-CI.git
echo ========================================================
echo.

set "MINGIT_PATH=%LOCALAPPDATA%\Programs\MinGit\cmd"
if exist "%MINGIT_PATH%\git.exe" (
    set "PATH=%MINGIT_PATH%;%PATH%"
)

echo [1/3] Vérification de l'état Git local...
git branch -M main

echo [2/3] Configuration du dépôt distant...
git remote remove origin 2>nul
git remote add origin https://github.com/ivancompliance0-boop/Alerte-Residence-CI.git

echo [3/3] Envoi vers GitHub (branche main)...
echo Si une fenêtre GitHub s'ouvre, autorisez la connexion.
echo.

git push -u origin main

echo.
if %ERRORLEVEL% EQU 0 (
    echo ========================================================
    echo   SUCCÈS : Projet publié sur GitHub avec succès !
    echo   Consultez : https://github.com/ivancompliance0-boop/Alerte-Residence-CI
    echo ========================================================
) else (
    echo ========================================================
    echo   Note : Si vous utilisez un Personal Access Token (PAT),
    echo   renseignez votre identifiant GitHub et votre Token comme mot de passe.
    echo ========================================================
)

echo.
pause
