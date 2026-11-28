// Repositorio = SOLO SQL. Sin reglas de negocio ni req/res.
import { query } from '../config/db.js';
const uno = async (p) => (await p)[0];

export const buscarPorCredenciales = (correo, clave) => uno(query('SELECT id, nombre, turno, dni FROM usuarios WHERE correo = $1 AND contrasena = $2', [correo, clave]));
export const buscarPorId = (id) => uno(query('SELECT id, nombre, turno, dni FROM usuarios WHERE id = $1', [id]));
export const rolesDe = (id) => query('SELECT modulo, rol FROM usuario_rol WHERE id_usuario = $1', [id]);
export const guardarDni = (id, dni) => query('UPDATE usuarios SET dni = $1 WHERE id = $2', [dni, id]);

export const crearCliente = (nombre, correo, clave) => uno(query(
  `WITH u AS (INSERT INTO usuarios (nombre, correo, contrasena) VALUES ($1::text, $2::text, $3::text) RETURNING id, nombre, correo),
        r AS (INSERT INTO usuario_rol (id_usuario, modulo, rol)
              SELECT id, 'megamercado', 'cliente' FROM u UNION ALL SELECT id, 'banco', 'cliente' FROM u)
   SELECT id, nombre, correo FROM u`, [nombre, correo, clave]));

export const listarClientes = () => query(
  `SELECT u.id, u.nombre, u.correo, u.dni FROM usuarios u
   JOIN usuario_rol r ON r.id_usuario = u.id AND r.modulo = 'megamercado' AND r.rol = 'cliente' ORDER BY u.id DESC`);
export const clientesDelBanco = () => query(
  `SELECT u.id, u.nombre FROM usuarios u JOIN usuario_rol r ON r.id_usuario = u.id AND r.modulo = 'banco' AND r.rol = 'cliente' ORDER BY u.nombre`);
