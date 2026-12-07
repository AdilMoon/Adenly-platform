# Чек-лист релиза, ветки main и Rollback (ЛЗ 10)

- Обязательные проверки до слияния: `npm run check`, `npm run lint`, `npm run build`, `npm test` (74/74), `python scripts/selfcheck.py`.
- Защита `main` в GitHub: требуется PR и прохождение `.github/workflows/ci.yml`.
- Откат БД и контейнера: восстановление через `scripts/backup-db.mjs` с целевым RTO <= 15 минут.
