import { normalizarEstado } from './estado.js'

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const TABELAS = {
  moradores: {
    paraLinha: (m, casaId) => ({ id: m.id, casa_id: casaId, nome: m.nome, chave_pix: m.chavePix }),
    deLinha: (l) => ({ id: l.id, nome: l.nome, chavePix: l.chave_pix }),
  },
  despesas: {
    paraLinha: (d, casaId) => ({
      id: d.id,
      casa_id: casaId,
      descricao: d.descricao,
      valor_centavos: d.valorCentavos,
      pago_por: d.pagoPor,
      participantes: d.participantes,
      data: d.data,
      categoria: d.categoria,
    }),
    deLinha: (l) => ({
      id: l.id,
      descricao: l.descricao,
      valorCentavos: Number(l.valor_centavos),
      pagoPor: l.pago_por,
      participantes: l.participantes,
      data: l.data,
      categoria: l.categoria,
    }),
  },
  pagamentos: {
    paraLinha: (p, casaId) => ({ id: p.id, casa_id: casaId, de: p.de, para: p.para, valor_centavos: p.valorCentavos, data: p.data }),
    deLinha: (l) => ({ id: l.id, de: l.de, para: l.para, valorCentavos: Number(l.valor_centavos), data: l.data }),
  },
}

// o que precisa ser gravado e apagado para o banco passar de "antes" para "depois"
export function diferencas(antes, depois) {
  const resultado = {}
  for (const tabela of Object.keys(TABELAS)) {
    const anteriores = new Map(antes[tabela].map((x) => [x.id, x]))
    const atuais = new Set(depois[tabela].map((x) => x.id))
    resultado[tabela] = {
      novos: depois[tabela].filter((x) => !anteriores.has(x.id)),
      alterados: depois[tabela].filter(
        (x) => anteriores.has(x.id) && JSON.stringify(anteriores.get(x.id)) !== JSON.stringify(x),
      ),
      removidos: antes[tabela].filter((x) => !atuais.has(x.id)).map((x) => x.id),
    }
  }
  return resultado
}

async function exigir(promessa) {
  const { data, error } = await promessa
  if (error) throw new Error(error.message)
  return data
}

export async function carregarCasa(cliente, casaId) {
  const casas = await exigir(cliente.from('casas').select('id, nome').eq('id', casaId))
  if (casas.length === 0) return null

  const [moradores, despesas, pagamentos] = await Promise.all([
    exigir(cliente.from('moradores').select('*').eq('casa_id', casaId).order('criado_em').order('id')),
    exigir(cliente.from('despesas').select('*').eq('casa_id', casaId)),
    exigir(cliente.from('pagamentos').select('*').eq('casa_id', casaId).order('criado_em')),
  ])

  // o banco já valida, mas o que chega pela rede passa pela mesma checagem do localStorage
  const estado = normalizarEstado({
    moradores: moradores.map(TABELAS.moradores.deLinha),
    despesas: despesas.map(TABELAS.despesas.deLinha),
    pagamentos: pagamentos.map(TABELAS.pagamentos.deLinha),
  })
  return { casa: casas[0], estado }
}

export async function criarCasa(cliente, casaId, nome) {
  await exigir(cliente.from('casas').insert({ id: casaId, nome }))
}

// Grava moradores antes de despesas e pagamentos, e apaga na ordem inversa,
// para não violar as chaves estrangeiras.
export async function sincronizar(cliente, casaId, antes, depois) {
  const dif = diferencas(antes, depois)
  const agora = Date.now()

  for (const tabela of ['moradores', 'despesas', 'pagamentos']) {
    const { paraLinha } = TABELAS[tabela]
    const novos = dif[tabela].novos.map((x, i) => {
      const linha = paraLinha(x, casaId)
      // mantém a ordem de cadastro quando vários entram de uma vez
      if (tabela === 'moradores') linha.criado_em = new Date(agora + i).toISOString()
      return linha
    })
    const alterados = dif[tabela].alterados.map((x) => paraLinha(x, casaId))
    // num lote o PostgREST exige as mesmas colunas em todas as linhas
    if (novos.length > 0) await exigir(cliente.from(tabela).insert(novos))
    if (alterados.length > 0) await exigir(cliente.from(tabela).upsert(alterados))
  }

  for (const tabela of ['pagamentos', 'despesas', 'moradores']) {
    const ids = dif[tabela].removidos
    if (ids.length > 0) await exigir(cliente.from(tabela).delete().eq('casa_id', casaId).in('id', ids))
  }
}
