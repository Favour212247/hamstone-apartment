# HAMSTONE APARTMENT

Luxury short-let apartment website, real-time reservation system, Reception & Admin Desk, and WhatsApp notification workflow for **Hamstone Apartment** (Surulere Housing Estate, Zone B, Country Home, Ede, Osun State).

## Run Locally

Requires **Node.js 22.5+** (uses built-in `node:sqlite`, zero external packages required):

```bash
npm start
```

- Client website: `http://127.0.0.1:3456/`
- Reception & Admin Desk: `http://127.0.0.1:3456/admin`

## Environment Variables (Recommended for Production)

| Variable | Description |
|---|---|
| `PORT` | Server port (set automatically by Render, Railway, Fly.io, etc.) |
| `HAMSTONE_ADMIN_EMAIL` | Initial Reception Desk admin login email |
| `HAMSTONE_ADMIN_PASSWORD` | Initial Reception Desk admin password |
| `HAMSTONE_SESSION_SECRET` | Random secret string used to sign admin session cookies |

## Hosting

Because this app runs a live Node.js backend + SQLite database for bookings and the Admin Desk, deploy the GitHub repository on a Node.js host such as **Render**, **Railway**, or **Fly.io** (Start Command: `node server.js`, Node version `22+`).
