// Operaciones de DINERO: cada una es UNA sola sentencia con CTE → atómica (o ocurre todo o nada)
import { query } from '../config/db.js';
import { NUMERO_CUENTA_SUPER as SUPER } from '../config/constants.js';
const uno = async (p) => (await p)[0];

// RF-17.2: cobro al cliente + abono a MegaMercado + pedido pagado, en UNA transacción
export const pagarPedido = (idPedido, idCuenta, uid) => uno(query(
  `WITH p0 AS (SELECT id, monto_calculado AS m, codigo_seguimiento AS ref FROM pedidos_delivery_megamercado
               WHERE id = $1::int AND id_usuario = $3::int AND estado_pago = 'pendiente'),
   deb AS (UPDATE cuentas c SET saldo = c.saldo - p0.m FROM p0
           WHERE c.id = $2::int AND c.id_usuario = $3::int AND c.saldo >= p0.m
             AND EXISTS (SELECT 1 FROM cuentas e WHERE e.numero = $4::text AND e.tipo = 'empresarial')
           RETURNING c.id, p0.m, p0.ref, p0.id AS id_pedido),
   op AS (INSERT INTO operaciones (id_cuenta, tipo, monto, referencia) SELECT id, 'pago', m, ref FROM deb RETURNING id),
   cr AS (UPDATE cuentas e SET saldo = e.saldo + deb.m FROM deb WHERE e.numero = $4::text AND e.tipo = 'empresarial' RETURNING e.id, deb.m, deb.ref),
   ab AS (INSERT INTO operaciones (id_cuenta, tipo, monto, referencia) SELECT id, 'abono', m, ref FROM cr RETURNING id),
   pg AS (UPDATE pedidos_delivery_megamercado p SET estado_pago = 'pagado', canal_pago = 'pasarela', fecha_pago = NOW(), id_operacion = (SELECT id FROM op)
          FROM deb WHERE p.id = deb.id_pedido RETURNING p.id)
   SELECT (SELECT id FROM op) AS id_operacion FROM deb`, [idPedido, idCuenta, uid, SUPER]));

// Despachar un ticket: mueve el saldo + registra la operación + cierra el ticket
export const confirmarTicket = (idTicket, cajera) => uno(query(
  `WITH s AS (SELECT id, id_cuenta, tipo, monto, ticket FROM solicitudes_banco WHERE id = $1::int AND estado = 'en_atencion' AND id_cajero = $2::int),
   c AS (UPDATE cuentas c SET saldo = CASE WHEN s.tipo = 'deposito' THEN c.saldo + s.monto ELSE c.saldo - s.monto END FROM s
         WHERE c.id = s.id_cuenta AND (s.tipo = 'deposito' OR c.saldo >= s.monto) RETURNING c.id, s.id AS sid, s.tipo, s.monto, s.ticket),
   op AS (INSERT INTO operaciones (id_cuenta, tipo, monto, referencia) SELECT id, tipo, monto, 'Ticket ' || ticket FROM c RETURNING id),
   sol AS (UPDATE solicitudes_banco x SET estado = 'atendida', id_operacion = (SELECT id FROM op), fecha_atencion = now() FROM c WHERE x.id = c.sid RETURNING x.id)
   SELECT (SELECT id FROM op) AS id_operacion FROM sol`, [idTicket, cajera]));

// Atención presencial (sin ticket)
export const operacionDirecta = (idCuenta, tipo, monto) => uno(query(
  `WITH c AS (UPDATE cuentas SET saldo = saldo + (CASE WHEN $2::text = 'deposito' THEN $3::numeric ELSE -$3::numeric END)
              WHERE id = $1::int AND tipo <> 'empresarial' AND ($2::text = 'deposito' OR saldo >= $3::numeric) RETURNING id)
   INSERT INTO operaciones (id_cuenta, tipo, monto, referencia) SELECT id, $2::text, $3::numeric, 'Ventanilla' FROM c RETURNING id`, [idCuenta, tipo, monto]));
