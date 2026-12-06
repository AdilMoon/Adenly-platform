@echo off
cd /d "%~dp0"
docker compose up -d --build
start "" http://127.0.0.1:4173
