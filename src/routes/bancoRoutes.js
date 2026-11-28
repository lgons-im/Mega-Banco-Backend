import { Router } from 'express';
import { manejar as m } from '../utils/manejar.js';
import { requiere } from '../middlewares/auth.js';
import * as c from '../controllers/bancoController.js';
export const banco = Router();
const CLI = requiere(['banco', 'cliente']), CAJERA = requiere(['banco', 'empleado']);

banco.get('/cuentas', CLI, m(c.misCuentas));
banco.post('/cuentas', CLI, m(c.abrirCuenta, 201));
banco.get('/cuentas/:id', CLI, m(c.cuenta));
banco.patch('/cuentas/:id', CLI, m(c.cambiarTipo));
banco.get('/cuentas/:id/movimientos', CLI, m(c.movimientos));
banco.get('/cuenta-empresa', requiere(['banco', 'cliente'], ['megamercado', 'administrador']), m(c.cuentaEmpresa));

banco.get('/solicitudes', CLI, m(c.misSolicitudes));
banco.post('/solicitudes', CLI, m(c.pedirTicket, 201));
banco.post('/solicitudes/:id/cancelar', CLI, m(c.cancelarTicket));

banco.get('/pasarela/:idPedido', CLI, m(c.resumenPasarela));
banco.post('/pasarela/:idPedido/pagar', CLI, m(c.pagarPedido));

banco.get('/ventanilla/cola', CAJERA, m(c.cola));
banco.post('/ventanilla/solicitudes/:id/atender', CAJERA, m(c.atender));
banco.post('/ventanilla/solicitudes/:id/liberar', CAJERA, m(c.liberar));
banco.post('/ventanilla/solicitudes/:id/confirmar', CAJERA, m(c.despachar));
banco.post('/ventanilla/solicitudes/:id/rechazar', CAJERA, m(c.rechazar));
banco.get('/ventanilla/cuenta', CAJERA, m(c.buscarCuenta));
banco.post('/ventanilla/operacion', CAJERA, m(c.operacionDirecta));
banco.get('/ventanilla/recientes', CAJERA, m(c.recientes));

banco.get('/panel/cuentas', CAJERA, m(c.panelCuentas));
banco.get('/panel/clientes', CAJERA, m(c.panelClientes));
banco.post('/panel/cuentas', CAJERA, m(c.panelCrear, 201));
banco.patch('/panel/cuentas/:id', CAJERA, m(c.panelTipo));
banco.delete('/panel/cuentas/:id', CAJERA, m(c.panelEliminar));
