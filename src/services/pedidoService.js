import * as pedidos from '../repositories/pedidoRepository.js';
import * as productos from '../repositories/productoRepository.js';
import { ESTADOS } from '../config/constants.js';
import { AppError, entero } from '../utils/AppError.js';
import { turnoActual } from '../utils/fechas.js';
import { limpiarPedido, validarPedido } from '../utils/validaciones.js';
import { pesoCarritoKg } from '../lib/peso.js';
import { calcularMontoServicio, redondear } from '../lib/tarifario.js';

const envio = (d) => calcularMontoServicio({ peso_kg: d.peso_kg, incluye_congelados: d.incluye_congelados ? 'on' : '' });
const idOk = (v) => entero(v) ?? (() => { throw new AppError(400, 'El id no es válido.'); })();
const validar = (d, fecha) => { const campos = validarPedido(d, fecha); if (Object.keys(campos).length) throw new AppError(400, 'Revisa los datos del pedido.', { campos }); };

// ───── Cliente ─────
export const mios = (u) => pedidos.listarDe(u.id);
export async function ultimo(u) { return (await pedidos.ultimoDe(u.id)) ?? {}; }
export async function obtener(u, id) { const p = await pedidos.porIdDe(idOk(id), u.id); if (!p) throw new AppError(404, 'No encontramos ese pedido en tu cuenta.'); return p; }

// Crea el pedido PENDIENTE. Precio, peso y delivery los decide el servidor con los productos de la BD.
export async function crear(u, { items, datos }) {
  const pedidosItems = (Array.isArray(items) ? items : []).map((i) => ({ id: entero(i.id), cant: Math.floor(Number(i.cant)) })).filter((i) => i.id && i.cant >= 1 && i.cant <= 99);
  if (!pedidosItems.length) throw new AppError(400, 'Tu carrito está vacío.');
  const filas = await productos.porIds([...new Set(pedidosItems.map((i) => i.id))]);
  const lineas = pedidosItems.map((i) => ({ p: filas.find((f) => f.id === i.id), cant: i.cant })).filter((l) => l.p);
  if (!lineas.length) throw new AppError(400, 'Los productos del carrito ya no existen.');
  const d = limpiarPedido(datos);
  d.peso_kg = redondear(pesoCarritoKg(lineas));
  validar(d);
  const subtotal = redondear(lineas.reduce((a, l) => a + l.p.precio * l.cant, 0)), costo = envio(d), total = redondear(subtotal + costo);
  const codigo = 'SOL-' + Date.now().toString().slice(-8);
  const p = await pedidos.crearDe(codigo, d, subtotal, costo, total, u.id);
  return { id: p.id, codigo: p.codigo_seguimiento, total };
}

export async function actualizar(u, id, body) {
  const act = await pedidos.porIdDe(idOk(id), u.id);
  if (!act) throw new AppError(404, 'No encontramos ese pedido.');
  const d = limpiarPedido(body); validar(d, act.fecha_entrega);
  const r = await pedidos.actualizarDe(act.id, u.id, d, envio(d));   // total = productos guardados + delivery recalculado
  if (!r.length) throw new AppError(409, 'El pedido ya fue pagado o atendido: no se puede modificar.');
  return { ok: true };
}
export async function cancelar(u, id) { if (!(await pedidos.eliminarDe(idOk(id), u.id)).length) throw new AppError(409, 'Solo puedes cancelar pedidos pendientes de pago.'); return { ok: true }; }
export async function boleta(u, id) { const b = await pedidos.boleta(idOk(id), u.id); if (!b) throw new AppError(404, 'No hay boleta para ese pedido (¿está pagado y es tuyo?).'); return b; }

// ───── Panel: administrador siempre; empleado solo en su turno ─────
export function exigirTurno(u) { if (!u.tiene('megamercado', 'administrador') && u.turno !== turnoActual()) throw new AppError(403, 'Fuera de tu turno: solo puedes consultar.'); }
const validarPanel = (body, fecha) => { const d = limpiarPedido(body); const campos = validarPedido(d, fecha); if (!ESTADOS.includes(d.estado)) campos.estado = 'Estado no válido.'; if (Object.keys(campos).length) throw new AppError(400, 'Revisa los datos del pedido.', { campos }); return d; };
export const panelListar = () => pedidos.panelListar();
export async function panelCrear(u, body) { exigirTurno(u); const d = validarPanel(body); const codigo = 'COD-' + Date.now().toString().slice(-8); await pedidos.panelCrear(codigo, d, envio(d)); return { codigo }; }
export async function panelActualizar(u, id, body) {
  exigirTurno(u);
  const act = await pedidos.panelEstadoDe(idOk(id));
  if (!act) throw new AppError(404, 'Pedido no encontrado.');
  const d = validarPanel(body, act.fecha_entrega);
  await pedidos.panelActualizar(idOk(id), d, envio(d), act.estado_pago === 'pagado');   // un pedido pagado no cambia peso ni monto
  return { ok: true };
}
export async function panelEliminar(u, id) { exigirTurno(u); if (!(await pedidos.panelEliminar(idOk(id))).length) throw new AppError(409, 'Un pedido pagado no se elimina: cámbialo a "rechazado".'); return { ok: true }; }

// ───── Repartidor y administrador ─────
export const reparto = () => pedidos.reparto();
export async function despachar(id) { if (!(await pedidos.despachar(idOk(id))).length) throw new AppError(409, 'Ese pedido ya fue despachado.'); return { ok: true }; }
export const cobros = (u) => pedidos.cobrosPorDia(u.id);
