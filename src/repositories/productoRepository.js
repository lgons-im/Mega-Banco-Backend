import { query } from '../config/db.js';
const COLS = 'id, nombre, presentacion, categoria, precio::float AS precio, antes::float AS antes, img';
const uno = async (p) => (await p)[0];

export const listar = () => query(`SELECT ${COLS} FROM productos ORDER BY id`);
export const porId = (id) => uno(query(`SELECT ${COLS} FROM productos WHERE id = $1`, [id]));
export const porIds = (ids) => query(`SELECT ${COLS} FROM productos WHERE id = ANY($1::int[])`, [ids]);
export const crear = (p) => uno(query(
  `INSERT INTO productos (nombre, presentacion, categoria, precio, antes, img) VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLS}`,
  [p.nombre, p.presentacion, p.categoria, p.precio, p.antes, p.img]));
export const actualizar = (id, p) => uno(query(
  `UPDATE productos SET nombre = $2, presentacion = $3, categoria = $4, precio = $5, antes = $6, img = $7 WHERE id = $1 RETURNING ${COLS}`,
  [id, p.nombre, p.presentacion, p.categoria, p.precio, p.antes, p.img]));
export const eliminar = (id) => uno(query('DELETE FROM productos WHERE id = $1 RETURNING id', [id]));
