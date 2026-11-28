import { query } from '../config/db.js';
const uno = async (p) => (await p)[0];
const FECHA = `to_char(fecha_entrega,'YYYY-MM-DD')`;
const FORM = `id, codigo_seguimiento, nombre_contacto, telefono, direccion, distrito, referencia, sede_atencion, ${FECHA} AS fecha_entrega,
  franja_horaria, detalle_pedido, peso_kg::float AS peso_kg, incluye_congelados, estado, estado_pago`;
const INSERTAR = `INSERT INTO pedidos_delivery_megamercado
  (codigo_seguimiento, nombre_contacto, telefono, direccion, distrito, referencia, sede_atencion, fecha_entrega, franja_horaria, metodo_pago,
   detalle_pedido, peso_kg, incluye_congelados, subtotal_productos, costo_delivery, total, monto_calculado, estado_pago, estado, id_usuario)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pendiente',$10,$11,$12,$13,$14,$15,$15,'pendiente',$16,$17)`;
const valores = (c, d, subtotal, envio, total, estado, uid) =>
  [c, d.nombre_contacto, d.telefono, d.direccion, d.distrito, d.referencia, d.sede_atencion, d.fecha_entrega, d.franja_horaria, d.detalle_pedido, d.peso_kg, d.incluye_congelados, subtotal, envio, total, estado, uid];

// ── Cliente ──
export const listarDe = (uid) => query(
  `SELECT id, codigo_seguimiento, direccion, distrito, sede_atencion, detalle_pedido, estado, estado_pago, ${FECHA} AS fecha_entrega, franja_horaria, id_operacion,
          monto_calculado::float AS monto, to_char(fecha_registro,'DD/MM/YYYY HH24:MI') AS fecha_txt
   FROM pedidos_delivery_megamercado WHERE id_usuario = $1 ORDER BY fecha_registro DESC, id DESC`, [uid]);
export const ultimoDe = (uid) => uno(query('SELECT nombre_contacto, telefono, direccion, distrito, referencia, sede_atencion FROM pedidos_delivery_megamercado WHERE id_usuario = $1 ORDER BY id DESC LIMIT 1', [uid]));
export const porIdDe = (id, uid) => uno(query(`SELECT ${FORM} FROM pedidos_delivery_megamercado WHERE id = $1 AND id_usuario = $2`, [id, uid]));
export const crearDe = (codigo, d, subtotal, envio, total, uid) => uno(query(`${INSERTAR} RETURNING id, codigo_seguimiento`, valores(codigo, d, subtotal, envio, total, 'registrado', uid)));
export const actualizarDe = (id, uid, d, envio) => query(
  `UPDATE pedidos_delivery_megamercado SET nombre_contacto = $3, telefono = $4, direccion = $5, distrito = $6, referencia = $7, sede_atencion = $8,
     fecha_entrega = $9, franja_horaria = $10, detalle_pedido = $11, peso_kg = $12, incluye_congelados = $13, costo_delivery = $14::numeric,
     total = COALESCE(subtotal_productos,0) + $14::numeric, monto_calculado = COALESCE(subtotal_productos,0) + $14::numeric
   WHERE id = $1 AND id_usuario = $2 AND estado = 'registrado' AND estado_pago <> 'pagado' RETURNING id`,
  [id, uid, d.nombre_contacto, d.telefono, d.direccion, d.distrito, d.referencia, d.sede_atencion, d.fecha_entrega, d.franja_horaria, d.detalle_pedido, d.peso_kg, d.incluye_congelados, envio]);
export const eliminarDe = (id, uid) => query(`DELETE FROM pedidos_delivery_megamercado WHERE id = $1 AND id_usuario = $2 AND estado_pago = 'pendiente' AND estado = 'registrado' RETURNING id`, [id, uid]);
export const boleta = (id, uid) => uno(query(
  `SELECT p.codigo_seguimiento, p.detalle_pedido, p.direccion, p.distrito, p.sede_atencion, p.franja_horaria, to_char(p.fecha_entrega,'YYYY-MM-DD') AS fecha_entrega,
          to_char(p.fecha_pago,'DD/MM/YYYY HH24:MI') AS fecha_pago, COALESCE(p.subtotal_productos,0)::float AS subtotal, COALESCE(p.costo_delivery,0)::float AS delivery,
          p.total::float AS total, p.id_operacion, c.numero AS cuenta, u.nombre AS cliente
   FROM pedidos_delivery_megamercado p JOIN operaciones o ON o.id = p.id_operacion JOIN cuentas c ON c.id = o.id_cuenta JOIN usuarios u ON u.id = p.id_usuario
   WHERE p.id = $1 AND p.id_usuario = $2 AND p.estado_pago = 'pagado'`, [id, uid]));
