// Error de negocio con código HTTP: los services lo lanzan y el middleware lo convierte en JSON
export class AppError extends Error {
  constructor(status, mensaje, extra = {}) { super(mensaje); this.status = status; this.extra = extra; }
}
export const entero = (v) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
export const dinero = (v) => Math.round(Number(v) * 100) / 100;
