import { Router } from 'express';
import { ApiError } from '../middleware/errors.js';
import { idSchema, actualizarPedidoSchema, crearPedidoSchema, listarPedidosSchema } from '../schemas/pedido.js';
import { PedidoService } from '../services/pedido-service.js';

export function pedidosRouter(service: PedidoService) {
  const router = Router();
  router.get('/', (req, res) => res.json(service.list(listarPedidosSchema.parse(req.query))));
  router.get('/:id', (req, res) => res.json(service.get(idSchema.parse(req.params).id)));
  router.post('/', (req, res) => {
    const key = req.header('Idempotency-Key');
    if (key !== undefined && (key.trim().length < 1 || key.length > 255)) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Idempotency-Key debe tener entre 1 y 255 caracteres');
    }
    const result = service.create(crearPedidoSchema.parse(req.body), key);
    res.setHeader('Location', `/pedidos/${result.pedido.id}`);
    res.status(result.replayed ? 200 : 201).json(result.pedido);
  });
  router.patch('/:id', (req, res) => res.json(service.update(idSchema.parse(req.params).id, actualizarPedidoSchema.parse(req.body))));
  router.delete('/:id', (req, res) => res.json(service.cancel(idSchema.parse(req.params).id)));
  return router;
}
