import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parsePost } from './blog/src/posts.js';

// One build, separate HTML documents. Canonicalize directory URLs in Vite.
function directoryRedirect() {
  const middleware = (req, res, next) => {
    const url = new URL(req.url || '/', 'http://localhost');
    if (!['/tulip', '/blog'].includes(url.pathname)) return next();
    res.writeHead(308, { Location: url.pathname + '/' + url.search });
    res.end();
  };
  return {
    name: 'subpage-directory-redirect',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}

function validateBlogPosts() {
  return {
    name: 'validate-blog-posts',
    apply: 'build',
    buildStart() {
      const directory = fileURLToPath(new URL('./blog/posts/', import.meta.url));
      for (const name of readdirSync(directory)) {
        if (!name.endsWith('.md')) continue;
        const post = parsePost(name, readFileSync(join(directory, name), 'utf8'));
        if (post.cover && !existsSync(fileURLToPath(new URL('./public' + post.cover, import.meta.url)))) {
          this.error(`${name}: cover image not found: ${post.cover}`);
        }
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: '/',
  plugins: [directoryRedirect(), validateBlogPosts(), react()],
  build: {
    rollupOptions: {
      input: {
        portfolio: fileURLToPath(new URL('./index.html', import.meta.url)),
        blog: fileURLToPath(new URL('./blog/index.html', import.meta.url)),
        ...(mode !== 'portfolio-only' ? {
          tulip: fileURLToPath(new URL('./tulip/index.html', import.meta.url)),
        } : {}),
      },
    },
  },
}));
