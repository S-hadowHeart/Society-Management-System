const app = require('./app');
const env = require('./config/env');
const prisma = require('./config/db');

const server = app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
  // eslint-disable-next-line no-console
  console.log(`API docs available at ${env.appUrl}/api-docs`);
});

function shutdown(signal) {
  return async () => {
    // eslint-disable-next-line no-console
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      // eslint-disable-next-line no-console
      console.log('Server closed. Database connection released.');
      process.exit(0);
    });

    // Force-exit if graceful shutdown takes too long
    setTimeout(() => process.exit(1), 10000).unref();
  };
}

process.on('SIGINT', shutdown('SIGINT'));
process.on('SIGTERM', shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  // eslint-disable-next-line no-console
  console.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  // eslint-disable-next-line no-console
  console.error('Uncaught Exception:', err);
  process.exit(1);
});
