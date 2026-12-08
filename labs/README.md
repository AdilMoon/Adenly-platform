# Пакет 15 лабораторных занятий Adenly (Word + GitHub)

[← Главный README](../README.md) | [Архитектура репозитория](../ARCHITECTURE.md) | [Скачать единый Word-пакет ЛЗ 1–15](./Adenly_Полный_пакет_ЛЗ_1-15.docx)

Каждое лабораторное занятие хранится как **самодостаточная папка** `labs/LZ-XX_.../` со своей страницей `README.md`, документом Word (`.docx`) и вложенной папкой `artifacts/` (CSV-таблицы, ноутбуки `.ipynb`, графики, схемы Mermaid, ADR, резюме).

```text
labs/
├── README.md                              # этот каталог 15 ЛЗ
├── Adenly_Полный_пакет_ЛЗ_1-15.docx        # единый Word-файл всех 15 работ
└── LZ-01_... / ... / LZ-15_.../
    ├── README.md                            # отчёт и ссылки для чтения прямо на GitHub
    ├── LZ-XX_....docx                       # готовый документ Microsoft Word
    └── artifacts/                           # данные, схемы, CSV, ноутбуки, резюме
```

**Kanban по неделям:** вехи и задачи каждой ЛЗ — [KANBAN_15_WEEKS.md](./KANBAN_15_WEEKS.md).

## Часть I. Контекст и инициация

| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub папка & артефакты |
| --- | --- | --- | --- | --- |
| Неделя 1 | **ЛЗ 01. Рынок труда, компетенции и проблемный проект** | РО1 | [`LZ-01_Рынок_труда_и_кейс.docx`](./LZ-01_Market_and_Case/LZ-01_Рынок_труда_и_кейс.docx) | [`LZ-01_Market_and_Case/`](./LZ-01_Market_and_Case/README.md) · [`artifacts/`](./LZ-01_Market_and_Case/artifacts) |
| Неделя 2 | **ЛЗ 02. Модель поставки и рабочее пространство** | РО1 | [`LZ-02_Модель_поставки_и_ADR.docx`](./LZ-02_Delivery_Model_ADR/LZ-02_Модель_поставки_и_ADR.docx) | [`LZ-02_Delivery_Model_ADR/`](./LZ-02_Delivery_Model_ADR/README.md) · [`artifacts/`](./LZ-02_Delivery_Model_ADR/artifacts) |
| Неделя 3 | **ЛЗ 03. Бизнес-кейс, устав и финансовая модель** | РО2 | [`LZ-03_Бизнес-кейс_устав_TCO.docx`](./LZ-03_Business_Case_Charter_TCO/LZ-03_Бизнес-кейс_устав_TCO.docx) | [`LZ-03_Business_Case_Charter_TCO/`](./LZ-03_Business_Case_Charter_TCO/README.md) · [`artifacts/`](./LZ-03_Business_Case_Charter_TCO/artifacts) |
| Неделя 4 | **ЛЗ 04. Стейкхолдеры, интервью, story map и требования** | РО3 | [`LZ-04_Стейкхолдеры_StoryMap_НФТ.docx`](./LZ-04_Stakeholders_StoryMap_NFR/LZ-04_Стейкхолдеры_StoryMap_НФТ.docx) | [`LZ-04_Stakeholders_StoryMap_NFR/`](./LZ-04_Stakeholders_StoryMap_NFR/README.md) · [`artifacts/`](./LZ-04_Stakeholders_StoryMap_NFR/artifacts) |

## Часть II. Планирование, оценка, риски, деньги

| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub папка & артефакты |
| --- | --- | --- | --- | --- |
| Неделя 5 | **ЛЗ 05. WBS, релизы, зависимости и capacity** | РО3, РО4 | [`LZ-05_WBS_релизы_зависимости_RACI.docx`](./LZ-05_WBS_Releases_RACI/LZ-05_WBS_релизы_зависимости_RACI.docx) | [`LZ-05_WBS_Releases_RACI/`](./LZ-05_WBS_Releases_RACI/README.md) · [`artifacts/`](./LZ-05_WBS_Releases_RACI/artifacts) |
| Неделя 6 | **ЛЗ 06. Вероятностный прогноз Монте-Карло** | РО4 | [`LZ-06_Прогноз_Монте-Карло.docx`](./LZ-06_Monte_Carlo_Forecast/LZ-06_Прогноз_Монте-Карло.docx) | [`LZ-06_Monte_Carlo_Forecast/`](./LZ-06_Monte_Carlo_Forecast/README.md) · [`artifacts/`](./LZ-06_Monte_Carlo_Forecast/artifacts) |
| Неделя 7 | **ЛЗ 07. RAID, модель угроз и соответствие** | РО5 | [`LZ-07_RAID_STRIDE_соответствие.docx`](./LZ-07_RAID_STRIDE_Compliance/LZ-07_RAID_STRIDE_соответствие.docx) | [`LZ-07_RAID_STRIDE_Compliance/`](./LZ-07_RAID_STRIDE_Compliance/README.md) · [`artifacts/`](./LZ-07_RAID_STRIDE_Compliance/artifacts) |
| Неделя 8 | **ЛЗ 08. SoW, SLO, бюджет и юнит-экономика** | РО6 | [`LZ-08_SoW_SLO_бюджет_FinOps.docx`](./LZ-08_SoW_SLO_Budget_FinOps/LZ-08_SoW_SLO_бюджет_FinOps.docx) | [`LZ-08_SoW_SLO_Budget_FinOps/`](./LZ-08_SoW_SLO_Budget_FinOps/README.md) · [`artifacts/`](./LZ-08_SoW_SLO_Budget_FinOps/artifacts) |

