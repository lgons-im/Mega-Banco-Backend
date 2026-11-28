import { CATEGORIAS, FRANJAS, SEDES } from '../config/constants.js';
import { hoyISO } from './fechas.js';

export const limpiarPedido = (d = {}) => ({
  nombre_contacto: String(d.nombre_contacto ?? '').trim(), telefono: String(d.telefono ?? '').trim(),
  direccion: String(d.direccion ?? '').trim(), distrito: String(d.distrito ?? '').trim(),
  referencia: String(d.referencia ?? '').trim() || null, sede_atencion: d.sede_atencion, fecha_entrega: d.fecha_entrega,
  franja_horaria: d.franja_horaria, detalle_pedido: String(d.detalle_pedido ?? '').trim(),
  peso_kg: Number(d.peso_kg), incluye_congelados: Boolean(d.incluye_congelados), estado: d.estado
});

export function validarPedido(d, fechaOriginal = null) {
  const e = {};
  if (d.nombre_contacto.length < 3) e.nombre_contacto = 'Escribe el nombre de quien recibe (mínimo 3 letras).';
  if (!/^9\d{8}$/.test(d.telefono)) e.telefono = 'Celular de 9 dígitos que empiece con 9.';
  if (d.direccion.length < 5) e.direccion = 'Escribe la dirección de entrega completa.';
  if (!d.distrito) e.distrito = 'Indica el distrito.';
  if (!SEDES.includes(d.sede_atencion)) e.sede_atencion = 'Elige la sede que atenderá el pedido.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha_entrega ?? '')) e.fecha_entrega = 'Elige la fecha de entrega.';
  else if (d.fecha_entrega < hoyISO() && d.fecha_entrega !== fechaOriginal) e.fecha_entrega = 'La fecha no puede ser anterior a hoy.';
  if (!FRANJAS.includes(d.franja_horaria)) e.franja_horaria = 'Elige una franja horaria.';
  if (d.detalle_pedido.length < 5) e.detalle_pedido = 'Escribe qué productos necesitas.';
  if (!(d.peso_kg > 0 && d.peso_kg <= 100)) e.peso_kg = 'Peso entre 0.1 y 100 kg.';
  return e;
}

export function validarProducto(b = {}) {
  const e = {}, precio = Number(b.precio), antes = b.antes === null || b.antes === '' || b.antes === undefined ? null : Number(b.antes);
  const p = { nombre: String(b.nombre ?? '').trim(), presentacion: String(b.presentacion ?? '').trim(), categoria: b.categoria, precio, antes, img: String(b.img ?? '').trim() || null };
  if (p.nombre.length < 3) e.nombre = 'El nombre necesita al menos 3 letras.';
  if (!p.presentacion) e.presentacion = 'Indica la presentación (ej. Bolsa 5 kg).';
  if (!CATEGORIAS.includes(p.categoria)) e.categoria = 'Categoría no válida.';
  if (!(precio > 0 && precio <= 9999)) e.precio = 'El precio debe estar entre 0.01 y 9999.';
  if (antes !== null && !(antes > precio)) e.antes = 'El precio anterior debe ser mayor al actual.';
  if (p.img && !/^https?:\/\//.test(p.img)) e.img = 'La imagen debe ser una URL http(s).';
  return { p, e };
}
