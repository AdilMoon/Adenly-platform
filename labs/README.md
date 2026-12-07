# Пакет 15 лабораторных занятий Adenly (Word + GitHub)

[← Главный README](../README.md) | [Архитектура репозитория](../ARCHITECTURE.md) | [Скачать единый Word-пакет ЛЗ 1–15](./Adenly_Полный_пакет_ЛЗ_1-15.docx)

Каждое лабораторное занятие расположено в отдельной именованной папке `labs/LZ-XX_.../` и содержит **готовый документ Microsoft Word (`.docx`)** и **страницу `README.md` для чтения прямо на GitHub**, а также прямые ссылки на исходные расчётные файлы (`data/`, `notebooks/`, `scripts/`, `docs/`, `server/`).

## Часть I. Контекст и инициация

| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub README | Ключевые артефакты |
| --- | --- | --- | --- | --- | --- |
| Неделя 1 | **ЛЗ 01. Рынок труда, компетенции и проблемный проект** | РО1 | [`LZ-01_Рынок_труда_и_кейс.docx`](./LZ-01_Market_and_Case/LZ-01_Рынок_труда_и_кейс.docx) | [Открыть](./LZ-01_Market_and_Case/README.md) | `data/vacancies.csv`, `data/vacancies.json`, `data/vacancy_frequency.csv` |
| Неделя 2 | **ЛЗ 02. Модель поставки и рабочее пространство** | РО1 | [`LZ-02_Модель_поставки_и_ADR.docx`](./LZ-02_Delivery_Model_ADR/LZ-02_Модель_поставки_и_ADR.docx) | [Открыть](./LZ-02_Delivery_Model_ADR/README.md) | `docs/ADR-001.txt`, `docs/ADR-002.txt`, `docs/LZ-02.html` |
| Неделя 3 | **ЛЗ 03. Бизнес-кейс, устав и финансовая модель** | РО2 | [`LZ-03_Бизнес-кейс_устав_TCO.docx`](./LZ-03_Business_Case_Charter_TCO/LZ-03_Бизнес-кейс_устав_TCO.docx) | [Открыть](./LZ-03_Business_Case_Charter_TCO/README.md) | `data/finance.json`, `notebooks/financial_model.ipynb`, `docs/LZ-03.html` |
| Неделя 4 | **ЛЗ 04. Стейкхолдеры, интервью, story map и требования** | РО3 | [`LZ-04_Стейкхолдеры_StoryMap_НФТ.docx`](./LZ-04_Stakeholders_StoryMap_NFR/LZ-04_Стейкхолдеры_StoryMap_НФТ.docx) | [Открыть](./LZ-04_Stakeholders_StoryMap_NFR/README.md) | `data/backlog.json`, `data/backlog.csv`, `data/nfr.json` |

## Часть II. Планирование, оценка, риски, деньги

| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub README | Ключевые артефакты |
| --- | --- | --- | --- | --- | --- |
| Неделя 5 | **ЛЗ 05. WBS, релизы, зависимости и capacity** | РО3, РО4 | [`LZ-05_WBS_релизы_зависимости_RACI.docx`](./LZ-05_WBS_Releases_RACI/LZ-05_WBS_релизы_зависимости_RACI.docx) | [Открыть](./LZ-05_WBS_Releases_RACI/README.md) | `data/backlog.json`, `docs/LZ-05.html` |
| Неделя 6 | **ЛЗ 06. Вероятностный прогноз Монте-Карло** | РО4 | [`LZ-06_Прогноз_Монте-Карло.docx`](./LZ-06_Monte_Carlo_Forecast/LZ-06_Прогноз_Монте-Карло.docx) | [Открыть](./LZ-06_Monte_Carlo_Forecast/README.md) | `data/forecast.json`, `data/forecast.png`, `data/reference_issues.json` |
| Неделя 7 | **ЛЗ 07. RAID, модель угроз и соответствие** | РО5 | [`LZ-07_RAID_STRIDE_соответствие.docx`](./LZ-07_RAID_STRIDE_Compliance/LZ-07_RAID_STRIDE_соответствие.docx) | [Открыть](./LZ-07_RAID_STRIDE_Compliance/README.md) | `data/risks.json`, `data/raid_risks.csv`, `docs/security-checks.txt` |
| Неделя 8 | **ЛЗ 08. SoW, SLO, бюджет и юнит-экономика** | РО6 | [`LZ-08_SoW_SLO_бюджет_FinOps.docx`](./LZ-08_SoW_SLO_Budget_FinOps/LZ-08_SoW_SLO_бюджет_FinOps.docx) | [Открыть](./LZ-08_SoW_SLO_Budget_FinOps/README.md) | `data/finance.json`, `notebooks/financial_model.ipynb`, `docs/LZ-08.html` |

