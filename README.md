# Dekanga Murojaat — Telegram Bot + Admin Panel

Telegram bot (UZ/RU/EN) + Express backend + React dashboard. Production domen: **murojaat.urspi.uz**

## Stack

- Backend: Node.js, Express, Telegraf, PostgreSQL
- Dashboard: React + Vite + Tailwind
- Deploy: Docker Compose + host Nginx + Let's Encrypt

## Lokal ishga tushirish

```bash
cp .env.example .env
# .env ni to'ldiring (BOT_TOKEN majburiy)
docker compose up -d --build
```

- Dashboard: http://localhost:3000  
- API: http://localhost:5000/api/health  

## VDS deploy (qisqa)

1. DNS: `murojaat.urspi.uz` → server IP  
2. Repo clone + `.env` to'ldirish  
3. `docker compose up -d --build`  
4. Nginx HTTP conf + Certbot SSL  
5. HTTPS conf ga o'tish  

Batafsil buyruqlar deploy qilishda alohida beriladi.

## Muhim fayllar

| Fayl | Vazifa |
|------|--------|
| `.env.example` | Environment o'zgaruvchilari (nusxa → `.env`) |
| `docker-compose.yml` | postgres + backend + dashboard |
| `nginx/murojaat.urspi.uz-http.conf` | SSL oldidan |
| `nginx/murojaat.urspi.uz.conf` | HTTPS |
