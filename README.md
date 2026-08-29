# API REST de pedidos

Proyecto académico de una API REST en TypeScript para gestionar pedidos. Usa Express, Zod y almacenamiento exclusivamente en memoria; al reiniciar el proceso se vacían tanto los pedidos como las claves de idempotencia.

## Requisitos e instalación

Se necesita Node.js 20 o superior y npm. No requiere variables privadas ni base de datos.

```bash
npm install
npm run dev
```

La API queda disponible en `http://localhost:3000`. Para compilar y probar:

```bash
npm run build
npm test
```

## Estructura

`src/routes` define las URI; `src/schemas` concentra validación Zod; `src/services` conserva reglas de negocio y memoria; `src/middleware` da forma uniforme a los errores; `tests` cubre los flujos principales. El contrato está en `openapi.yaml` y las peticiones reproducibles en `requests/demo.http`.

## Endpoints

| Método | Ruta | Resultado |
| --- | --- | --- |
| GET | `/pedidos` | Lista paginada y filtrable. |
| POST | `/pedidos` | Crea un pedido; acepta `Idempotency-Key`. |
| GET | `/pedidos/:id` | Consulta uno. |
| PATCH | `/pedidos/:id` | Actualización parcial. |
| DELETE | `/pedidos/:id` | Cancelación lógica: conserva el recurso y cambia su estado a `cancelado`. |

`DELETE` expresa la retirada del pedido de su ciclo operativo, sin perder el registro requerido para trazabilidad. Un pedido cancelado no se puede volver a modificar ni cancelar.

## Consulta de colección

Filtros: `estado` (`pendiente`, `procesando`, `completado`, `cancelado`) y `cliente` (coincidencia parcial, sin distinguir mayúsculas). Ordenamiento: `sort=fechaCreacion|total`, `order=asc|desc`. Paginación: `page` (por defecto 1) y `limit` (por defecto 10, máximo 100).

Ejemplo: `GET /pedidos?estado=pendiente&cliente=Juan&sort=total&order=desc&page=1&limit=5`.

La respuesta incluye `page`, `limit`, `total`, `totalPages` y `data`.

## Validación y errores

Se validan UUID de ruta, parámetros de consulta, cuerpos JSON, campos requeridos, textos, números positivos, estados y claves de idempotencia. Los datos semánticamente inválidos devuelven `422`; JSON mal formado devuelve `400`; un recurso ausente devuelve `404`; conflictos de estado o de clave devuelven `409`.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Los datos enviados no son válidos",
    "details": [{ "path": "cantidad", "message": "Number must be greater than 0" }]
  }
}
```

## Idempotencia de POST

`POST /pedidos` acepta `Idempotency-Key`. La memoria registra la clave, una huella SHA-256 del cuerpo normalizado y el pedido original.

1. Misma clave y mismos datos: el primer envío da `201`; el reintento da `200` con exactamente el pedido original, incluido el mismo `id` y `Location`.
2. Misma clave y datos diferentes: da `409 IDEMPOTENCY_KEY_CONFLICT` y no crea nada.
3. Claves diferentes con datos iguales: son intentos separados y ambos devuelven `201` con recursos distintos.

## Demostración y contrato

Inicie la API con `npm run dev`, ejecute las secciones en orden de `requests/demo.http` y copie el identificador creado en `@id` para las solicitudes individuales. `openapi.yaml` sigue OpenAPI 3.2 y documenta solo estos endpoints, parámetros, respuestas y esquemas.
