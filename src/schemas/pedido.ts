import { z } from 'zod';
import { estadosPedido } from '../types/pedido.js';

const texto = z.string().trim().min(1).max(120);
const enteroPositivo = z.number().int().positive();
const numeroPositivo = z.number().positive();

export const idSchema = z.object({ id: z.string().uuid() }).strict();

export const crearPedidoSchema = z.object({
  cliente: texto,
  producto: texto,
  cantidad: enteroPositivo,
  total: numeroPositivo.optional()
}).strict();

export const actualizarPedidoSchema = z.object({
  cliente: texto.optional(),
  producto: texto.optional(),
  cantidad: enteroPositivo.optional(),
  total: numeroPositivo.optional(),
  estado: z.enum(estadosPedido).optional()
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'Debe enviar al menos un campo para actualizar'
});

const queryNumber = (defaultValue: number) => z.preprocess(
  (value) => value === undefined ? defaultValue : Number(value),
  z.number().int().positive()
);

export const listarPedidosSchema = z.object({
  estado: z.enum(estadosPedido).optional(),
  cliente: z.string().trim().min(1).max(120).optional(),
  sort: z.enum(['fechaCreacion', 'total']).default('fechaCreacion'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: queryNumber(1),
  limit: queryNumber(10).pipe(z.number().max(100))
}).strict();
