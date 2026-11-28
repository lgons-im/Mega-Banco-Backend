import { Router } from 'express';
import { manejar } from '../utils/manejar.js';
import { requiere } from '../middlewares/auth.js';
import * as c from '../controllers/clienteController.js';
export const clientes = Router();
clientes.get('/', requiere(['megamercado', 'administrador', 'empleado']), manejar(c.listar));   // solo personal
clientes.post('/', manejar(c.crear, 201));                                                       // alta pública de cliente
