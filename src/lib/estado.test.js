import { describe, it, expect } from 'vitest'
import { normalizarEstado, reducer, estadoVazio } from './estado.js'

describe('normalizarEstado', () => {
  it('volta ao estado vazio com lixo', () => {
    expect(normalizarEstado(null)).toEqual(estadoVazio)
    expect(normalizarEstado('texto')).toEqual(estadoVazio)
    expect(normalizarEstado({ moradores: 'x' })).toEqual(estadoVazio)
  })

  it('descarta registros com formato errado e mantém os válidos', () => {
    const dados = {
      moradores: [
        { id: 'a', nome: 'Ana' },
        { id: 'b', nome: 'Bruno', chavePix: 'chave-b' },
        { id: 'c', nome: { malicioso: true } },
      ],
      despesas: [
        { id: 'd1', descricao: 'Luz', valorCentavos: 1000, pagoPor: 'a', participantes: ['a', 'b'], data: '2026-11-01', categoria: 'contas' },
        { id: 'd2', descricao: 'Valor quebrado', valorCentavos: 10.5, pagoPor: 'a', participantes: ['a'], data: '2026-11-01' },
        { id: 'd3', descricao: 'Morador fantasma', valorCentavos: 500, pagoPor: 'z', participantes: ['a'], data: '2026-11-01' },
        { id: 'd4', descricao: 'Categoria estranha', valorCentavos: 500, pagoPor: 'b', participantes: ['a'], data: '2026-11-01', categoria: '<script>' },
      ],
      pagamentos: [
        { id: 'p1', de: 'a', para: 'b', valorCentavos: 300, data: '2026-11-02' },
        { id: 'p2', de: 'a', para: 'a', valorCentavos: 300, data: '2026-11-02' },
      ],
    }
    const estado = normalizarEstado(dados)
    expect(estado.moradores.map((m) => m.id)).toEqual(['a', 'b'])
    expect(estado.despesas.map((d) => d.id)).toEqual(['d1', 'd4'])
    expect(estado.despesas[1].categoria).toBe('outros')
    expect(estado.pagamentos.map((p) => p.id)).toEqual(['p1'])
  })

  it('cria chave Pix simulada para morador salvo por versão antiga', () => {
    const estado = normalizarEstado({ moradores: [{ id: 'a', nome: 'Ana' }], despesas: [], pagamentos: [] })
    expect(estado.moradores[0].chavePix).toMatch(/^[0-9a-f-]{36}$/)
  })
})

describe('reducer e chave Pix', () => {
  it('todo morador novo nasce com chave e pode trocar por outra', () => {
    let estado = reducer(estadoVazio, { type: 'adicionarMorador', nome: 'Ana' })
    const [ana] = estado.moradores
    expect(ana.chavePix).toBeTruthy()
    estado = reducer(estado, { type: 'gerarNovaChave', id: ana.id })
    expect(estado.moradores[0].chavePix).not.toBe(ana.chavePix)
  })
})

describe('normalizarEstado contra dados adulterados', () => {
  it('descarta ids perigosos, datas fora do padrão e chaves Pix estranhas', () => {
    const estado = normalizarEstado({
      moradores: [
        { id: '__proto__', nome: 'Invasor' },
        { id: 'a', nome: 'Ana', chavePix: 'x'.repeat(200) },
      ],
      despesas: [
        { id: 'd1', descricao: 'Ano esquisito', valorCentavos: 100, pagoPor: 'a', participantes: ['a'], data: '275760-01-01' },
        { id: 'd2', descricao: 'Valor enorme', valorCentavos: Number.MAX_SAFE_INTEGER, pagoPor: 'a', participantes: ['a'], data: '2026-11-01' },
      ],
      pagamentos: [],
    })
    expect(estado.moradores.map((m) => m.id)).toEqual(['a'])
    expect(estado.moradores[0].chavePix).toMatch(/^[0-9a-f-]{36}$/)
    expect(estado.despesas).toEqual([])
  })
})
