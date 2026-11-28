import { AppError } from '../utils/AppError.js';

export const noEncontrada = (_req, res) => res.status(404).json({ error: 'Ruta no encontrada.' });
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message, ...err.extra });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido.' });
  console.error(err);
  res.status(500).json({ error: 'Ocurrió un error en el servidor. Inténtalo de nuevo.' });
}
