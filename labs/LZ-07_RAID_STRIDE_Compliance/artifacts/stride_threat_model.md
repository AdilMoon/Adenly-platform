# STRIDE: Модель угроз (ЛЗ 07)

```mermaid
flowchart LR
  Browser["Браузер (CSP + esc)"] -->|"HTTPS / Origin check"| Auth["server/auth.mjs (scrypt + rate limit)"]
  Auth --> DB["PostgreSQL 17 / SQLite (audit log + 409 revision)"]
  Browser -->|"8 KB limit + prompt guard"| AI["server/assistant.mjs (локальная Ollama qwen3:4b)"]
```
