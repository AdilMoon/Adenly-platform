# Слоистая архитектура `backend/`

Чистый слой бизнес-домена и HTTP-middleware, отделённый от транспортного сервера (`server/`) и хранилища (`db/`, `drizzle/`).

```text
backend/
├── domain/                 # Чистые доменные функции (0 импортов HTTP/БД)
│   ├── daily-word.mjs      # Детерминированное "Слово дня" по SHA-256
│   ├── badge-svg.mjs       # Генератор векторной карточки прогресса (ru / kk, XML escape)
│   ├── insights.mjs        # Аналитика SRS (7 дней), матрица навыков, CSV/TSV экспорт
│   ├── schedule-ics.mjs    # Генератор ежедневного события iCalendar (.ics)
│   ├── decks.mjs           # Курируемые наборы слов и генератор кодов ADN-XXXX
│   └── tutor-tools.mjs     # 8 ролевых сценариев, словарь по теме, мини-тесты, 3-стильный перевод и план на 7 дней
└── middleware/             # Сквозная безопасность и телеметрия HTTP
    ├── security-headers.mjs# Единая CSP, анти-MIME/frame заголовки, очистка oai-* заголовков
    └── request-metrics.mjs # Rolling p50/p95 latency, счётчики запросов/5xx, RSS без ПДн
```

Правило зависимостей:
- `backend/domain/*` -> может импортировать только чистые функции из `dist/engine.mjs`, `dist/gamification.mjs`, `dist/content.mjs` и `node:crypto`.
- `server/app.mjs`, `server/features.mjs`, `server/assistant.mjs` -> используют `backend/domain/*` и `backend/middleware/*` как строительные блоки.
