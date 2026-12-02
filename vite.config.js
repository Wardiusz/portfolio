import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// One build, two separate HTML documents. Canonicalize directory URLs in Vite.
function tulipRedirect() {
  const middleware = (req, res, next) => {
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.pathname !== '/tulip') return next();
    res.writeHead(308, { Location: '/tulip/' + url.search });
    res.end();
  };
  return {
    name: 'tulip-directory-redirect',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}

export default defineConfig({
  base: '/',
  plugins: [tulipRedirect(), react()],
  build: {
    rollupOptions: {
      input: {
        portfolio: fileURLToPath(new URL('./index.html', import.meta.url)),
        tulip: fileURLToPath(new URL('./tulip/index.html', import.meta.url)),
      },
    },
  },
});
