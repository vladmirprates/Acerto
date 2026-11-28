import { describe, it, expect } from 'vitest'
import {
  dividirValor,
  calcularSaldos,
  calcularTransferencias,
  totalPorCategoria,
  gerarResumoTexto,
} from './acerto.js'
import { reducer, estadoVazio, criarExemplo } from './estado.js'

const moradores = [
  { id: 'a', nome: 'Ana' },
  { id: 'b', nome: 'Bruno' },
  { id: 'c', nome: 'Carla' },
]

function despesa(valorCentavos, pagoPor, participantes, categoria = 'outros') {
  return { id: String(Math.random()), descricao: 'x', valorCentavos, pagoPor, participantes, data: '2026-11-01', categoria }
}

describe('dividirValor', () => {
  it('distribui o centavo que sobra', () => {
    expect(dividirValor(100, 3)).toEqual([34, 33, 33])
    expect(dividirValor(90, 3)).toEqual([30, 30, 30])
  })
})

describe('calcularSaldos', () => {
  it('considera só quem participou da despesa', () => {
    const state = {
      moradores,
      despesas: [despesa(6000, 'a', ['a', 'b'])],
      pagamentos: [],
    }
    const saldos = calcularSaldos(state)
    expect(saldos.a.saldo).toBe(3000)
    expect(saldos.b.saldo).toBe(-3000)
    expect(saldos.c.saldo).toBe(0)
  })

  it('pagamento registrado zera a dívida', () => {
    const state = {
      moradores,
      despesas: [despesa(6000, 'a', ['a', 'b'])],
      pagamentos: [{ id: 'p', de: 'b', para: 'a', valorCentavos: 3000, data: '2026-11-02' }],
    }
    const saldos = calcularSaldos(state)
    expect(saldos.a.saldo).toBe(0)
    expect(saldos.b.saldo).toBe(0)
    expect(calcularTransferencias(saldos)).toEqual([])
  })

  it('a soma dos saldos é sempre zero', () => {
    const saldos = calcularSaldos(criarExemplo())
    const soma = Object.values(saldos).reduce((t, s) => t + s.saldo, 0)
    expect(soma).toBe(0)
  })
})

describe('calcularTransferencias', () => {
  it('as transferências quitam todos os saldos', () => {
    const state = {
      moradores,
      despesas: [despesa(10000, 'a', ['a', 'b', 'c']), despesa(3000, 'b', ['b', 'c'])],
      pagamentos: [],
    }
    const saldos = calcularSaldos(state)
    const transferencias = calcularTransferencias(saldos)

    const final = Object.fromEntries(Object.entries(saldos).map(([id, s]) => [id, s.saldo]))
    for (const t of transferencias) {
      expect(t.valorCentavos).toBeGreaterThan(0)
      final[t.de] += t.valorCentavos
      final[t.para] -= t.valorCentavos
    }
    expect(Object.values(final).every((v) => v === 0)).toBe(true)
  })

  it('funciona com o exemplo inteiro', () => {
    const exemplo = criarExemplo()
    const saldos = calcularSaldos(exemplo)
    const transferencias = calcularTransferencias(saldos)
    expect(transferencias.length).toBeLessThan(exemplo.moradores.length)
  })
})

describe('totalPorCategoria e resumo', () => {
  it('agrupa e ordena por total', () => {
    const lista = totalPorCategoria([
      despesa(500, 'a', ['a'], 'limpeza'),
      despesa(2000, 'a', ['a'], 'mercado'),
      despesa(700, 'a', ['a'], 'limpeza'),
    ])
    expect(lista).toEqual([
      { categoria: 'mercado', total: 2000 },
      { categoria: 'limpeza', total: 1200 },
    ])
  })

  it('gera o texto para mandar no grupo', () => {
    const state = { moradores, despesas: [despesa(6000, 'a', ['a', 'b'])], pagamentos: [] }
    const texto = gerarResumoTexto(state)
    expect(texto).toContain('Acerto da casa')
    expect(texto).toContain('Bruno paga R$ 30,00 para Ana')
    expect(gerarResumoTexto(estadoVazio)).toContain('Tudo certo, ninguém deve nada.')
  })
})

describe('reducer', () => {
  it('não adiciona morador com nome repetido', () => {
    let state = reducer(estadoVazio, { type: 'adicionarMorador', nome: 'Ana' })
    state = reducer(state, { type: 'adicionarMorador', nome: ' ana ' })
    expect(state.moradores).toHaveLength(1)
  })

  it('não remove morador que tem despesa', () => {
    const state = { moradores, despesas: [despesa(100, 'a', ['a'])], pagamentos: [] }
    expect(reducer(state, { type: 'removerMorador', id: 'a' })).toBe(state)
    expect(reducer(state, { type: 'removerMorador', id: 'c' }).moradores).toHaveLength(2)
  })
})
