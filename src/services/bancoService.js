import * as cuentas from '../repositories/cuentaRepository.js';
import * as tickets from '../repositories/solicitudRepository.js';
import * as pagos from '../repositories/pagoRepository.js';
import * as usuarios from '../repositories/usuarioRepository.js';
import * as pedidos from '../repositories/pedidoRepository.js';
import { TIPOS_CUENTA } from '../config/constants.js';
import { AppError, dinero, entero } from '../utils/AppError.js';

const id = (v) => entero(v) ?? (() => { throw new AppError(400, 'El id no es válido.'); })();
const montoOk = (m) => Number.isFinite(m) && m >= 1 && m <= 50000;
const exigirTipo = (t) => { if (!TIPOS_CUENTA.includes(t)) throw new AppError(400, 'Elige el tipo de cuenta.'); };

// ───── Cliente: cuentas ─────
export const misCuentas = (u) => cuentas.cuentasDe(u.id);
export async function abrirCuenta(u, { tipo, dni } = {}) {
  exigirTipo(tipo);
  const d = u.dni || String(dni ?? '');
  if (!/^\d{8}$/.test(d)) throw new AppError(400, 'El DNI tiene 8 dígitos.');
  if ((await cuentas.contarDe(u.id)) >= 5) throw new AppError(409, 'Llegaste al máximo de 5 cuentas.');
  if (!u.dni) await usuarios.guardarDni(u.id, d);
  return { ...(await cuentas.abrir(u.id, tipo)), dni: d };
}
export async function cuenta(u, v) { const c = await cuentas.cuentaDe(id(v), u.id); if (!c) throw new AppError(404, 'No encontramos esa cuenta en tu perfil.'); return c; }
export async function cambiarTipo(u, v, tipo) { exigirTipo(tipo); if (!(await cuentas.cambiarTipoDe(id(v), u.id, tipo)).length) throw new AppError(404, 'No encontramos esa cuenta.'); return { ok: true }; }
export const movimientos = (u, v) => cuentas.movimientos(id(v), u.id);
export async function cuentaEmpresa(u) {
  const cuenta = await cuentas.empresaDe(u.id);
  return cuenta ? { cuenta, abonos: await cuentas.abonos(cuenta.id) } : { cuenta: null, abonos: [] };
}

// ───── Cliente: tickets ─────
export const misSolicitudes = (u) => tickets.listarDe(u.id);
export async function pedirTicket(u, { idCuenta, tipo, monto } = {}) {
  const m = dinero(monto);
  if (!['deposito', 'retiro'].includes(tipo)) throw new AppError(400, 'Elige depósito o retiro.');
  if (!montoOk(m)) throw new AppError(400, 'El monto debe estar entre S/ 1 y S/ 50,000.');
  const c = await cuentas.cuentaDe(entero(idCuenta), u.id);
  if (!c) throw new AppError(404, 'No encontramos esa cuenta.');
  if (tipo === 'retiro' && c.saldo < m) throw new AppError(409, 'Tu saldo no alcanza para ese retiro.');
  if ((await tickets.contarAbiertas(c.id)) >= 3) throw new AppError(409, 'Ya tienes 3 solicitudes abiertas en esta cuenta. Espera a que las atiendan.');
  return tickets.crear(c.id, u.id, tipo, m);
}
export async function cancelarTicket(u, v) { if (!(await tickets.cancelar(id(v), u.id)).length) throw new AppError(409, 'Solo puedes cancelar solicitudes que aún están en espera.'); return { ok: true }; }

