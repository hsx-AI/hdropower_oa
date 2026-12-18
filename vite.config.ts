import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';
import react from '@vitejs/plugin-react';
import stylex from '@stylexjs/rollup-plugin';

function stylexForApp(): Plugin {
  const plugin = stylex({
    dev: process.env.NODE_ENV !== 'production',
    runtimeInjection: true,
    unstable_moduleResolution: { type: 'commonJS', rootDir: process.cwd() },
  });
  const transform = plugin.transform;
  if (typeof transform !== 'function') return plugin;
  return {
    ...plugin,
    transform(code, id) {
      const file = id.split('?')[0] ?? id;
      if (file.includes('node_modules') || !/\.[cm]?[jt]sx?$/.test(file)) return null;
      return transform.call(this, code, id);
    },
  };
}

export default defineConfig({
  plugins: [vue(), react({ include: /\.(jsx|tsx)$/ }), stylexForApp()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (proxyReq, req) => {
            // Keep the browser Host so API CSRF origin checks still pass via Vite.
            if (req.headers.host) {
              proxyReq.setHeader('x-forwarded-host', String(req.headers.host));
            }
          });
        },
      },
    },
  },
  preview: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (proxyReq, req) => {
            if (req.headers.host) {
              proxyReq.setHeader('x-forwarded-host', String(req.headers.host));
            }
          });
        },
      },
    },
  },
});
