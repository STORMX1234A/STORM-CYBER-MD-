import 'dotenv/config';
import express from 'express';

let apiServer = null;

export async function startServerAPI() {
  if (apiServer) {
    return apiServer;
  }

  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, mode: 'single-server' });
  });

  await new Promise((resolve, reject) => {
    const server = app.listen(port, '0.0.0.0', () => {
      apiServer = server;
      console.log(`[ServerAPI] Listening on port ${port}`);
      resolve();
    });

    server.once('error', reject);
  });

  return apiServer;
}
