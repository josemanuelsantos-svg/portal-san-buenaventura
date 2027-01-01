import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function wrapRes(res) {
  const wrapped = {
    setHeader: (k, v) => res.setHeader(k, v),
    status: (code) => {
      res.statusCode = code;
      return wrapped;
    },
    end: (body = '') => res.end(body),
    json: (obj) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(obj));
    },
  };
  return wrapped;
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    if (req.body) return resolve(req.body);
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function localVercelApiPlugin() {
  const attach = (server) => {
    server.middlewares.use('/api/calendar/widgets', async (req, res) => {
      const { default: handler } = await import('./api/calendar/widgets.js');
      await handler(req, wrapRes(res));
    });
    server.middlewares.use('/api/workspace/day', async (req, res) => {
      req.body = await readJsonBody(req);
      const { default: handler } = await import('./api/workspace/day.js');
      await handler(req, wrapRes(res));
    });
    server.middlewares.use('/api/workspace/search', async (req, res) => {
      req.body = await readJsonBody(req);
      const { default: handler } = await import('./api/workspace/search.js');
      await handler(req, wrapRes(res));
    });
  };
  return {
    name: 'local-vercel-api',
    configureServer: attach,
    configurePreviewServer: attach,
  };
}

export default defineConfig({
  plugins: [react(), localVercelApiPlugin()],
  server: {
    port: 3000,
    open: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/@supabase')) {
            return 'vendor-supabase';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('/src/data/schoolSchedules') || id.includes('/src/data/duaPrompts')) {
            return 'data-school';
          }
          if (id.includes('/src/widgets/')) {
            return 'os-widgets';
          }
        },
      },
    },
  },
});
