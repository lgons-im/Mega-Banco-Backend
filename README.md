# Backend · API del Caso 17 (Node + Express + Neon)

API por capas de MegaMercado Perú + Banco Andino Perú. Publicable en **Render (plan Free)**.

## Arquitectura por capas
```
src/
├── config/         db.js (pool de Neon con DATABASE_URL) · constants.js
├── routes/         URL + métodos + qué middlewares la protegen (authRoutes, productoRoutes, clienteRoutes, bancoRoutes, megaRoutes)
├── controllers/    traducen HTTP ↔ service (leen req, responden JSON). Sin SQL.
├── services/       reglas de negocio: validaciones, cálculo de montos, flujos (pago, cola de tickets)
├── repositories/   SOLO SQL parametrizado ($1, $2…)
├── middlewares/    auth.js (JWT + roles) · loginLimiter.js · errorHandler.js
├── utils/          AppError, validaciones, fechas (hora de Lima), manejar
├── lib/            tarifario.js y peso.js (cálculo del delivery)
└── server.js       arma la app Express
```
Recorrido de una petición: `route → middleware (token y rol) → controller → service → repository → SQL → respuesta JSON`.

## Local
```
copy .env.example .env     (pega tu DATABASE_URL de Neon)
npm install
npm run dev                → http://localhost:4000/api/health
```
Antes, ejecuta `sql/caso17.sql` en el SQL Editor de Neon.

## Render (Free)
- Root Directory: `.` · Build: `npm install` · Start: `npm start`
- Variables: `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL` (URL de Vercel, sin `/` final).
- Health check: `/api/health`

## Rutas principales
| Grupo | Ruta | Acceso |
|---|---|---|
| Login | `POST /api/auth/login` | público (200 · 401 · 400) |
| Productos | `GET /api/productos`, `GET /api/productos/:id` | público (200 · 404) |
| Productos (gestión) | `POST · PUT · DELETE /api/productos` | token + rol administrador/empleado (201/200 · 401 · 403 · 400) |
| Clientes | `GET /api/clientes` (token personal) · `POST /api/clientes` (público) | 200 · 201 · 400 · 401 |
| Banco / MegaMercado | `/api/banco/…` · `/api/megamercado/…` | según rol |

## Seguridad
SQL parametrizado, JWT de 8 h, roles validados en el servidor, montos calculados en el servidor, pagos atómicos (CTE), freno de login, CORS restringido. Nunca se sube `.env`.
