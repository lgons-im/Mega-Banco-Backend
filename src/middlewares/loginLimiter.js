// Freno básico contra adivinar contraseñas: 10 intentos por minuto y por IP
const intentos = new Map();
export function loginLimiter(req, res, next) {
  const ahora = Date.now(), r = intentos.get(req.ip);
  if (!r || ahora - r.t > 60000) intentos.set(req.ip, { n: 1, t: ahora });
  else if (++r.n > 10) return res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' });
  next();
}