## Часть III. Поставка, инженерная эффективность, качество

| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub README | Ключевые артефакты |
| --- | --- | --- | --- | --- | --- |
| Неделя 9 | **ЛЗ 09. Два спринта и метрики потока** | РО7 | [`LZ-09_Два_спринта_и_поток.docx`](./LZ-09_Sprints_and_Flow_Metrics/LZ-09_Два_спринта_и_поток.docx) | [Открыть](./LZ-09_Sprints_and_Flow_Metrics/README.md) | `data/sprint_events_template.csv`, `data/transitions_template.csv`, `scripts/project_metrics.py` |
| Неделя 10 | **ЛЗ 10. CI/CD, DORA и план релиза** | РО7 | [`LZ-10_CICD_DORA_релиз.docx`](./LZ-10_CICD_DORA_Release/LZ-10_CICD_DORA_релиз.docx) | [Открыть](./LZ-10_CICD_DORA_Release/README.md) | `.github/workflows/ci.yml`, `data/ci_evidence.json`, `data/project_metrics.py` |
| Неделя 11 | **ЛЗ 11. Тестирование, UAT, postmortem и runbook** | РО5, РО7 | [`LZ-11_Тестирование_UAT_Postmortem_Runbook.docx`](./LZ-11_QA_UAT_Postmortem_Runbook/LZ-11_Тестирование_UAT_Postmortem_Runbook.docx) | [Открыть](./LZ-11_QA_UAT_Postmortem_Runbook/README.md) | `data/uat.json`, `compose.monitoring.yml`, `scripts/*.test.mjs` |

## Часть IV. ИИ, ценность, люди

| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub README | Ключевые артефакты |
| --- | --- | --- | --- | --- | --- |
| Неделя 12 | **ЛЗ 12. ИИ-функция: оценка, стоимость и решение** | РО8 | [`LZ-12_ИИ_функция_evals_стоимость_ADR.docx`](./LZ-12_AI_Evals_Cost_ADR/LZ-12_ИИ_функция_evals_стоимость_ADR.docx) | [Открыть](./LZ-12_AI_Evals_Cost_ADR/README.md) | `data/eval_set.json`, `data/eval_baseline_results.json`, `scripts/evaluate.py` |
| Неделя 13 | **ЛЗ 13. PM-ассистент и верификация** | РО9 | [`LZ-13_PM_ассистент_и_верификация.docx`](./LZ-13_PM_AI_Assistant/LZ-13_PM_ассистент_и_верификация.docx) | [Открыть](./LZ-13_PM_AI_Assistant/README.md) | `scripts/pm_assistant.py`, `.github/workflows/pm-report.yml`, `data/pm_report.json` |
| Неделя 14 | **ЛЗ 14. WSJF, дашборд и статус спонсору** | РО10 | [`LZ-14_WSJF_дашборд_статус.docx`](./LZ-14_WSJF_Dashboard_Status/LZ-14_WSJF_дашборд_статус.docx) | [Открыть](./LZ-14_WSJF_Dashboard_Status/README.md) | `data/wsjf.json`, `docs/dashboard.html`, `notebooks/dashboard.ipynb` |
| Неделя 15 | **ЛЗ 15. Защита, извлечённые уроки и вход в профессию** | РО1–РО10 | [`LZ-15_Защита_уроки_резюме.docx`](./LZ-15_Defense_Lessons_Portfolio/LZ-15_Защита_уроки_резюме.docx) | [Открыть](./LZ-15_Defense_Lessons_Portfolio/README.md) | `docs/defense.html`, `docs/portfolio.html`, `labs/Adenly_Полный_пакет_ЛЗ_1-15.docx` |

## Сборка и обновление Word-файлов

Все `.docx` файлы и `README.md` папок `labs/` генерируются без внешних зависимостей стандартной библиотекой Python из `data/labs.json`:

```sh
python scripts/export_docx.py
```
