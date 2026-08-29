import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { PedidoService } from '../src/services/pedido-service.js';

const pedido = { cliente: 'Juan Pérez', producto: 'Laptop', cantidad: 1, total: 1200 };

describe('API de pedidos', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => { app = createApp(new PedidoService()); });

  it('crea un pedido y envía 201 con Location', async () => {
    const response = await request(app).post('/pedidos').send(pedido).expect(201);
    expect(response.headers.location).toBe(`/pedidos/${response.body.id}`);
    expect(response.body).toMatchObject({ ...pedido, estado: 'pendiente' });
  });

  it('rechaza cuerpos inválidos', async () => {
    const response = await request(app).post('/pedidos').send({ cliente: '', cantidad: 0 }).expect(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('consulta un pedido y devuelve 404 si no existe', async () => {
    const created = await request(app).post('/pedidos').send(pedido);
    await request(app).get(`/pedidos/${created.body.id}`).expect(200);
    const response = await request(app).get('/pedidos/0b9990d4-467e-4a1a-8ef7-7864bc0d289c').expect(404);
    expect(response.body.error.code).toBe('PEDIDO_NOT_FOUND');
  });

  it('filtra, ordena y pagina pedidos', async () => {
    await request(app).post('/pedidos').send({ ...pedido, cliente: 'Ana', total: 80 });
    await request(app).post('/pedidos').send({ ...pedido, cliente: 'Ana María', total: 20 });
    await request(app).post('/pedidos').send({ ...pedido, cliente: 'Luis', total: 200 });
    const response = await request(app).get('/pedidos?cliente=ana&sort=total&order=asc&page=1&limit=1').expect(200);
    expect(response.body).toMatchObject({ page: 1, limit: 1, total: 2, totalPages: 2 });
    expect(response.body.data[0]).toMatchObject({ cliente: 'Ana María', total: 20 });
  });

  it('actualiza y cancela lógicamente un pedido', async () => {
    const created = await request(app).post('/pedidos').send(pedido);
    await request(app).patch(`/pedidos/${created.body.id}`).send({ estado: 'procesando' }).expect(200).expect(({ body }) => expect(body.estado).toBe('procesando'));
    await request(app).delete(`/pedidos/${created.body.id}`).expect(200).expect(({ body }) => expect(body.estado).toBe('cancelado'));
    await request(app).patch(`/pedidos/${created.body.id}`).send({ cliente: 'Otro' }).expect(409);
  });

  it('repite la respuesta original para misma clave y mismos datos sin duplicar', async () => {
    const first = await request(app).post('/pedidos').set('Idempotency-Key', 'mismo-pedido').send(pedido).expect(201);
    const second = await request(app).post('/pedidos').set('Idempotency-Key', 'mismo-pedido').send(pedido).expect(200);
    expect(second.body.id).toBe(first.body.id);
    const list = await request(app).get('/pedidos').expect(200);
    expect(list.body.total).toBe(1);
  });

  it('devuelve 409 para misma clave y datos distintos', async () => {
    await request(app).post('/pedidos').set('Idempotency-Key', 'clave-repetida').send(pedido).expect(201);
    const response = await request(app).post('/pedidos').set('Idempotency-Key', 'clave-repetida').send({ ...pedido, producto: 'Mouse' }).expect(409);
    expect(response.body.error.code).toBe('IDEMPOTENCY_KEY_CONFLICT');
  });

  it('crea recursos distintos con claves de idempotencia diferentes', async () => {
    const first = await request(app).post('/pedidos').set('Idempotency-Key', 'clave-a').send(pedido).expect(201);
    const second = await request(app).post('/pedidos').set('Idempotency-Key', 'clave-b').send(pedido).expect(201);
    expect(second.body.id).not.toBe(first.body.id);
    const list = await request(app).get('/pedidos').expect(200);
    expect(list.body.total).toBe(2);
  });
});
