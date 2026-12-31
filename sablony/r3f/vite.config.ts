import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Stránka z Atelieru bere hotový překlad dist/app.js a knihovny z import mapy. Vite si obojí udělá sám ze src/ a node_modules. */
const atelier: Plugin = { name: 'atelier', transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '').replace('./dist/app.js', '/src/main.tsx') } };

export default defineConfig({ plugins: [atelier, react()], base: './', build: { outDir: 'vite-dist', chunkSizeWarningLimit: 2000 } });
