import 'dotenv/config';
import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import { pool } from './config/db.js';
import { auth } from './routes/authRoutes.js';
import { clientes } from './routes/clienteRoutes.js';
import { productos } from './routes/productoRoutes.js';
import { banco } from './routes/bancoRoutes.js';
import { mega } from './routes/megaRoutes.js';
import { errorHandler, noEncontrada } from './middlewares/errorHandler.js';

const app = express();
app.set('trust proxy', 1);                       // Render va detrás de un proxy
const permitidos = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/$/, ''));
app.use(cors({ origin: (origen, cb) => cb(null, !origen || permitidos.includes(origen)) }));
app.use(express.json({ limit: '50kb' }));

app.get('/', (_req, res) => res.json({ servicio: 'Caso 17 · API MegaMercado + Banco Andino', ok: true }));
app.get('/api/health', async (_req, res) => { await pool.query('SELECT 1'); res.json({ ok: true }); });
app.use('/api/auth', auth);
app.use('/api/clientes', clientes);
app.use('/api/productos', productos);
app.use('/api/banco', banco);
app.use('/api/megamercado', mega);
app.use('/api', noEncontrada);
app.use(errorHandler);

const PUERTO = process.env.PORT || 4000;
app.listen(PUERTO, () => console.log('API lista en puerto ' + PUERTO));