export const paraPasarela = (id, uid) => uno(query(
  `SELECT id, codigo_seguimiento, detalle_pedido, estado_pago, COALESCE(subtotal_productos,0)::float AS subtotal, COALESCE(costo_delivery,0)::float AS delivery,
          monto_calculado::float AS total, id_operacion FROM pedidos_delivery_megamercado WHERE id = $1 AND id_usuario = $2`, [id, uid]));

// ── Panel (administrador / empleado) ──
export const panelListar = () => query(
  `SELECT p.id, p.codigo_seguimiento, u.nombre AS cliente, p.nombre_contacto, p.telefono, p.direccion, p.distrito, p.referencia, p.sede_atencion, ${`to_char(p.fecha_entrega,'YYYY-MM-DD')`} AS fecha_entrega,
          p.franja_horaria, p.detalle_pedido, p.peso_kg::float AS peso_kg, p.incluye_congelados, p.estado, p.estado_pago, p.monto_calculado::float AS monto, p.id_operacion
   FROM pedidos_delivery_megamercado p LEFT JOIN usuarios u ON u.id = p.id_usuario ORDER BY p.fecha_registro DESC, p.id DESC`);
export const panelEstadoDe = (id) => uno(query(`SELECT estado_pago, ${FECHA} AS fecha_entrega FROM pedidos_delivery_megamercado WHERE id = $1`, [id]));
export const panelCrear = (codigo, d, envio) => query(`${INSERTAR}`, valores(codigo, d, 0, envio, envio, d.estado, null));
export const panelActualizar = (id, d, envio, pagado) => query(
  `UPDATE pedidos_delivery_megamercado SET nombre_contacto = $2, telefono = $3, direccion = $4, distrito = $5, referencia = $6, sede_atencion = $7,
     fecha_entrega = $8, franja_horaria = $9, detalle_pedido = $10, estado = $11,
     peso_kg = CASE WHEN $15::boolean THEN peso_kg ELSE $12::numeric END,
     incluye_congelados = CASE WHEN $15::boolean THEN incluye_congelados ELSE $13::boolean END,
     costo_delivery = CASE WHEN $15::boolean THEN costo_delivery ELSE $14::numeric END,
     total = CASE WHEN $15::boolean THEN total ELSE COALESCE(subtotal_productos,0) + $14::numeric END,
     monto_calculado = CASE WHEN $15::boolean THEN monto_calculado ELSE COALESCE(subtotal_productos,0) + $14::numeric END
   WHERE id = $1`,
  [id, d.nombre_contacto, d.telefono, d.direccion, d.distrito, d.referencia, d.sede_atencion, d.fecha_entrega, d.franja_horaria, d.detalle_pedido, d.estado, d.peso_kg, d.incluye_congelados, envio, pagado]);
export const panelEliminar = (id) => query(`DELETE FROM pedidos_delivery_megamercado WHERE id = $1 AND estado_pago <> 'pagado' RETURNING id`, [id]);

// ── Repartidor y administrador ──
export const reparto = () => query(
  `SELECT p.id, p.codigo_seguimiento, p.estado, p.id_operacion, p.direccion, p.distrito, p.franja_horaria, to_char(p.fecha_entrega,'YYYY-MM-DD') AS fecha_entrega,
          p.detalle_pedido, COALESCE(u.nombre, p.nombre_contacto) AS cliente
   FROM pedidos_delivery_megamercado p LEFT JOIN usuarios u ON u.id = p.id_usuario
   WHERE p.estado_pago = 'pagado' AND p.id_operacion IS NOT NULL ORDER BY (p.estado = 'registrado') DESC, p.fecha_pago DESC`);
export const despachar = (id) => query(`UPDATE pedidos_delivery_megamercado SET estado = 'atendido' WHERE id = $1 AND estado_pago = 'pagado' AND estado = 'registrado' RETURNING id`, [id]);
export const cobrosPorDia = (uid) => query(
  `SELECT to_char(o.fecha::date, 'DD/MM') AS dia, SUM(o.monto)::float AS total FROM operaciones o JOIN cuentas c ON c.id = o.id_cuenta
   WHERE c.id_usuario = $1 AND c.tipo = 'empresarial' AND o.tipo = 'abono' GROUP BY o.fecha::date ORDER BY o.fecha::date`, [uid]);
