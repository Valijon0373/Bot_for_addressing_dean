# Nginx Proxy Manager — murojaat.urspi.uz

SSL Kerio orqali; NPM da faqat proxy.

## Proxy Host

| Maydon | Qiymat |
|--------|--------|
| Domain Names | `murojaat.urspi.uz` |
| Scheme | `http` |
| Forward Hostname / IP | `127.0.0.1` (yoki Docker host IP) |
| Forward Port | `3000` |
| Cache Assets | off |
| Block Common Exploits | ixtiyoriy |
| Websockets Support | on |
| SSL / Force SSL | o'chiriq (Kerio qiladi) |

## Custom Locations

### `/api`

- Location: `/api`
- Scheme: `http`
- Forward Hostname / IP: `127.0.0.1`
- Forward Port: `5000`

Advanced (ixtiyoriy):

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
client_max_body_size 50M;
```

### `/uploads`

- Location: `/uploads`
- Scheme: `http`
- Forward Hostname / IP: `127.0.0.1`
- Forward Port: `5000`

## Eslatma

Agar dashboard `3001` da bo'lsa, Forward Port ni `3001` qiling.
Agar NPM o'zi Docker ichida bo'lsa, `127.0.0.1` o'rniga host IP yoki `172.17.0.1` ishlating.
