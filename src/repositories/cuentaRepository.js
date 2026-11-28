import { query } from '../config/db.js';
const uno = async (p) => (await p)[0];

export const cuentasDe = (uid) => query(`SELECT id, numero, tipo, saldo::float AS saldo FROM cuentas WHERE id_usuario = $1 AND tipo <> 'empresarial' ORDER BY id`, [uid]);
export const cuentaDe = (id, uid) => uno(query(`SELECT id, numero, tipo, saldo::float AS saldo FROM cuentas WHERE id = $1 AND id_usuario = $2 AND tipo <> 'empresarial'`, [id, uid]));
export const contarDe = async (uid) => (await uno(query(`SELECT count(*)::int AS n FROM cuentas WHERE id_usuario = $1 AND tipo <> 'empresarial'`, [uid]))).n;
// El número de cuenta se arma con el id dentro del mismo INSERT
export const abrir = (uid, tipo) => uno(query(
  `WITH n AS (SELECT nextval('cuentas_id_seq') AS id)
   INSERT INTO cuentas (id, id_usuario, numero, tipo)
   SELECT n.id, $1::int, '001-' || lpad((n.id + 4586)::text, 7, '0'), $2::text FROM n RETURNING id, numero, tipo, saldo::float AS saldo`, [uid, tipo]));
export const cambiarTipoDe = (id, uid, tipo) => query(`UPDATE cuentas SET tipo = $1 WHERE id = $2 AND id_usuario = $3 AND tipo <> 'empresarial' RETURNING id`, [tipo, id, uid]);
export const movimientos = (id, uid) => query(
  `SELECT o.id, o.tipo, o.monto::float AS monto, o.referencia, to_char(o.fecha, 'DD/MM/YYYY HH24:MI') AS fecha
   FROM operaciones o JOIN cuentas c ON c.id = o.id_cuenta WHERE c.id = $1 AND c.id_usuario = $2 ORDER BY o.fecha DESC, o.id DESC`, [id, uid]);

export const empresaDe = (uid) => uno(query(`SELECT id, numero, saldo::float AS saldo FROM cuentas WHERE id_usuario = $1 AND tipo = 'empresarial'`, [uid]));
export const abonos = (idCuenta) => query(
  `SELECT o.id, o.monto::float AS monto, o.referencia,
          (SELECT u.nombre FROM pedidos_delivery_megamercado p JOIN usuarios u ON u.id = p.id_usuario WHERE p.codigo_seguimiento = o.referencia LIMIT 1) AS cliente
   FROM operaciones o WHERE o.id_cuenta = $1 AND o.tipo = 'abono' ORDER BY o.fecha DESC, o.id DESC LIMIT 50`, [idCuenta]);

// Ventanilla y panel (cajera)
export const porNumero = (numero) => uno(query(
  `SELECT c.id, c.numero, c.saldo::float AS saldo, u.nombre AS titular, u.dni FROM cuentas c JOIN usuarios u ON u.id = c.id_usuario WHERE c.numero = $1 AND c.tipo <> 'empresarial'`, [numero]));
export const recientes = () => query(
  `SELECT o.id, o.tipo, c.numero, u.nombre AS titular, o.monto::float AS monto, to_char(o.fecha, 'HH24:MI') AS hora
   FROM operaciones o JOIN cuentas c ON c.id = o.id_cuenta JOIN usuarios u ON u.id = c.id_usuario
   WHERE o.tipo IN ('deposito','retiro') ORDER BY o.fecha DESC, o.id DESC LIMIT 8`);
export const panel = () => query(
  `SELECT c.id, c.numero, c.tipo, c.saldo::float AS saldo, u.nombre AS titular, u.dni,
          (SELECT count(*)::int FROM operaciones o WHERE o.id_cuenta = c.id) AS n_ops
   FROM cuentas c JOIN usuarios u ON u.id = c.id_usuario ORDER BY c.id DESC`);
export const cambiarTipo = (id, tipo) => query(`UPDATE cuentas SET tipo = $1 WHERE id = $2 AND tipo <> 'empresarial' RETURNING id`, [tipo, id]);
export const eliminar = (id) => query(
  `DELETE FROM cuentas WHERE id = $1 AND tipo <> 'empresarial'
   AND NOT EXISTS (SELECT 1 FROM operaciones WHERE id_cuenta = $1) AND NOT EXISTS (SELECT 1 FROM solicitudes_banco WHERE id_cuenta = $1) RETURNING id`, [id]);
