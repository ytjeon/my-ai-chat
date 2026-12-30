import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
  port: Number(process.env.PORT ?? 3001),
  ollamaBaseUrl: (process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434').replace(/\/+$/, ''),
  defaultModel: process.env.DEFAULT_MODEL ?? 'gemma4',
  dbPath: process.env.DB_PATH ?? path.resolve(__dirname, '../data/chat.db'),
  frontendDistDir:
    process.env.FRONTEND_DIST_DIR ?? path.resolve(__dirname, '../../frontend/dist'),
};
