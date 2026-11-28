import * as s from '../services/productoService.js';
export const listar = () => s.listar();
export const obtener = (req) => s.obtener(req.params.id);
export const crear = (req) => s.crear(req.body);
export const actualizar = (req) => s.actualizar(req.params.id, req.body);
export const eliminar = (req) => s.eliminar(req.params.id);
