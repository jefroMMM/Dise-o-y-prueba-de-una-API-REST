export const estadosPedido = ['pendiente', 'procesando', 'completado', 'cancelado'] as const;
export type EstadoPedido = (typeof estadosPedido)[number];

export interface Pedido {
  id: string;
  cliente: string;
  producto: string;
  cantidad: number;
  total: number;
  estado: EstadoPedido;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface PaginaPedidos {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  data: Pedido[];
}