// ───── Pasarela de pago ─────
export async function resumenPasarela(u, idPedido) {
  const p = await pedidos.paraPasarela(id(idPedido), u.id);
  if (!p) throw new AppError(404, 'No encontramos ese pedido en tu cuenta.');
  return { pedido: p, cuentas: await cuentas.cuentasDe(u.id) };
}
export async function pagarPedido(u, idPedido, { idCuenta } = {}) {
  const p = await pedidos.paraPasarela(id(idPedido), u.id);
  if (!p) throw new AppError(404, 'No encontramos ese pedido.');
  if (p.estado_pago !== 'pendiente') throw new AppError(409, 'Este pedido ya fue pagado.', { yaPagado: true });
  const c = await cuentas.cuentaDe(entero(idCuenta), u.id);
  if (!c) throw new AppError(404, 'Elige una de tus cuentas.');
  if (c.saldo < p.total) throw new AppError(409, 'Saldo insuficiente. No se realizó el pago.', { saldoInsuficiente: true, faltante: dinero(p.total - c.saldo) });
  const r = await pagos.pagarPedido(p.id, c.id, u.id);
  if (!r) throw new AppError(409, 'Saldo insuficiente. No se realizó el pago.', { saldoInsuficiente: true });
  return { id_operacion: r.id_operacion, idPedido: p.id };
}

// ───── Cajera: cola de atención ─────
export async function cola(u) { return { yo: u.id, filas: await tickets.cola() }; }
export async function atender(u, v) { const f = await tickets.atender(id(v), u.id); if (!f.length) throw new AppError(409, 'Ese ticket ya fue tomado por otra persona o cambió de estado.'); return f[0]; }
export async function liberar(u, v) { if (!(await tickets.liberar(id(v), u.id)).length) throw new AppError(409, 'Solo puedes devolver los tickets que estás atendiendo.'); return { ok: true }; }
export async function despachar(u, v) {
  const r = await pagos.confirmarTicket(id(v), u.id);
  if (r) return r;
  const estado = await tickets.estadoDe(id(v));
  throw new AppError(409, estado === 'en_atencion' ? 'El cliente no tiene saldo suficiente para este retiro. Recházalo con el motivo.' : 'Ese ticket ya no está en tu atención.');
}
export async function rechazar(u, v, { motivo } = {}) {
  const m = String(motivo ?? '').trim().slice(0, 120);
  if (m.length < 3) throw new AppError(400, 'Indica el motivo del rechazo.');
  if (!(await tickets.rechazar(id(v), u.id, m)).length) throw new AppError(409, 'Ese ticket ya no está en tu atención.');
  return { ok: true };
}

// ───── Cajera: atención presencial y panel ─────
export async function buscarCuenta(numero) { const c = await cuentas.porNumero(String(numero ?? '').trim()); if (!c) throw new AppError(404, 'No existe una cuenta con ese número.'); return c; }
export async function operacionDirecta({ idCuenta, tipo, monto } = {}) {
  const m = dinero(monto);
  if (!['deposito', 'retiro'].includes(tipo)) throw new AppError(400, 'Elige depósito o retiro.');
  if (!montoOk(m)) throw new AppError(400, 'Monto entre S/ 1 y S/ 50,000.');
  const r = await pagos.operacionDirecta(entero(idCuenta), tipo, m);
  if (!r) throw new AppError(409, 'No se pudo registrar: revisa la cuenta o el saldo disponible.');
  return { id_operacion: r.id };
}
export const recientes = () => cuentas.recientes();
export const panelCuentas = () => cuentas.panel();
export const panelClientes = () => usuarios.clientesDelBanco();
export async function panelCrear({ id_usuario, tipo } = {}) {
  exigirTipo(tipo);
  if (!entero(id_usuario)) throw new AppError(400, 'Elige el titular y el tipo.');
  return cuentas.abrir(entero(id_usuario), tipo);
}
export async function panelTipo(v, tipo) { exigirTipo(tipo); if (!(await cuentas.cambiarTipo(id(v), tipo)).length) throw new AppError(404, 'Cuenta no encontrada.'); return { ok: true }; }
export async function panelEliminar(v) { if (!(await cuentas.eliminar(id(v))).length) throw new AppError(409, 'La cuenta tiene operaciones o solicitudes: no se puede eliminar.'); return { ok: true }; }
