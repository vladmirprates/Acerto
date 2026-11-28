import { describe, it, expect } from 'vitest'
import { formatarReais, lerValor, centavosParaTexto } from './dinheiro.js'

describe('lerValor', () => {
  it('aceita os formatos que as pessoas digitam', () => {
    expect(lerValor('12')).toBe(1200)
    expect(lerValor('12,5')).toBe(1250)
    expect(lerValor('12,50')).toBe(1250)
    expect(lerValor('12.50')).toBe(1250)
    expect(lerValor('1.234,56')).toBe(123456)
    expect(lerValor('1.234')).toBe(123400)
    expect(lerValor('R$ 10')).toBe(1000)
    expect(lerValor('  7,05 ')).toBe(705)
  })

  it('recusa valores inválidos', () => {
    expect(lerValor('')).toBeNull()
    expect(lerValor('abc')).toBeNull()
    expect(lerValor('0')).toBeNull()
    expect(lerValor('-5')).toBeNull()
    expect(lerValor('12,345')).toBeNull()
    expect(lerValor('1,2,3')).toBeNull()
    expect(lerValor(null)).toBeNull()
  })
})

describe('formatação', () => {
  it('formata em reais', () => {
    expect(formatarReais(123456)).toBe('R$ 1.234,56')
    expect(formatarReais(5)).toBe('R$ 0,05')
  })

  it('converte centavos de volta para o texto do campo', () => {
    expect(centavosParaTexto(1250)).toBe('12,50')
    expect(centavosParaTexto(7)).toBe('0,07')
  })
})

describe('lerValor com valores absurdos', () => {
  it('recusa valores acima do teto', () => {
    expect(lerValor('99999999999999999')).toBeNull()
    expect(lerValor('100000000,01')).toBeNull()
    expect(lerValor('100000000')).toBe(10_000_000_000)
  })
})
