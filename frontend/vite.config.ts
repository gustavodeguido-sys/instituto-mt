import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA: permite "instalar" o sistema no Chrome/Edge como um app de computador
    // (ícone na área de trabalho, janela própria). O plugin gera, no build:
    // - manifest.webmanifest: nome, ícones e cores do app instalado;
    // - sw.js (service worker): guarda a "casca" do app (HTML, JS, CSS, fontes,
    //   ícones) para abrir rápido. Em `npm run dev` ele fica desligado.
    VitePWA({
      // 'prompt': uma versão nova não entra sozinha no meio do uso (poderia perder
      // um formulário preenchido); o AvisoAtualizacao pergunta antes de recarregar.
      registerType: 'prompt',
      // O registro do service worker é feito pelo AvisoAtualizacao (useRegisterSW).
      injectRegister: false,
      manifest: {
        name: 'Instituto Mais Transplantes — Gestão',
        short_name: 'IMT Gestão',
        description: 'Painel administrativo da casa de apoio do Instituto Mais Transplantes',
        lang: 'pt-BR',
        // Abre direto no Resumo; sem sessão, o AppLayout manda para o login.
        start_url: '/resumo',
        scope: '/',
        display: 'standalone',
        // Cor da barra de título da janela do app instalado (verde-água do login).
        theme_color: '#0bb8a9',
        background_color: '#05524b',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Só arquivos do próprio front entram no cache.
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        // Fontes de alfabetos que o sistema não usa (grego, cirílico, vietnamita): o
        // navegador só as baixaria se aparecesse um texto nesses alfabetos.
        globIgnores: ['**/*-{greek,greek-ext,cyrillic,cyrillic-ext,vietnamese}-*.woff2'],
        // SPA: qualquer navegação (/hospedes, /usuarios…) recebe o index.html do
        // cache e o React Router resolve a rota. Exceto as rotas do backend.
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/swagger-ui/, /^\/v3\/api-docs/],
        // IMPORTANTE: não há "runtimeCaching" para /api, de propósito. As respostas da
        // API têm dados de saúde dos pacientes (LGPD) e NUNCA devem ficar guardadas no
        // computador, que pode ser compartilhado. Sem regra, o service worker não toca
        // nessas requisições: elas vão sempre direto ao servidor.
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { proxy: { '/api': 'http://localhost:8080' } },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
