// Envuelve un handler: ejecuta la función y responde JSON (los errores los atrapa el middleware de errores)
export const manejar = (fn, status = 200) => async (req, res) => res.status(status).json(await fn(req));
