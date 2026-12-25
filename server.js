import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers that keep the app self-contained and private by default.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'BuildLego',
    service: 'buildlego-web',
    storage: 'browser-local',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/meta', (_req, res) => {
  res.json({
    name: 'BuildLego',
    tagline: 'Build it your way in 3D',
    sampleDisclosure:
      'All brick shapes, sets, and minifigure parts in this app are original sample assets and are not official LEGO products or licensed LEGO models.',
    privacy:
      'Creations, minifigures, and portraits are stored only in this browser. Uploaded portraits are processed locally and never sent to the server.',
  });
});

const dist = path.join(__dirname, 'dist');
app.use(
  express.static(dist, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (/\.[a-zA-Z0-9]+$/.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
    },
  }),
);

app.get(/^(?!\/api\/).*/, (_req, res) => {
  res.sendFile(path.join(dist, 'index.html'));
});

app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'Not found' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`BuildLego server listening on http://0.0.0.0:${PORT}`);
});
