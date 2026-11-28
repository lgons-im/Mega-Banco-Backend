import * as auth from '../services/authService.js';
export const listar = () => auth.listarClientes();
export const crear = (req) => auth.registrarCliente(req.body);
