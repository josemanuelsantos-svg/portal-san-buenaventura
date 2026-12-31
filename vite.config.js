import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function localVercelApiPlugin() {
  const attach = (server) => {
    server.middlewares.use('/api/calendar/widgets', async (req, res) => {
      const { default: handler } = await import('./api/calendar/widgets.js');
      const wrappedRes = {
        setHeader: (k, v) => res.setHeader(k, v),
        status: (code) => {
          res.statusCode = code;
          return wrappedRes;
        },
        end: (body = '') => res.end(body),
        json: (obj) => {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(obj));
        },
      };
      await handler(req, wrappedRes);
    });
  };
  return {
    name: 'local-vercel-api',
    configureServer: attach,
    configurePreviewServer: attach,
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), localVercelApiPlugin()],
  server: {
    port: 3000,
    open: false
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('/src/data/schoolSchedules') || id.includes('/src/data/duaPrompts')) {
            return 'data-school';
          }
        }
      }
    }
  }
})