## Часть III. Поставка, инженерная эффективность, качество

| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub папка & артефакты |
| --- | --- | --- | --- | --- |
| Неделя 9 | **ЛЗ 09. Два спринта и метрики потока** | РО7 | [`LZ-09_Два_спринта_и_поток.docx`](./LZ-09_Sprints_and_Flow_Metrics/LZ-09_Два_спринта_и_поток.docx) | [`LZ-09_Sprints_and_Flow_Metrics/`](./LZ-09_Sprints_and_Flow_Metrics/README.md) · [`artifacts/`](./LZ-09_Sprints_and_Flow_Metrics/artifacts) |
| Неделя 10 | **ЛЗ 10. CI/CD, DORA и план релиза** | РО7 | [`LZ-10_CICD_DORA_релиз.docx`](./LZ-10_CICD_DORA_Release/LZ-10_CICD_DORA_релиз.docx) | [`LZ-10_CICD_DORA_Release/`](./LZ-10_CICD_DORA_Release/README.md) · [`artifacts/`](./LZ-10_CICD_DORA_Release/artifacts) |
| Неделя 11 | **ЛЗ 11. Тестирование, UAT, postmortem и runbook** | РО5, РО7 | [`LZ-11_Тестирование_UAT_Postmortem_Runbook.docx`](./LZ-11_QA_UAT_Postmortem_Runbook/LZ-11_Тестирование_UAT_Postmortem_Runbook.docx) | [`LZ-11_QA_UAT_Postmortem_Runbook/`](./LZ-11_QA_UAT_Postmortem_Runbook/README.md) · [`artifacts/`](./LZ-11_QA_UAT_Postmortem_Runbook/artifacts) |

## Часть IV. ИИ, ценность, люди

| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub папка & артефакты |
| --- | --- | --- | --- | --- |
| Неделя 12 | **ЛЗ 12. ИИ-функция: оценка, стоимость и решение** | РО8 | [`LZ-12_ИИ_функция_evals_стоимость_ADR.docx`](./LZ-12_AI_Evals_Cost_ADR/LZ-12_ИИ_функция_evals_стоимость_ADR.docx) | [`LZ-12_AI_Evals_Cost_ADR/`](./LZ-12_AI_Evals_Cost_ADR/README.md) · [`artifacts/`](./LZ-12_AI_Evals_Cost_ADR/artifacts) |
| Неделя 13 | **ЛЗ 13. PM-ассистент и верификация** | РО9 | [`LZ-13_PM_ассистент_и_верификация.docx`](./LZ-13_PM_AI_Assistant/LZ-13_PM_ассистент_и_верификация.docx) | [`LZ-13_PM_AI_Assistant/`](./LZ-13_PM_AI_Assistant/README.md) · [`artifacts/`](./LZ-13_PM_AI_Assistant/artifacts) |
| Неделя 14 | **ЛЗ 14. WSJF, дашборд и статус спонсору** | РО10 | [`LZ-14_WSJF_дашборд_статус.docx`](./LZ-14_WSJF_Dashboard_Status/LZ-14_WSJF_дашборд_статус.docx) | [`LZ-14_WSJF_Dashboard_Status/`](./LZ-14_WSJF_Dashboard_Status/README.md) · [`artifacts/`](./LZ-14_WSJF_Dashboard_Status/artifacts) |
| Неделя 15 | **ЛЗ 15. Защита, извлечённые уроки и вход в профессию** | РО1–РО10 | [`LZ-15_Защита_уроки_резюме.docx`](./LZ-15_Defense_Lessons_Portfolio/LZ-15_Защита_уроки_резюме.docx) | [`LZ-15_Defense_Lessons_Portfolio/`](./LZ-15_Defense_Lessons_Portfolio/README.md) · [`artifacts/`](./LZ-15_Defense_Lessons_Portfolio/artifacts) |

## Сборка и обновление Word-файлов и папок ЛЗ

Все 16 `.docx` файлов, `README.md` и папки `artifacts/` пересобираются из `data/` и `scripts/lab_details.py` одной командой:

```sh
python scripts/export_docx.py
```
