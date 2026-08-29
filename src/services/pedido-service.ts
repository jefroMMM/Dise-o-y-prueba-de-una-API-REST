import { createHash, randomUUID } from 'node:crypto';
import type { z } from 'zod';
import { ApiError } from '../middleware/errors.js';
import type { actualizarPedidoSchema, crearPedidoSchema, listarPedidosSchema } from '../schemas/pedido.js';
import type { PaginaPedidos, Pedido } from '../types/pedido.js';

type CrearPedido = z.infer<typeof crearPedidoSchema>;
type ActualizarPedido = z.infer<typeof actualizarPedidoSchema>;
type ListarPedidos = z.infer<typeof listarPedidosSchema>;

interface IdempotencyRecord { fingerprint: string; pedido: Pedido; }

export class PedidoService {
  private pedidos = new Map<string, Pedido>();
  private idempotency = new Map<string, IdempotencyRecord>();

  create(input: CrearPedido, key?: string): { pedido: Pedido; replayed: boolean } {
    const normalized = { ...input, total: input.total ?? input.cantidad };
    const fingerprint = createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
    if (key) {
      const previous = this.idempotency.get(key);
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new ApiError(409, 'IDEMPOTENCY_KEY_CONFLICT', 'La clave de idempotencia ya se usó con datos diferentes');
        return { pedido: previous.pedido, replayed: true };
      }
    }
    const now = new Date().toISOString();
    const pedido: Pedido = { id: randomUUID(), ...normalized, estado: 'pendiente', fechaCreacion: now, fechaActualizacion: now };
    this.pedidos.set(pedido.id, pedido);
    if (key) this.idempotency.set(key, { fingerprint, pedido });
    return { pedido, replayed: false };
  }

  list(query: ListarPedidos): PaginaPedidos {
    let values = [...this.pedidos.values()];
    if (query.estado) values = values.filter((pedido) => pedido.estado === query.estado);
    if (query.cliente) {
      const client = query.cliente.toLocaleLowerCase();
      values = values.filter((pedido) => pedido.cliente.toLocaleLowerCase().includes(client));
    }
    values.sort((a, b) => {
      const comparison = query.sort === 'total' ? a.total - b.total : a.fechaCreacion.localeCompare(b.fechaCreacion);
      return query.order === 'asc' ? comparison : -comparison;
    });
    const total = values.length;
    const totalPages = Math.ceil(total / query.limit);
    return { page: query.page, limit: query.limit, total, totalPages, data: values.slice((query.page - 1) * query.limit, query.page * query.limit) };
  }

  get(id: string): Pedido {
    const pedido = this.pedidos.get(id);
    if (!pedido) throw new ApiError(404, 'PEDIDO_NOT_FOUND', 'El pedido no existe');
    return pedido;
  }

  update(id: string, changes: ActualizarPedido): Pedido {
    const previous = this.get(id);
    if (previous.estado === 'cancelado') throw new ApiError(409, 'PEDIDO_CANCELLED', 'No se puede modificar un pedido cancelado');
    const pedido = { ...previous, ...changes, fechaActualizacion: new Date().toISOString() };
    this.pedidos.set(id, pedido);
    return pedido;
  }

  cancel(id: string): Pedido {
    const previous = this.get(id);
    if (previous.estado === 'cancelado') throw new ApiError(409, 'PEDIDO_ALREADY_CANCELLED', 'El pedido ya está cancelado');
    const pedido = { ...previous, estado: 'cancelado' as const, fechaActualizacion: new Date().toISOString() };
    this.pedidos.set(id, pedido);
    return pedido;
  }
}
