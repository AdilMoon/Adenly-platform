# Adenly 1.4

Рабочий сайт: https://adenly-production.up.railway.app . Создайте аккаунт на этом адресе и используйте тот же email и пароль на телефоне и компьютере. Регистрация и синхронизация проверены двумя независимыми сессиями. Сейчас Railway работает без платной подписки на ограниченном Trial; подробности и ограничения: [docs/railway-release.txt](docs/railway-release.txt).

Самостоятельная платформа изучения языков на JavaScript (Node.js), HTML, CSS с поддержкой **PostgreSQL** и **SQLite**.
Команда: Жайрбек Арнур, Байгул Шынгыс, Ашимбай Кайсар, Есеркенов Абдулазиз.
[Приватный репозиторий](https://github.com/AdilMoon/Adenly-platform).

## Навигация по архитектуре и 15 лабораторным (Word + GitHub)

- **Архитектура репозитория (что где лежит и как связано):** [`ARCHITECTURE.md`](ARCHITECTURE.md)
- **Каталог всех 15 лабораторных занятий:** [`labs/README.md`](labs/README.md)
- **Единый Word-пакет всех 15 ЛЗ:** [`labs/Adenly_Полный_пакет_ЛЗ_1-15.docx`](labs/Adenly_Полный_пакет_ЛЗ_1-15.docx)
- **Перегенерация папок `labs/` и Word-файлов:** `python scripts/export_docx.py`

```text
Adenly-platform/
├── ARCHITECTURE.md                 # Карта слоёв, зависимостей и ЛЗ
├── backend/                        # Слоистая логика сервера: domain/ (фичи, SVG, инсайты) и middleware/ (CSP, /api/metrics)
├── server/                         # Транспортный HTTP-сервер, Auth (scrypt), PostgreSQL/SQLite, ИИ-тьютор (Ollama/fallback)
├── frontend/src/                   # Исходники UI по слоям: core/ (i18n kk/ru, sound, icons) и features/
├── dist/                           # Рантайм-SPA (синхронизируется с frontend/src при build) + < 250 КБ лимит ядра
├── worker/                         # Общий API-адаптер и сборка для Cloudflare/Sites
├── db/ и drizzle/                  # Схема Drizzle и SQL-миграции SQLite + PostgreSQL 17
├── labs/                           # Все 15 ЛЗ: отдельная самодостаточная папка на каждую работу + Word (.docx)
│   ├── LZ-01_Market_and_Case/      #   README.md + LZ-01.docx + artifacts/ (CSV, диаграммы, ADR, .ipynb, резюме)
│   ├── ...                         #   LZ-02 .. LZ-14
│   └── LZ-15_Defense_Lessons_Portfolio/
├── data/, notebooks/, docs/        # Канонические JSON/CSV, 3 Jupyter-ноутбука, HTML-отчёты и ADR-логи
├── scripts/                        # 74 автотеста, selfcheck.py, DORA, evals, PM-ассистент и export_docx.py
└── .github/                        # CI/CD (ci.yml, pm-report.yml), ISSUE_TEMPLATE/, PR-шаблон, CODEOWNERS
```

### Быстрый переход по 15 папкам лабораторных работ

| Неделя / ЛЗ | Тема | Папка GitHub + артефакты | Word (.docx) |
| --- | --- | --- | --- |
| **ЛЗ 01** | Рынок труда, компетенции и кейс Knight Capital | [`LZ-01_Market_and_Case/`](labs/LZ-01_Market_and_Case/README.md) | [`.docx`](labs/LZ-01_Market_and_Case/LZ-01_Рынок_труда_и_кейс.docx) |
| **ЛЗ 02** | Модель поставки, ADR-001/002 и рабочее пространство | [`LZ-02_Delivery_Model_ADR/`](labs/LZ-02_Delivery_Model_ADR/README.md) | [`.docx`](labs/LZ-02_Delivery_Model_ADR/LZ-02_Модель_поставки_и_ADR.docx) |
| **ЛЗ 03** | Бизнес-кейс, устав проекта и модель TCO/ROI | [`LZ-03_Business_Case_Charter_TCO/`](labs/LZ-03_Business_Case_Charter_TCO/README.md) | [`.docx`](labs/LZ-03_Business_Case_Charter_TCO/LZ-03_Бизнес-кейс_устав_TCO.docx) |
| **ЛЗ 04** | Стейкхолдеры, Story Map и 16 измеримых НФТ | [`LZ-04_Stakeholders_StoryMap_NFR/`](labs/LZ-04_Stakeholders_StoryMap_NFR/README.md) | [`.docx`](labs/LZ-04_Stakeholders_StoryMap_NFR/LZ-04_Стейкхолдеры_StoryMap_НФТ.docx) |
| **ЛЗ 05** | WBS до 3 уровня, релизы, зависимости, RACI и Capacity | [`LZ-05_WBS_Releases_RACI/`](labs/LZ-05_WBS_Releases_RACI/README.md) | [`.docx`](labs/LZ-05_WBS_Releases_RACI/LZ-05_WBS_релизы_зависимости_RACI.docx) |
| **ЛЗ 06** | Вероятностный прогноз сроков (Монте-Карло, 10 000 прогонов) | [`LZ-06_Monte_Carlo_Forecast/`](labs/LZ-06_Monte_Carlo_Forecast/README.md) | [`.docx`](labs/LZ-06_Monte_Carlo_Forecast/LZ-06_Прогноз_Монте-Карло.docx) |
| **ЛЗ 07** | RAID-лог (22 риска), STRIDE и чек-лист соответствия | [`LZ-07_RAID_STRIDE_Compliance/`](labs/LZ-07_RAID_STRIDE_Compliance/README.md) | [`.docx`](labs/LZ-07_RAID_STRIDE_Compliance/LZ-07_RAID_STRIDE_соответствие.docx) |
| **ЛЗ 08** | SoW, SLO/SLA, Error Budget и бюджет (163 MAU) | [`LZ-08_SoW_SLO_Budget_FinOps/`](labs/LZ-08_SoW_SLO_Budget_FinOps/README.md) | [`.docx`](labs/LZ-08_SoW_SLO_Budget_FinOps/LZ-08_SoW_SLO_бюджет_FinOps.docx) |
| **ЛЗ 09** | Два спринта и метрики потока (Kanban / DoR / DoD / CFD) | [`LZ-09_Sprints_and_Flow_Metrics/`](labs/LZ-09_Sprints_and_Flow_Metrics/README.md) | [`.docx`](labs/LZ-09_Sprints_and_Flow_Metrics/LZ-09_Два_спринта_и_поток.docx) |
| **ЛЗ 10** | CI/CD, DORA-метрики, защита `main` и план отката | [`LZ-10_CICD_DORA_Release/`](labs/LZ-10_CICD_DORA_Release/README.md) | [`.docx`](labs/LZ-10_CICD_DORA_Release/LZ-10_CICD_DORA_релиз.docx) |
| **ЛЗ 11** | Стратегия QA, 10 сценариев UAT, Postmortem и Runbook | [`LZ-11_QA_UAT_Postmortem_Runbook/`](labs/LZ-11_QA_UAT_Postmortem_Runbook/README.md) | [`.docx`](labs/LZ-11_QA_UAT_Postmortem_Runbook/LZ-11_Тестирование_UAT_Postmortem_Runbook.docx) |
| **ЛЗ 12** | План ИИ-функции: 30 evals (24/30), стоимость и ADR-003 | [`LZ-12_AI_Evals_Cost_ADR/`](labs/LZ-12_AI_Evals_Cost_ADR/README.md) | [`.docx`](labs/LZ-12_AI_Evals_Cost_ADR/LZ-12_ИИ_функция_evals_стоимость_ADR.docx) |
| **ЛЗ 13** | PM ИИ-ассистент, журнал проверки и приватность | [`LZ-13_PM_AI_Assistant/`](labs/LZ-13_PM_AI_Assistant/README.md) | [`.docx`](labs/LZ-13_PM_AI_Assistant/LZ-13_PM_ассистент_и_верификация.docx) |
| **ЛЗ 14** | Портфель WSJF, дашборд, статус-отчёт и эскалация на 4 нед. | [`LZ-14_WSJF_Dashboard_Status/`](labs/LZ-14_WSJF_Dashboard_Status/README.md) | [`.docx`](labs/LZ-14_WSJF_Dashboard_Status/LZ-14_WSJF_дашборд_статус.docx) |
| **ЛЗ 15** | Финальная защита (15 мин), извлечённые уроки и 4 резюме | [`LZ-15_Defense_Lessons_Portfolio/`](labs/LZ-15_Defense_Lessons_Portfolio/README.md) | [`.docx`](labs/LZ-15_Defense_Lessons_Portfolio/LZ-15_Защита_уроки_резюме.docx) |

## Быстрый запуск

Установите Node.js 22.16 или новее. Распакуйте проект и откройте терминал в папке Adenly:

```sh
npm start
```

Откройте http://127.0.0.1:4173 . В Windows можно запустить файл «Запуск Adenly.cmd».
Сервер использует встроенные модули Node.js; ChatGPT, API-ключи и платные сервисы не нужны. Для запуска без разработки установка npm-пакетов не требуется.

Откройте «Личный кабинет», выберите регистрацию, укажите email и пароль от 10 символов. Затем задайте имя, язык и цель. Прежний гостевой прогресс переносится только с явного согласия; копия браузера сохраняется отдельно.

## Возможности

- 6 вводных курсов по 7 уроков (42 урока), 252 слова и фразы с подсказками произношения, сборка фраз по словам, перевод, диктант и аудирование, ежедневный мини-квиз «Слово дня» (`/api/daily-word`) на главном экране и 3D-флешкарточки с интервальным повторением.
- Пары слов, Чтение в контексте (12 дорожных историй с озвучкой реплик и проверкой понимания), Блиц 60 секунд с личным рекордом, Спикинг-студия из 5 фраз с проверкой по словам, Аудирование 2.0 с замедлением 0.6×, 12 ситуативных мини-диалогов, карточки с интервалами, собственные слова (по одному и списком), избранное, работа над ошибками, диагностика по темам и дневной микс.
- Личный кабинет, регистрация email/пароль, список активных устройств по User-Agent с отзывом отдельных сессий, журнал событий безопасности, облачные точки возврата (`account_snapshots`, до 10 контрольных снимков с откатом в один клик), смена пароля, удаление аккаунта, серверное хранение прогресса в PostgreSQL (`DATABASE_URL`) или SQLite, экспорт/импорт JSON и выгрузка словаря в CSV/TSV (Anki).
- ИИ-ассистент и языковой тьютор (`/api/assistant`, `/api/assistant/stream`): потоковый вывод ответов токен за токеном в реальном времени с кнопкой остановки, изоляция внутренних рассуждений (`message.thinking` и `<think>`) для локальных моделей Qwen3, ролевые сценарии диалога («Кафе», «Вокзал», «Знакомство», «Отель»), режим проверки фразы (`task: 'check'`), серверное сохранение истории чата по каждому языку (`tutor_messages`), разбор грамматики фраз, объяснение ошибок прямо внутри урока, голосовой ввод, шпаргалки по грамматике 6 языков и печатный личный разговорник (поддержка локальной модели Ollama, Gemini API, OpenAI API и встроенного офлайн-тьютора).
- Общие подборки слов (`/api/decks`): каталог из 6 тематических стартовых наборов по языкам, предпросмотр слов до импорта, публикация собственных коллекций слов с коротким кодом `ADN-XXXX`, импорт по коду в один клик с дедупликацией и удаление своих подборок автором (`DELETE /api/decks/:code`); генератор ежедневного напоминания в календарь `/api/schedule.ics` (Google / Apple / Outlook Calendar).
- Серверная аналитика прогресса (`/api/insights`), телеметрия производительности (`/api/metrics` с аптаймом, p50/p95 и статусом БД/ИИ в кабинете) и генератор SVG-карточки прогресса (`/api/badge.svg`): прогноз нагрузки карточек SRS на 7 дней вперёд, матрица точности по 6 навыкам, диагностика трудных тем, адаптивная рекомендация следующего шага и скачиваемая векторная карточка личного маршрута.
- Уровни XP и 8 рангов, комбо-бонусы за серии ответов, 1–3 звезды мастерства уроков, 3 задания на день с автоматическими бонусами, заморозка серии (до 2 в запасе), недельная цель 3 дня, 16 достижений с уникальными иконками и фильтры коллекции.
- Документальные фотографии мест из библиотеки Wikimedia Commons с локальной раздачей и атрибуцией, двуязычный интерфейс (**Русский / Қазақша**) с мгновенным переключателем `ҚАЗ / РУС` в шапке, ИИ-тьютором и SVG-карточкой на казахском и русском языках, тактильные микроанимации на `transform` и `opacity` (с поддержкой `prefers-reduced-motion`), ненавязчивые звуковые отклики на Web Audio API (с переключателем в профиле), 12-недельная тепловая карта активности (84 дня), живой эквалайзер речи, история занятий, горячие клавиши (1–4, Enter, Space, R, `?` со справкой клавиш), светлая/тёмная тема, палитра команд `Ctrl/Cmd+K` или `/` со стрелками `↑↓`.

Игровой уровень не является оценкой CEFR. Полная программа A1 не заявляется; фразы требуют проверки преподавателем. Речевые функции зависят от браузера.

## Данные и аккаунты

При локальном запуске `npm start` сервер автоматически поднимает локальный кластер **PostgreSQL 17** в `.adenly/pgdata` (если установлен PostgreSQL и не задан `ADENLY_ENGINE=sqlite`) и переносит прежние данные из `.adenly/adenly.sqlite`. При задании переменной `DATABASE_URL=postgresql://...` подключается указанный сервер **PostgreSQL** (миграция `drizzle/postgres/0000_init.sql`, ручной перенос командой `npm run db:migrate-pg`, готовый стек `docker compose up -d` в `docker-compose.yml`); иначе используется резервная база `.adenly/adenly.sqlite` (SQLite). Пароли записываются как scrypt-хеши со случайной солью (N=32768, r=8, p=3); токены сессий также хешируются. Cookie HttpOnly, SameSite=Lax, Secure при HTTPS. Есть проверка Origin/Host и ограничения попыток входа.

Параметры scrypt: [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [Node.js](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback).

Кэш устройства разделён по аккаунтам. Подтверждённая запись доступна другим устройствам после входа в тот же аккаунт. Разные одновременные изменения требуют выбора версии; перед заменой доступен экспорт. Предел снимка — 1,5 МБ. Без сети изменения ожидают отправки на текущем устройстве.

Подтверждение email и восстановление пароля письмом пока не подключены. Email не считается проверенным. Для резервной копии всей базы остановите сервер и скопируйте .adenly/ в защищённое место; для работающего сервера нужен корректный SQLite backup с учётом WAL.

Инструкция для выбранного бесплатного Railway: [docs/hosting.md](docs/hosting.md). Docker-образ и постоянный том проверяются в CI. В production есть проверенные SQLite-копии при старте и раз в сутки во время работы, три последние сохраняются в отдельной папке. Внешнее размещение считается завершённым только после проверки живого адреса.

## Размещение и несколько устройств

Для нескольких устройств нужен один постоянно работающий сервер с общей SQLite и HTTPS-доменом. localhost на двух компьютерах создаёт две отдельные базы. Старое демо chatgpt.site не является независимым размещением версии 0.4.

Пример для своего сервера за HTTPS reverse proxy:

```sh
NODE_ENV=production HOST=0.0.0.0 PORT=4173 ADENLY_ORIGIN=https://your-domain.example ADENLY_DB=/persistent/adenly.sqlite node server/start.mjs
```

Замените домен и путь. Каталог базы должен быть постоянным и доступным пользователю процесса. Proxy передаёт исходный Host, внешний доступ идёт через HTTPS. Пример переменных использует синтаксис Linux; в Windows задайте их через PowerShell или настройки службы. .env.example автоматически не загружается. Внешний сервер и домен в комплект не входят.

Старая D1 из демо не копируется автоматически: экспортируйте прогресс из прежнего аккаунта и импортируйте в самостоятельный аккаунт.

## Разработка

```sh
npm ci
npm run check
npm run lint
npm test
```

Node-сервер: server/. Клиент: dist/. Общий API: worker/api.mjs. Миграции прогресса: drizzle/, схема: db/schema.ts. Применённые миграции неизменяемы. Тесты проверяют регистрацию, сессии, изоляцию, перезапуск SQLite и два независимых входа.

Рабочие зависимости: npm audit --omit=dev не обнаружил уязвимостей. Полный audit сообщает 4 moderate в инструментах Drizzle/esbuild; dev-сервер esbuild не используется. Автоматическое исправление с несовместимым откатом Drizzle не применялось.

Сохранён дополнительный адаптер прежнего Sites-демо: npm run build собирает Worker ESM; npm run preview:sites запускает его preview. Основной запуск — npm start. Приватность демо и репозитория сохранена. Тестовая авторизация не входит в рабочий Node-сервер.

## Лабораторные и история

docs/portfolio.html — редактируемый отчёт; docs/Adenly_Лабораторные_1-15.pdf — 47 страниц; docs/dashboard.html и defense.html — доска и тезисы защиты. data/ и notebooks/ — расчёты и анализ. ЛЗ и презентация отражают учебный срез 0.1; история функций — docs/release-0.2.txt, release-0.3.txt, release-0.4.txt.

Два интервью, два реальных спринта, внешняя UAT, branch protection и Ollama-прогоны не подтверждены. Цены и эффекты учебных моделей, кроме цитируемых тарифов, — допущения. Код и материалы подготовлены с помощью Codex и требуют проверки командой. Права и лицензию команда согласует перед публичной передачей.
