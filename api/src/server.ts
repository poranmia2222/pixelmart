import app from './app.js'
import connectDB from './config/db.js';
import env from './config/env.js';

let connectionPromise: Promise<void> | null = null;

const ensureDatabase = (): Promise<void> => {
  if (!connectionPromise) {
    connectionPromise = connectDB().catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }
  return connectionPromise;
};

const startServer = async (): Promise<void> => {
  try {
    await ensureDatabase();
    app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error('Application startup failed:', error);
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  void startServer();
}

export default async function handler(
  req: Parameters<typeof app>[0],
  res: Parameters<typeof app>[1]
) {
  await ensureDatabase();
  return app(req, res);
}