// Controller = traduce HTTP ↔ service. Sin SQL ni reglas de negocio.
import * as auth from '../services/authService.js';
export const login = (req) => auth.login(req.body);
export const registro = (req) => auth.registrarCliente(req.body).then(() => ({ ok: true }));
export const me = (req) => { const { id, nombre, turno, dni, roles } = req.user; return { usuario: { id, nombre, turno, dni }, roles }; };
