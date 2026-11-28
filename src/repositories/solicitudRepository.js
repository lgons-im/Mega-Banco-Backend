import { query } from '../config/db.js';
const uno = async (p) => (await p)[0];

export const listarDe = (uid) => query(
  `SELECT s.id, s.ticket, s.tipo, s.monto::float AS monto, s.estado, s.motivo, c.numero, to_char(s.fecha_solicitud, 'DD/MM HH24:MI') AS fecha
   FROM solicitudes_banco s JOIN cuentas c ON c.id = s.id_cuenta WHERE s.id_usuario = $1 ORDER BY s.id DESC LIMIT 30`, [uid]);
export const contarAbiertas = async (idCuenta) => (await uno(query(`SELECT count(*)::int AS n FROM solicitudes_banco WHERE id_cuenta = $1 AND estado IN ('en_espera','en_atencion')`, [idCuenta]))).n;
export const crear = (idCuenta, uid, tipo, monto) => uno(query(
  `WITH n AS (SELECT nextval('solicitudes_banco_id_seq') AS id)
   INSERT INTO solicitudes_banco (id, ticket, id_cuenta, id_usuario, tipo, monto)
   SELECT n.id, 'T-' || lpad(n.id::text, 4, '0'), $1::int, $2::int, $3::text, $4::numeric FROM n
   RETURNING id, ticket, tipo, monto::float AS monto, estado`, [idCuenta, uid, tipo, monto]));
export const cancelar = (id, uid) => query(`UPDATE solicitudes_banco SET estado = 'cancelada', fecha_atencion = now() WHERE id = $1 AND id_usuario = $2 AND estado = 'en_espera' RETURNING id`, [id, uid]);

// Cola de la cajera
export const cola = () => query(
  `SELECT s.id, s.ticket, s.tipo, s.monto::float AS monto, s.estado, s.id_cajero, cj.nombre AS cajera, s.motivo, s.id_operacion,
          to_char(s.fecha_solicitud, 'HH24:MI') AS hora, c.numero, c.saldo::float AS saldo, u.nombre AS cliente, u.dni
   FROM solicitudes_banco s JOIN cuentas c ON c.id = s.id_cuenta JOIN usuarios u ON u.id = s.id_usuario LEFT JOIN usuarios cj ON cj.id = s.id_cajero
   WHERE s.estado IN ('en_espera','en_atencion') OR (s.estado IN ('atendida','rechazada') AND s.fecha_atencion > now() - interval '1 day')
   ORDER BY s.fecha_solicitud ASC, s.id ASC`);
export const atender = (id, cajera) => query(`UPDATE solicitudes_banco SET estado = 'en_atencion', id_cajero = $2 WHERE id = $1 AND estado = 'en_espera' RETURNING id, ticket`, [id, cajera]);
export const liberar = (id, cajera) => query(`UPDATE solicitudes_banco SET estado = 'en_espera', id_cajero = NULL WHERE id = $1 AND estado = 'en_atencion' AND id_cajero = $2 RETURNING id`, [id, cajera]);
export const rechazar = (id, cajera, motivo) => query(`UPDATE solicitudes_banco SET estado = 'rechazada', motivo = $3, fecha_atencion = now() WHERE id = $1 AND estado = 'en_atencion' AND id_cajero = $2 RETURNING id`, [id, cajera, motivo]);
export const estadoDe = async (id) => (await uno(query('SELECT estado FROM solicitudes_banco WHERE id = $1', [id])))?.estado;
