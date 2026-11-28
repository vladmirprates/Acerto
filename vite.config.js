import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function montarCsp(urlSupabase) {
  // conexão liberada só para o projeto Supabase configurado (API e tempo real)
  const conexoes = ["'self'"]
  if (urlSupabase) {
    const { host } = new URL(urlSupabase)
    conexoes.push(`https://${host}`, `wss://${host}`)
  }
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${conexoes.join(' ')}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ') + ';'
}

// só no build: o modo dev do Vite injeta estilos inline, que esta política bloquearia
function politicaDeSeguranca(csp) {
  return {
    name: 'politica-de-seguranca',
    apply: 'build',
    transformIndexHtml() {
      return [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
      ]
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), politicaDeSeguranca(montarCsp(env.VITE_SUPABASE_URL))],
    base: './',
    build: {
      sourcemap: false,
      rolldownOptions: {
        output: {
          // bibliotecas em arquivos próprios: mudam pouco e ficam em cache
          codeSplitting: {
            groups: [
              { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            ],
          },
        },
      },
    },
  }
})
