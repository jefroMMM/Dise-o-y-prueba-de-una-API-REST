import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import { pedidosRouter } from './routes/pedidos.js';
import { PedidoService } from './services/pedido-service.js';

export function createApp(service = new PedidoService()) {
  const app = express();
  app.use(express.json());
  app.use('/pedidos', pedidosRouter(service));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
