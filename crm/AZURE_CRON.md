# CRM Cron API

No token required. Call from Azure Timer every 1–5 minutes:

```http
POST https://zebriyo.com/api/crm/cron
Content-Type: application/json

{ "limit": 25 }
```

Local: `POST http://localhost:5173/api/crm/cron`
