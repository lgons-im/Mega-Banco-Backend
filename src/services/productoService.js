import * as repo from '../repositories/productoRepository.js';
import { AppError, entero } from '../utils/AppError.js';
import { validarProducto } from '../utils/validaciones.js';

const id = (v) => entero(v) ?? (() => { throw new AppError(400, 'El id del producto no es válido.'); })();
export const listar = () => repo.listar();
export async function obtener(v) { const p = await repo.porId(id(v)); if (!p) throw new AppError(404, 'Producto no encontrado.'); return p; }
export async function crear(body) {
  const { p, e } = validarProducto(body);
  if (Object.keys(e).length) throw new AppError(400, 'Revisa los datos del producto.', { campos: e });
  return repo.crear(p);
}
export async function actualizar(v, body) {
  const { p, e } = validarProducto(body);
  if (Object.keys(e).length) throw new AppError(400, 'Revisa los datos del producto.', { campos: e });
  const r = await repo.actualizar(id(v), p);
  if (!r) throw new AppError(404, 'Producto no encontrado.');
  return r;
}
export async function eliminar(v) { if (!(await repo.eliminar(id(v)))) throw new AppError(404, 'Producto no encontrado.'); return { ok: true }; }
