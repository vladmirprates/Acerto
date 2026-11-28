// Tenta burlar as regras do banco com a chave pública, como faria alguém de fora.
// Uso: npm run verificar:seguranca (precisa do .env preenchido e do schema aplicado).
// Cria duas casas de teste com nome "teste de segurança".
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((l) => /^\s*VITE_SUPABASE_/.test(l))
    .map((l) => l.split('=').map((x) => x.trim())),
)
const url = env.VITE_SUPABASE_URL
const chave = env.VITE_SUPABASE_ANON_KEY
if (!url || !chave) {
  console.error('Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env')
  process.exit(1)
}

const cliente = (casa) =>
  createClient(url, chave, {
    auth: { persistSession: false },
    global: casa === undefined ? {} : { headers: { 'x-casa': casa } },
  })

let falhas = 0
function conferir(descricao, ok) {
  console.log(`${ok ? 'ok   ' : 'FALHA'} ${descricao}`)
  if (!ok) falhas++
}

const casaA = randomUUID()
const casaB = randomUUID()
const a = cliente(casaA)
const b = cliente(casaB)
const moradorA = randomUUID()
const moradorB = randomUUID()

// preparação: cada casa com um morador
for (const [c, casa, morador] of [[a, casaA, moradorA], [b, casaB, moradorB]]) {
  const r1 = await c.from('casas').insert({ id: casa, nome: 'teste de segurança' })
  const r2 = await c.from('moradores').insert({ id: morador, casa_id: casa, nome: 'Teste', chave_pix: randomUUID() })
  if (r1.error || r2.error) {
    console.error('Não foi possível preparar o teste:', (r1.error || r2.error).message)
    process.exit(1)
  }
}

// leitura
const vistasPorB = await b.from('casas').select('id')
conferir('uma casa não enxerga as outras', vistasPorB.data?.length === 1 && vistasPorB.data[0].id === casaB)

const semCabecalho = await cliente(undefined).from('moradores').select('id')
conferir('sem o código da casa não se lê nenhum morador', (semCabecalho.data ?? []).length === 0)

const cabecalhoInvalido = await cliente('nao-e-um-uuid').from('casas').select('id')
conferir('código fora do formato não lê nada', (cabecalhoInvalido.data ?? []).length === 0)

const moradoresDeA = await b.from('moradores').select('id').eq('casa_id', casaA)
conferir('filtrar pela casa de outro não devolve nada', (moradoresDeA.data ?? []).length === 0)

// escrita
const invasao = await b.from('moradores').insert({ id: randomUUID(), casa_id: casaA, nome: 'Intruso', chave_pix: randomUUID() })
conferir('não se grava morador em outra casa', Boolean(invasao.error))

const mudarCasa = await a.from('moradores').update({ casa_id: casaB }).eq('id', moradorA).select()
conferir('não se move um registro para outra casa', Boolean(mudarCasa.error) || (mudarCasa.data ?? []).length === 0)

const pagadorDeFora = await a.from('despesas').insert({
  id: randomUUID(), casa_id: casaA, descricao: 'x', valor_centavos: 100,
  pago_por: moradorB, participantes: [moradorA], data: '2026-11-01', categoria: 'contas',
})
conferir('quem pagou precisa ser da mesma casa', Boolean(pagadorDeFora.error))

const participanteDeFora = await a.from('despesas').insert({
  id: randomUUID(), casa_id: casaA, descricao: 'x', valor_centavos: 100,
  pago_por: moradorA, participantes: [moradorB], data: '2026-11-01', categoria: 'contas',
})
conferir('participante precisa ser da mesma casa', Boolean(participanteDeFora.error))

const valorAbsurdo = await a.from('despesas').insert({
  id: randomUUID(), casa_id: casaA, descricao: 'x', valor_centavos: 99999999999999,
  pago_por: moradorA, participantes: [moradorA], data: '2026-11-01', categoria: 'contas',
})
conferir('valor acima do limite é recusado', Boolean(valorAbsurdo.error))

const categoriaEstranha = await a.from('despesas').insert({
  id: randomUUID(), casa_id: casaA, descricao: '<script>', valor_centavos: 100,
  pago_por: moradorA, participantes: [moradorA], data: '2026-11-01', categoria: 'hack',
})
conferir('categoria fora da lista é recusada', Boolean(categoriaEstranha.error))

const apagarCasa = await a.from('casas').delete().eq('id', casaA).select()
conferir('a casa não pode ser apagada pela API', Boolean(apagarCasa.error) || (apagarCasa.data ?? []).length === 0)

const renomearCasaAlheia = await b.from('casas').update({ nome: 'invadida' }).eq('id', casaA).select()
conferir('não se renomeia a casa de outro', Boolean(renomearCasaAlheia.error) || (renomearCasaAlheia.data ?? []).length === 0)

const chamarGatilho = await a.rpc('limitar_novas_casas')
conferir('funções internas não podem ser chamadas pela API', Boolean(chamarGatilho.error))

// uso normal continua funcionando
const legitima = await a.from('despesas').insert({
  id: randomUUID(), casa_id: casaA, descricao: 'Luz', valor_centavos: 1000,
  pago_por: moradorA, participantes: [moradorA], data: '2026-11-01', categoria: 'contas',
})
conferir('despesa válida da própria casa é aceita', !legitima.error)

console.log(falhas === 0 ? '\nTodas as verificações passaram.' : `\n${falhas} verificação(ões) falharam.`)
process.exit(falhas === 0 ? 0 : 1)
