import { startServer } from './server.js';

startServer().catch((err) => {
  console.error('[API] Failed to start server:', err);
  process.exit(1);
});
