import { describe, it, expect } from 'vitest'
import { diferencas, sincronizar, carregarCasa } from './repositorio.js'
import { estadoVazio } from './estado.js'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
const CASA = '33333333-3333-4333-8333-333333333333'
const CHAVE = '44444444-4444-4444-8444-444444444444'

const morador = (id, nome) => ({ id, nome, chavePix: CHAVE })
const despesa = (id, participantes) => ({
  id,
  descricao: 'Luz',
  valorCentavos: 1000,
  pagoPor: A,
  participantes,
  data: '2026-11-01',
  categoria: 'contas',
})

// cliente falso que só registra as chamadas, na ordem em que acontecem
function clienteFalso(respostas = {}) {
  const chamadas = []
  const consulta = (tabela) => {
    const q = {
      insert: (linhas) => (chamadas.push(['insert', tabela, linhas]), q),
      upsert: (linhas) => (chamadas.push(['upsert', tabela, linhas]), q),
      delete: () => (chamadas.push(['delete', tabela]), q),
      select: () => q,
      eq: () => q,
      in: (_c, ids) => (chamadas.push(['in', tabela, ids]), q),
      order: () => q,
      then: (ok, falha) => Promise.resolve({ data: respostas[tabela] ?? [], error: null }).then(ok, falha),
    }
    return q
  }
  return { chamadas, from: consulta }
}

describe('diferencas', () => {
  it('separa novos, alterados e removidos', () => {
    const antes = { ...estadoVazio, moradores: [morador(A, 'Ana'), morador(B, 'Bruno')] }
    const depois = { ...estadoVazio, moradores: [morador(A, 'Ana Paula')], despesas: [despesa('d', [A])] }
    const dif = diferencas(antes, depois)
    expect(dif.moradores.alterados.map((m) => m.nome)).toEqual(['Ana Paula'])
    expect(dif.moradores.removidos).toEqual([B])
    expect(dif.despesas.novos.map((d) => d.id)).toEqual(['d'])
  })
})

describe('sincronizar', () => {
  it('grava moradores antes das despesas e apaga na ordem inversa', async () => {
    const cliente = clienteFalso()
    const antes = { ...estadoVazio, moradores: [morador(B, 'Bruno')], despesas: [despesa('velha', [B])] }
    const depois = { ...estadoVazio, moradores: [morador(A, 'Ana')], despesas: [despesa('nova', [A])] }
    await sincronizar(cliente, CASA, antes, depois)
    const ordem = cliente.chamadas.filter((c) => c[0] !== 'in').map((c) => `${c[0]} ${c[1]}`)
    expect(ordem).toEqual(['insert moradores', 'insert despesas', 'delete despesas', 'delete moradores'])
  })

  it('envia o id da casa e os nomes de coluna do banco', async () => {
    const cliente = clienteFalso()
    await sincronizar(cliente, CASA, estadoVazio, { ...estadoVazio, moradores: [morador(A, 'Ana')] })
    const [, , [linha]] = cliente.chamadas[0]
    expect(linha).toMatchObject({ id: A, casa_id: CASA, nome: 'Ana', chave_pix: CHAVE })
  })
})

describe('carregarCasa', () => {
  it('descarta o que vier do servidor fora do formato', async () => {
    const cliente = clienteFalso({
      casas: [{ id: CASA, nome: 'Casa' }],
      moradores: [{ id: A, nome: 'Ana', chave_pix: CHAVE }],
      despesas: [
        { id: 'd1', descricao: 'Luz', valor_centavos: 1000, pago_por: A, participantes: [A], data: '2026-11-01', categoria: 'contas' },
        { id: 'd2', descricao: 'Fantasma', valor_centavos: 1000, pago_por: B, participantes: [B], data: '2026-11-01', categoria: 'contas' },
      ],
      pagamentos: [],
    })
    const { estado } = await carregarCasa(cliente, CASA)
    expect(estado.despesas.map((d) => d.id)).toEqual(['d1'])
  })

  it('devolve nulo quando a casa não existe', async () => {
    expect(await carregarCasa(clienteFalso({ casas: [] }), CASA)).toBeNull()
  })
})
