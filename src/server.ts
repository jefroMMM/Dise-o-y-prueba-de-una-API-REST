import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
createApp().listen(port, () => {
  console.log(`API de pedidos disponible en http://localhost:${port}`);
});
