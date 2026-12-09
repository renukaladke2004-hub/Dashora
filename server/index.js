import { createServer } from 'node:http';
import { createApp } from './app.js';

const { app, close } = createApp();
const port = Number(process.env.PORT ?? (process.env.NODE_ENV === 'production' ? 3000 : 3001));
const host = process.env.HOST ?? '127.0.0.1';
const server = createServer(app);

server.listen(port, host, () => {
  console.log(`DASHORA API listening on http://${host}:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      close();
      process.exit(0);
    });
  });
}
