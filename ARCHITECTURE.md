# Архитектура репозитория Adenly

Репозиторий [`AdilMoon/Adenly-platform`](https://github.com/AdilMoon/Adenly-platform) организован в **четыре чётких слоя**, чтобы сразу было понятно, где лежит работающее веб-приложение **Adenly 1.2**, где инфраструктура и базы данных, где расчётные данные PM и ноутбуки, и где находятся все **15 лабораторных работ (Word + GitHub Markdown)**.

## Схема слоёв и зависимостей

```mermaid
flowchart TB
  subgraph APP["1. Рабочее приложение Adenly 1.5 (Backend / Frontend)"]
    FE["frontend/src/{core,features} — исходники UI (i18n kk/ru, sound, tutor, workspace-ui)"]
    DIST["dist/ — рантайм SPA и синхронизированные modules/ (<250 КБ)"]
    BE["backend/{domain,middleware} — чистая бизнес-логика, CSP, /api/metrics"]
    SRV["server/ — Node.js HTTP-сервер, Auth (scrypt), PostgreSQL/SQLite, ИИ-тьютор"]
    WORKER["worker/ — Общий REST API и сборка для Sites адаптера"]
    DBLAYER["db/ и drizzle/ — Схема PostgreSQL/SQLite и миграции"]
    FE -->|"npm run sync:frontend"| DIST
    DIST -->|"fetch /api/*"| SRV
    SRV --> BE
    SRV --> WORKER
    SRV --> DBLAYER
    WORKER --> DBLAYER
  end

  subgraph INFRA["2. Инфраструктура, контейнеры и CI/CD"]
    DOCKER["Dockerfile, docker-compose.yml, compose.monitoring.yml"]
    GH["workflows: ci.yml и pm-report.yml"]
    DOCKER -->|"запуск PostgreSQL 17 и Node 22"| SRV
    GH -->|"проверка, линтинг и 74 теста"| APP
  end

  subgraph DATA["3. Инженерные и PM-данные"]
    JSONS["data/ — JSON/CSV: бэклог, НФТ, финансы, риски, WSJF, evals, forecast.png"]
    NB["notebooks/ — Jupyter: финмодель, Монте-Карло (10 000 прогонов), дашборд"]
    PY["scripts/*.py — DORA/поток, evals, PM-ассистент, экспорт Word"]
    JSONS --> NB
    JSONS --> PY
  end

  subgraph PORTFOLIO["4. Пакет 15 ЛЗ и портфолио (Word + GitHub)"]
    LABS["labs/LZ-01..15/ — 15 отдельных .docx + README.md и общий пакет .docx"]
    DOCS["docs/ — HTML-отчёты LZ-01..15, ADR-001..003, portfolio.html, резюме"]
    PY -->|"python scripts/export_docx.py"| LABS
    JSONS -->|"data/labs.json"| LABS
    LABS -.->|"зеркальные HTML и ADR"| DOCS
  end
```

---

## Что где лежит и от чего зависит

| Папка / файл | Назначение (что внутри) | От чего зависит | Кем используется |
| --- | --- | --- | --- |
| [`backend/`](backend/README.md) | **Чистый backend-слой**: доменные модули `domain/` (`daily-word.mjs`, `badge-svg.mjs`, `insights.mjs`, `schedule-ics.mjs`, `decks.mjs`, `tutor-tools.mjs`) и HTTP-middleware `middleware/` (`security-headers.mjs`, `request-metrics.mjs` для `/api/metrics`) | `dist/engine.mjs`, `dist/content.mjs` | `server/app.mjs`, `server/features.mjs`, `server/assistant.mjs` |
| [`server/`](server/) | Транспортный Node.js HTTP-сервер (`start.mjs`, `app.mjs`), собственная регистрация и сессии (`auth.mjs`), PostgreSQL/SQLite (`database.mjs`, `postgres.mjs`, `local-pg.mjs`), ИИ-тьютор (`assistant.mjs`) и оркестратор фич (`features.mjs`) | `backend/`, `db/`, `drizzle/`, `worker/api.mjs`, `dist/` | Браузерный клиент, тесты `scripts/*.test.mjs`, Docker |
| [`frontend/`](frontend/README.md) | **Канонические исходники фронтенда**: ядро `src/core/` (`i18n.mjs`, `icons.mjs`, `sound.mjs`) и фичи `src/features/` (`stories.mjs`, `tutor.mjs`, `workspace-ui.mjs`) с синхронизацией в `dist/modules/` при сборке | API маршруты `/api/*` | `scripts/sync-frontend.mjs` -> `dist/modules/` |
| [`dist/`](dist/) | Рантайм-SPA: `index.html`, токены `tokens.css`, стили `styles.css`, ядро `app.mjs`, `engine.mjs`, `gamification.mjs`, синхронизированные `modules/*.mjs` и фото в `dist/photos/` | API маршруты `/api/*` в `server/` | Пользователь в браузере; верхнеуровневый объём ограничен `< 250 КБ` (`scripts/selfcheck.py`) |
| [`worker/`](worker/) | Унифицированный API-обработчик прогресса (`api.mjs`) и адаптер для Cloudflare/Sites (`index.mjs`), собираемый скриптом `scripts/build.mjs` | `dist/progress-data.mjs` | `server/app.mjs` и внешний Sites dispatch |
| [`db/`](db/) и [`drizzle/`](drizzle/) | Схема БД Drizzle (`db/schema.ts`), применённые SQL-миграции SQLite (`drizzle/`) и PostgreSQL (`drizzle/postgres/0000_init.sql`) | PostgreSQL 17 или SQLite WAL | `server/database.mjs`, `server/postgres.mjs`, `scripts/sqlite-to-pg.mjs` |
| [`labs/`](labs/README.md) | **Самодостаточный каталог 15 лабораторных работ**: 15 папок `LZ-01_...`..`LZ-15_...` (в каждой — `README.md`, готовый `.docx` и вложенная `artifacts/` с CSV, `.ipynb`, PNG, Mermaid-схемами, ADR и 4 резюме) + единый [`Adenly_Полный_пакет_ЛЗ_1-15.docx`](labs/Adenly_Полный_пакет_ЛЗ_1-15.docx) | `data/`, `notebooks/`, `docs/`, `scripts/export_docx.py` | Преподаватель, команда, портфолио для собеседований |
| [`docs/`](docs/) | HTML-версии `LZ-01.html`..`LZ-15.html`, сводный `portfolio.html`, `dashboard.html`, `defense.html`, ADR-записи `ADR-001..003.txt`, резюме участников | `data/*.json`, `scripts/build_portfolio.py` | Просмотр отчётов и защита проекта |
| [`data/`](data/) | Машиночитаемые источники для ЛЗ: `labs.json`, `finance.json`, `backlog.json`, `nfr.json`, `risks.json`, `forecast.json`, `forecast.png`, `uat.json`, `eval_set.json`, `eval_baseline_results.json`, `wsjf.json`, `pm_report.json` | Реальный код и выгрузки репозитория | `notebooks/`, `scripts/*.py`, `scripts/export_docx.py` |
| [`notebooks/`](notebooks/) | Три Jupyter-ноутбука: `financial_model.ipynb` (ЛЗ 3, 8), `monte_carlo.ipynb` (ЛЗ 6), `dashboard.ipynb` (ЛЗ 14) | `data/*.json` | Расчёт TCO/ROI, симуляция сроков и дашборд |
| [`scripts/`](scripts/) | Интеграционные тесты Node.js (`*.test.mjs`, 74 теста), проверка целостности (`selfcheck.py`), сборка Worker (`build.mjs`), DORA-метрики (`project_metrics.py`), evals (`evaluate.py`), PM-ассистент (`pm_assistant.py`), генератор Word и GitHub ЛЗ (`export_docx.py`) | Node 22+, Python 3.11+, `data/` | Локальная разработка, CI (`ci.yml`), отчётность (`pm-report.yml`) |
| [`.github/`](.github/) | CI-пайплайн (`workflows/ci.yml`), автоматический PM-отчёт (`workflows/pm-report.yml`), шаблоны задач (`ISSUE_TEMPLATE/user_story.md`, `bug_report.md`, `risk_action.md`), чек-лист PR (`PULL_REQUEST_TEMPLATE.md`) и `CODEOWNERS` для 4 участников | `scripts/`, `package.json` | GitHub Actions и трекинг процесса команды |
| Корневые конфиги | `Dockerfile`, `docker-compose.yml`, `compose.monitoring.yml`, `package.json`, `eslint.config.mjs`, `design.md`, `AGENTS.md` | — | Сборка, запуск, правила кода и дизайна |

---

## Связь курса «Управление ИТ-проектами» (15 недель) со структурой репозитория

| Раздел | Неделя / ЛЗ | Word (.docx) | GitHub ЛЗ | Исходные данные и код |
| --- | --- | --- | --- | --- |
| **I. Контекст и инициация** | ЛЗ 01 — Рынок труда и кейс | [`LZ-01.docx`](labs/LZ-01_Market_and_Case/LZ-01_Рынок_труда_и_кейс.docx) | [`LZ-01`](labs/LZ-01_Market_and_Case/README.md) | `data/vacancies.*`, `data/vacancy_frequency.*`, `docs/LZ-01.html` |
| I. Контекст и инициация | ЛЗ 02 — Модель поставки и ADR | [`LZ-02.docx`](labs/LZ-02_Delivery_Model_ADR/LZ-02_Модель_поставки_и_ADR.docx) | [`LZ-02`](labs/LZ-02_Delivery_Model_ADR/README.md) | `docs/ADR-001.txt`, `docs/ADR-002.txt`, `server/`, `dist/` |
| I. Контекст и инициация | ЛЗ 03 — Бизнес-кейс, устав, TCO/ROI | [`LZ-03.docx`](labs/LZ-03_Business_Case_Charter_TCO/LZ-03_Бизнес-кейс_устав_TCO.docx) | [`LZ-03`](labs/LZ-03_Business_Case_Charter_TCO/README.md) | `data/finance.json`, `notebooks/financial_model.ipynb` |
| I. Контекст и инициация | ЛЗ 04 — Стейкхолдеры, Story Map, НФТ | [`LZ-04.docx`](labs/LZ-04_Stakeholders_StoryMap_NFR/LZ-04_Стейкхолдеры_StoryMap_НФТ.docx) | [`LZ-04`](labs/LZ-04_Stakeholders_StoryMap_NFR/README.md) | `data/backlog.json`, `data/backlog.csv`, `data/nfr.json` |
| **II. Планирование, оценка, риски** | ЛЗ 05 — WBS, релизы, зависимости, RACI | [`LZ-05.docx`](labs/LZ-05_WBS_Releases_RACI/LZ-05_WBS_релизы_зависимости_RACI.docx) | [`LZ-05`](labs/LZ-05_WBS_Releases_RACI/README.md) | `data/backlog.json`, `docs/LZ-05.html` |
| II. Планирование, оценка, риски | ЛЗ 06 — Прогноз Монте-Карло | [`LZ-06.docx`](labs/LZ-06_Monte_Carlo_Forecast/LZ-06_Прогноз_Монте-Карло.docx) | [`LZ-06`](labs/LZ-06_Monte_Carlo_Forecast/README.md) | `notebooks/monte_carlo.ipynb`, `data/forecast.json`, `data/forecast.png` |
| II. Планирование, оценка, риски | ЛЗ 07 — RAID, STRIDE, соответствие | [`LZ-07.docx`](labs/LZ-07_RAID_STRIDE_Compliance/LZ-07_RAID_STRIDE_соответствие.docx) | [`LZ-07`](labs/LZ-07_RAID_STRIDE_Compliance/README.md) | `data/risks.json`, `data/raid_risks.csv`, `server/auth.mjs` |
| II. Планирование, оценка, риски | ЛЗ 08 — SoW, SLO, бюджет, FinOps | [`LZ-08.docx`](labs/LZ-08_SoW_SLO_Budget_FinOps/LZ-08_SoW_SLO_бюджет_FinOps.docx) | [`LZ-08`](labs/LZ-08_SoW_SLO_Budget_FinOps/README.md) | `data/finance.json`, `notebooks/financial_model.ipynb` |
| **III. Поставка и качество** | ЛЗ 09 — Два спринта и метрики потока | [`LZ-09.docx`](labs/LZ-09_Sprints_and_Flow_Metrics/LZ-09_Два_спринта_и_поток.docx) | [`LZ-09`](labs/LZ-09_Sprints_and_Flow_Metrics/README.md) | `scripts/project_metrics.py`, `docs/sprint-protocols.html` |
| III. Поставка и качество | ЛЗ 10 — CI/CD, DORA и план релиза | [`LZ-10.docx`](labs/LZ-10_CICD_DORA_Release/LZ-10_CICD_DORA_релиз.docx) | [`LZ-10`](labs/LZ-10_CICD_DORA_Release/README.md) | `.github/workflows/ci.yml`, `data/ci_evidence.json`, `scripts/project_metrics.py` |
| III. Поставка и качество | ЛЗ 11 — QA, UAT, postmortem, runbook | [`LZ-11.docx`](labs/LZ-11_QA_UAT_Postmortem_Runbook/LZ-11_Тестирование_UAT_Postmortem_Runbook.docx) | [`LZ-11`](labs/LZ-11_QA_UAT_Postmortem_Runbook/README.md) | `data/uat.json`, `compose.monitoring.yml`, `scripts/*.test.mjs` |
| **IV. ИИ, ценность, люди** | ЛЗ 12 — ИИ-функция: evals, цена, ADR | [`LZ-12.docx`](labs/LZ-12_AI_Evals_Cost_ADR/LZ-12_ИИ_функция_evals_стоимость_ADR.docx) | [`LZ-12`](labs/LZ-12_AI_Evals_Cost_ADR/README.md) | `data/eval_set.json`, `scripts/evaluate.py`, `docs/ADR-003.txt`, `server/assistant.mjs` |
| IV. ИИ, ценность, люди | ЛЗ 13 — PM-ассистент и верификация | [`LZ-13.docx`](labs/LZ-13_PM_AI_Assistant/LZ-13_PM_ассистент_и_верификация.docx) | [`LZ-13`](labs/LZ-13_PM_AI_Assistant/README.md) | `scripts/pm_assistant.py`, `.github/workflows/pm-report.yml`, `data/verification_log.json` |
| IV. ИИ, ценность, люди | ЛЗ 14 — WSJF, дашборд, статус спонсору | [`LZ-14.docx`](labs/LZ-14_WSJF_Dashboard_Status/LZ-14_WSJF_дашборд_статус.docx) | [`LZ-14`](labs/LZ-14_WSJF_Dashboard_Status/README.md) | `data/wsjf.json`, `docs/dashboard.html`, `notebooks/dashboard.ipynb` |
| IV. ИИ, ценность, люди | ЛЗ 15 — Защита, уроки и портфолио | [`LZ-15.docx`](labs/LZ-15_Defense_Lessons_Portfolio/LZ-15_Защита_уроки_резюме.docx) | [`LZ-15`](labs/LZ-15_Defense_Lessons_Portfolio/README.md) | `docs/defense.html`, `docs/portfolio.html`, `docs/Резюме_*.html` |

---

## Быстрые команды разработки и проверки

```sh
# 1. Запуск приложения (PostgreSQL 17 / SQLite fallback)
npm start

# 2. Запуск полного стека в Docker (PostgreSQL 17 + Node.js)
docker compose up -d --build

# 3. Проверка кода, сборки, данных и 74 автотестов
npm run check && npm run lint && npm run build && npm test && python scripts/selfcheck.py

# 4. Перегенерация всех 15 Word-документов + единого портфолио ЛЗ 1–15
python scripts/export_docx.py
```
