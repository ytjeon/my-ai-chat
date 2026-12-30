import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { healthRouter } from './routes/health.js';
import { settingsRouter } from './routes/settings.js';
import { chatsRouter } from './routes/chats.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '25mb' }));

app.use('/api', healthRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/chats', chatsRouter);

// Serve built frontend in production if present
if (fs.existsSync(config.frontendDistDir)) {
  app.use(express.static(config.frontendDistDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(config.frontendDistDir, 'index.html'));
  });
}

app.listen(config.port, '127.0.0.1', () => {
  console.log(`[API] Gemma 4 Chat backend listening on http://127.0.0.1:${config.port}`);
  console.log(`[API] Default Ollama endpoint: ${config.ollamaBaseUrl}`);
});
