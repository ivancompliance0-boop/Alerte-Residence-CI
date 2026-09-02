# Script de publication automatique vers GitHub
$ErrorActionPreference = "Continue"

$minGitCmd = "$env:LOCALAPPDATA\Programs\MinGit\cmd"
if (Test-Path "$minGitCmd\git.exe") {
    $env:PATH = "$minGitCmd;" + $env:PATH
}

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Alerte Résidence CI — Publication vers GitHub" -ForegroundColor Cyan
Write-Host "  Dépôt : https://github.com/ivancompliance0-boop/Alerte-Residence-CI.git" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

$repoUrl = "https://github.com/ivancompliance0-boop/Alerte-Residence-CI.git"

Write-Host "[1/3] Configuration de la branche main..." -ForegroundColor Yellow
git branch -M main

Write-Host "[2/3] Configuration de l'origine distante..." -ForegroundColor Yellow
git remote remove origin 2>&1 | Out-Null
git remote add origin $repoUrl

Write-Host "[3/3] Envoi des fichiers (git push)..." -ForegroundColor Yellow
Write-Host "Si une fenêtre d'authentification GitHub s'affiche, validez la connexion." -ForegroundColor Gray
Write-Host ""

git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================================" -ForegroundColor Green
    Write-Host "  SUCCÈS : Projet publié avec succès sur GitHub !" -ForegroundColor Green
    Write-Host "  URL : https://github.com/ivancompliance0-boop/Alerte-Residence-CI" -ForegroundColor Green
    Write-Host "========================================================" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "Astuce : Vous pouvez également ouvrir ce dossier dans GitHub Desktop pour publier en 1 clic." -ForegroundColor Yellow
}
