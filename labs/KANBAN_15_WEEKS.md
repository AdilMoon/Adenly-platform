# Kanban-дашборд по 15 неделям (ЛЗ 01–15)

Каждая неделя курса — отдельная веха (milestone) репозитория, в каждой по 4 задачи по зонам ответственности команды. Источник данных: [`data/kanban_15_weeks.json`](../data/kanban_15_weeks.json), синхронизация: [`scripts/sync_github_kanban.py`](../scripts/sync_github_kanban.py).

- Вехи: https://github.com/AdilMoon/Adenly-platform/milestones?state=all
- Все задачи: https://github.com/AdilMoon/Adenly-platform/issues?q=is%3Aissue
- GitHub Projects (доска): ссылка добавляется после создания доски в интерфейсе GitHub (см. ниже).

## Политика потока (из ЛЗ 2 и ЛЗ 9)

Колонки: Backlog → Ready (DoR) → In Progress (WIP ≤ 3) → Review (WIP ≤ 2) → Done (DoD). Колонка хранится в метке `kanban:<название>`.

## Текущее распределение

| Колонка | Карточек |
| --- | --- |
| Backlog | 2 |
| Ready (DoR) | 4 |
| In Progress | 3 |
| Review | 2 |
| Done (DoD) | 49 |

Открытыми остаются только действия, которые ещё не выполнены: интервью, Planning Poker, внешнее UAT, спринты, прогон 30 эталонов живой моделью, защита и др.

## Недели

| Неделя | ЛЗ | Веха | Отчёт | Открытые задачи |
| --- | --- | --- | --- | --- |
| 1 | Рынок труда, компетенции и проблемный кейс (РО1) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/1) | [README](./LZ-01_Market_and_Case/README.md) | — |
| 2 | Модель поставки, GitHub Projects и ADR (РО1) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/2) | [README](./LZ-02_Delivery_Model_ADR/README.md) | LZ02-3 |
| 3 | Бизнес-кейс, Устав проекта и TCO/ROI (РО2) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/3) | [README](./LZ-03_Business_Case_Charter_TCO/README.md) | — |
| 4 | Стейкхолдеры, интервью, Story Map и НФТ (РО3) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/4) | [README](./LZ-04_Stakeholders_StoryMap_NFR/README.md) | LZ04-4 |
| 5 | WBS, релизы, зависимости, RACI и Capacity (РО3, РО4) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/5) | [README](./LZ-05_WBS_Releases_RACI/README.md) | — |
| 6 | Вероятностный прогноз Монте-Карло (РО4) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/6) | [README](./LZ-06_Monte_Carlo_Forecast/README.md) | LZ06-3 |
| 7 | RAID-лог, модель угроз STRIDE и соответствие (РО5) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/7) | [README](./LZ-07_RAID_STRIDE_Compliance/README.md) | LZ07-1 |
| 8 | SoW, SLO/SLA, бюджет и юнит-экономика FinOps (РО6) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/8) | [README](./LZ-08_SoW_SLO_Budget_FinOps/README.md) | — |
| 9 | Два спринта, DoR/DoD и метрики потока (РО7) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/9) | [README](./LZ-09_Sprints_and_Flow_Metrics/README.md) | LZ09-1 |
| 10 | CI/CD, метрики DORA и план релиза/отката (РО7) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/10) | [README](./LZ-10_CICD_DORA_Release/README.md) | LZ10-1 |
| 11 | Стратегия QA, UAT, Postmortem и Runbook (РО5, РО7) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/11) | [README](./LZ-11_QA_UAT_Postmortem_Runbook/README.md) | LZ11-3 |
| 12 | ИИ-функция, evals (30 кейсов), стоимость и ADR-003 (РО8) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/12) | [README](./LZ-12_AI_Evals_Cost_ADR/README.md) | LZ12-4 |
| 13 | PM-ассистент, верификация и экономия времени (РО9) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/13) | [README](./LZ-13_PM_AI_Assistant/README.md) | LZ13-4 |
| 14 | WSJF, управленческий дашборд и статус спонсору (РО10) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/14) | [README](./LZ-14_WSJF_Dashboard_Status/README.md) | LZ14-1 |
| 15 | Итоговая защита, Lessons Learned и резюме (РО1–РО10) | [веха](https://github.com/AdilMoon/Adenly-platform/milestone/15) | [README](./LZ-15_Defense_Lessons_Portfolio/README.md) | LZ15-1 |

## Команда

| Участник | Роль |
| --- | --- |
| Жайрбек Арнур | PM, Delivery, Устав, WBS, RACI |
| Байгул Шынгыс |  Frontend, UX/UI, Accessibility, UAT  |
| Ашимбай Кайсар | Backend, PostgreSQL 17, Docker, CI/CD |
| Есеркенов Абдулазиз | AI/ML Evals, Монте-Карло, FinOps, RAID/STRIDE |
Backend, PostgreSQL 17, Docker, CI/CD
## Как собрать доску Projects v2

Токен Git Credential Manager не имеет права `project`, поэтому доска создаётся в интерфейсе GitHub: New project → Board, добавить все задачи репозитория, Status = Backlog / Ready (DoR) / In Progress / Review / Done (DoD) по метке `kanban:*`, второй вид — Board с колонками по Milestone. Либо запустить `python scripts/sync_github_kanban.py --sync-project-v2` с токеном, имеющим права `project`.
