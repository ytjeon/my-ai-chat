import fs from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { healthRouter } from './routes/health.js';
import { settingsRouter } from './routes/settings.js';
import { chatsRouter } from './routes/chats.js';

export interface StartServerOptions {
  port?: number;
  host?: string;
  frontendDistDir?: string;
}

export interface StartedServer {
  server: Server;
  port: number;
  url: string;
  close: () => Promise<void>;
}

export function createApp(frontendDistDir = config.frontendDistDir) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '25mb' }));

  app.use('/api', healthRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/chats', chatsRouter);

  if (fs.existsSync(frontendDistDir)) {
    app.use(express.static(frontendDistDir));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(frontendDistDir, 'index.html'));
    });
  }

  return app;
}

export function startServer(options: StartServerOptions = {}): Promise<StartedServer> {
  const port = options.port ?? config.port;
  const host = options.host ?? '127.0.0.1';
  const frontendDistDir = options.frontendDistDir ?? config.frontendDistDir;
  const app = createApp(frontendDistDir);

  return new Promise((resolve, reject) => {
    const server = app.listen(port, host, () => {
      const addr = server.address() as AddressInfo | null;
      const boundPort = addr?.port ?? port;
      const url = `http://${host}:${boundPort}`;
      console.log(`[API] Gemma 4 Chat backend listening on ${url}`);
      console.log(`[API] Default Ollama endpoint: ${config.ollamaBaseUrl}`);

      resolve({
        server,
        port: boundPort,
        url,
        close: () =>
          new Promise<void>((resClose, rejClose) => {
            server.close((err) => (err ? rejClose(err) : resClose()));
          }),
      });
    });

    server.on('error', reject);
  });
}
