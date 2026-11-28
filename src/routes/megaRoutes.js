import { Router } from 'express';
import { manejar as m } from '../utils/manejar.js';
import { requiere } from '../middlewares/auth.js';
import * as c from '../controllers/megaController.js';
export const mega = Router();
const CLI = requiere(['megamercado', 'cliente']), PANEL = requiere(['megamercado', 'administrador', 'empleado']);

mega.get('/pedidos', CLI, m(c.mios));
mega.get('/pedidos/ultimo', CLI, m(c.ultimo));
mega.post('/pedidos', CLI, m(c.crear, 201));
mega.get('/pedidos/:id', CLI, m(c.obtener));
mega.put('/pedidos/:id', CLI, m(c.actualizar));
mega.delete('/pedidos/:id', CLI, m(c.cancelar));
mega.get('/pedidos/:id/boleta', CLI, m(c.boleta));

mega.get('/panel/pedidos', PANEL, m(c.panelListar));
mega.post('/panel/pedidos', PANEL, m(c.panelCrear, 201));
mega.put('/panel/pedidos/:id', PANEL, m(c.panelActualizar));
mega.delete('/panel/pedidos/:id', PANEL, m(c.panelEliminar));

mega.get('/reparto', requiere(['megamercado', 'empleado']), m(c.reparto));
mega.post('/reparto/:id/despachar', requiere(['megamercado', 'empleado']), m(c.despachar));
mega.get('/cobros', requiere(['megamercado', 'administrador']), m(c.cobros));
