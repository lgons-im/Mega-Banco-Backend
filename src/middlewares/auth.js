import jwt from 'jsonwebtoken';
import * as usuarios from '../repositories/usuarioRepository.js';

const SECRETO = process.env.JWT_SECRET || 'solo-desarrollo';
if (!process.env.JWT_SECRET) console.warn('⚠ Falta JWT_SECRET: define una variable de entorno antes de publicar.');
export const firmar = (id) => jwt.sign({ id }, SECRETO, { expiresIn: '8h' });

// requiere(['banco','cliente'], ['megamercado','administrador']) → debe cumplir TODAS las reglas (RF-0.3 en el servidor)
// requiere() sin reglas = solo estar autenticado
export const requiere = (...reglas) => async (req, res, next) => {
  const cab = req.headers.authorization || '';
  if (!cab.startsWith('Bearer ')) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  let payload;
  try { payload = jwt.verify(cab.slice(7), SECRETO); } catch { return res.status(401).json({ error: 'Tu sesión venció. Inicia sesión otra vez.' }); }
  const u = await usuarios.buscarPorId(payload.id);
  if (!u) return res.status(401).json({ error: 'Usuario no encontrado.' });
  const roles = await usuarios.rolesDe(u.id);
  const tiene = (m, ...rs) => roles.some((r) => r.modulo === m && (!rs.length || rs.includes(r.rol)));
  if (!reglas.every(([m, ...rs]) => tiene(m, ...rs))) return res.status(403).json({ error: 'Tu rol no tiene acceso a esta acción.' });
  req.user = { ...u, roles, tiene };
  next();
};
