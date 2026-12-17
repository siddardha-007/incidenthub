import app from './src/app.js';
import { config } from './src/config/env.js';
import { connectDB, disconnectDB } from './src/config/db.js';

async function start() {
  try {
    await connectDB();

    const server = app.listen(config.port, () => {
      console.log(`IncidentHub API running on http://localhost:${config.port} (${config.nodeEnv})`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Shutting down...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
  process.exit(1);
});

start();