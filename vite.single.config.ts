import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

function fileToDataUri(filePath: string, mime: string): string {
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

export default defineConfig({
  base: './',
  define: {
    'import.meta.env.VITE_SINGLEFILE': JSON.stringify('true'),
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'stub-pwa-register-for-singlefile',
      resolveId(id) {
        if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
        return null;
      },
      load(id) {
        if (id === '\0virtual:pwa-register') {
          return 'export function registerSW() { return () => {}; }';
        }
        return null;
      },
    },
    {
      name: 'inline-pwa-icons-for-singlefile',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          const appleIcon = fileToDataUri(
            path.resolve(import.meta.dirname, 'public/apple-touch-icon.png'),
            'image/png'
          );
          const icon192 = fileToDataUri(
            path.resolve(import.meta.dirname, 'public/pwa-192x192.png'),
            'image/png'
          );
          const iconSvg = fileToDataUri(
            path.resolve(import.meta.dirname, 'public/icon.svg'),
            'image/svg+xml'
          );
          return html
            .replace(/href="\.?\/apple-touch-icon\.png"/g, `href="${appleIcon}"`)
            .replace(/href="\.?\/pwa-192x192\.png"/g, `href="${icon192}"`)
            .replace(/href="\.?\/icon\.svg"/g, `href="${iconSvg}"`)
            .replace(/<script type="module" crossorigin>/g, '<script type="module">')
            .replace(
              '<div id="root"></div>',
              `<div id="root"></div><noscript><div style="max-width:560px;margin:32px auto;padding:20px;border:1px solid #fed7aa;background:#fff7ed;border-radius:10px;font-family:sans-serif;color:#7c2d12;line-height:1.5"><strong>Öz Isıtma Sistemleri — KombiKlavuz</strong><br/>Tüm interaktif özellikleri (müşteri kaydı, fotoğraf, PDF, garanti, anakart ve NTC ölçümleri) kullanmak için bu dosyayı <strong>Safari</strong>, <strong>Chrome</strong> veya <strong>GitHub Pages</strong> üzerinde JavaScript açık olarak açın.</div></noscript>`
            );
        },
      },
    },
    viteSingleFile({
      removeViteModuleLoader: true,
    }),
    {
      name: 'publish-singlefile-to-public',
      apply: 'build',
      closeBundle(error?: Error) {
        if (error) return;
        const built = path.resolve(import.meta.dirname, 'dist-single/index.html');
        if (!fs.existsSync(built)) return;
        const pubTarget = path.resolve(import.meta.dirname, 'public/kombiklavuz-oz-isitma.html');
        fs.copyFileSync(built, pubTarget);
        const distDir = path.resolve(import.meta.dirname, 'dist');
        if (fs.existsSync(distDir)) {
          fs.copyFileSync(built, path.resolve(distDir, 'kombiklavuz-oz-isitma.html'));
        }
      },
    },
  ],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  build: {
    outDir: 'dist-single',
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 10000,
  },
});
