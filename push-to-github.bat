@echo off
title Alerte Residence CI - Publication GitHub
cls

echo ========================================================
echo   Alerte Residence CI - Publication vers GitHub
echo   Depot : https://github.com/ivancompliance0-boop/Alerte-Residence-CI.git
echo ========================================================
echo.

set "GIT_EXE=%LOCALAPPDATA%\Programs\MinGit\cmd\git.exe"
if not exist "%GIT_EXE%" (
    where git >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        set "GIT_EXE=git"
    ) else (
        echo [ERREUR] Git introuvable sur le systeme.
        pause
        exit /b 1
    )
)

echo [1/3] Configuration de la branche main...
"%GIT_EXE%" branch -M main

echo [2/3] Configuration du depot distant origin...
"%GIT_EXE%" remote remove origin >nul 2>&1
"%GIT_EXE%" remote add origin https://github.com/ivancompliance0-boop/Alerte-Residence-CI.git

echo [3/3] Envoi vers GitHub (git push)...
echo.
"%GIT_EXE%" push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================================
    echo   SUCCES : Projet publie sur GitHub avec succes !
    echo   Consultez : https://github.com/ivancompliance0-boop/Alerte-Residence-CI
    echo ========================================================
) else (
    echo.
    echo ========================================================
    echo   Note : Si la connexion echoue, verifiez que vous etes
    echo   bien connecte a votre compte GitHub.
    echo ========================================================
)

echo.
pause
