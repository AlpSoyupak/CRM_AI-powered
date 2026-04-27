import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { config } from './config';
import { prisma } from './lib/prisma';
import authRoutes from './routes/auth';
import projectRoutes from './routes/projects';
import clientRoutes from './routes/clients';
import transcriptRoutes from './routes/transcripts';
import reportRoutes from './routes/reports';

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/transcripts', transcriptRoutes);
app.use('/api/reports', reportRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/config', (_req, res) => {
  res.json({ aiProvider: config.aiProvider });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

async function start() {
  await prisma.$connect();
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`Server listening on :${config.port} [${config.nodeEnv}]`);
  });
}

start().catch((err) => {
  console.error('Startup error:', err);
  process.exit(1);
});
