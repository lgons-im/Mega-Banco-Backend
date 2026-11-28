import { Router } from 'express';
import { manejar } from '../utils/manejar.js';
import { requiere } from '../middlewares/auth.js';
import * as c from '../controllers/productoController.js';
export const productos = Router();
const personal = requiere(['megamercado', 'administrador', 'empleado']);
productos.get('/', manejar(c.listar));          // público: lo usa el catálogo
productos.get('/:id', manejar(c.obtener));
productos.post('/', personal, manejar(c.crear, 201));
productos.put('/:id', personal, manejar(c.actualizar));
productos.delete('/:id', personal, manejar(c.eliminar));
