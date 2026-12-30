import { Router } from 'express';
import { getSettings, updateSettings } from '../db.js';

export const settingsRouter = Router();

settingsRouter.get('/', (_req, res) => {
  res.json(getSettings());
});

settingsRouter.put('/', (req, res) => {
  const body = req.body as Record<string, unknown>;
  const updated = updateSettings({
    ollamaUrl: typeof body.ollamaUrl === 'string' ? body.ollamaUrl : undefined,
    defaultModel: typeof body.defaultModel === 'string' ? body.defaultModel : undefined,
    systemPrompt: typeof body.systemPrompt === 'string' ? body.systemPrompt : undefined,
    temperature: typeof body.temperature === 'number' ? body.temperature : undefined,
    topP: typeof body.topP === 'number' ? body.topP : undefined,
    enableThinking: typeof body.enableThinking === 'boolean' ? body.enableThinking : undefined,
  });
  res.json(updated);
});
