import * as usuarios from '../repositories/usuarioRepository.js';
import { firmar } from '../middlewares/auth.js';
import { AppError } from '../utils/AppError.js';

export async function login({ correo, contrasena } = {}) {
  const c = String(correo ?? '').trim().toLowerCase(), clave = String(contrasena ?? '');
  if (!c || !clave) throw new AppError(400, 'Ingresa tu correo y tu contraseña.');
  const u = await usuarios.buscarPorCredenciales(c, clave);
  if (!u) throw new AppError(401, 'Correo o contraseña incorrectos.');
  return { token: firmar(u.id), usuario: u, roles: await usuarios.rolesDe(u.id) };
}

// Alta de cliente (usada por /clientes y /auth/registro): valida y crea usuario + roles de ambos módulos
export async function registrarCliente({ nombre, correo, contrasena } = {}) {
  const n = String(nombre ?? '').trim(), c = String(correo ?? '').trim().toLowerCase(), clave = String(contrasena ?? '');
  if (n.length < 3) throw new AppError(400, 'Escribe tu nombre completo.');
  if (!/^\S+@\S+\.\S+$/.test(c)) throw new AppError(400, 'Correo no válido.');
  if (clave.length < 4) throw new AppError(400, 'La contraseña debe tener al menos 4 caracteres.');
  try { return await usuarios.crearCliente(n, c, clave); }
  catch (e) { if (e.code === '23505') throw new AppError(409, 'Ese correo ya tiene cuenta. Inicia sesión.'); throw e; }
}
export const listarClientes = () => usuarios.listarClientes();
