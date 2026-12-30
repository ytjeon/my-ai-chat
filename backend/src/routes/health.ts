import { Router } from 'express';
import { checkOllamaHealth, listOllamaModels } from '../ollama.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  const ollama = await checkOllamaHealth();
  res.json({
    server: 'ok',
    ollama,
  });
});

healthRouter.get('/models', async (_req, res) => {
  const result = await listOllamaModels();
  res.json(result);
});
