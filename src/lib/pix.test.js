import { describe, it, expect } from 'vitest'
import { crc16, montarPayloadPix, normalizarTexto, gerarChaveSimulada } from './pix.js'

describe('crc16', () => {
  it('bate com o valor de referência do CRC16-CCITT', () => {
    expect(crc16('123456789')).toBe('29B1')
  })
})

describe('normalizarTexto', () => {
  it('tira acentos e símbolos e respeita o limite', () => {
    expect(normalizarTexto('João Mariá!', 25)).toBe('JOAO MARIA')
    expect(normalizarTexto('Nome muito comprido para o campo', 10)).toBe('NOME MUITO')
  })
})

describe('montarPayloadPix', () => {
  const chave = '123e4567-e89b-42d3-a456-426614174000'
  const payload = montarPayloadPix({ chave, nome: 'Mariana', valorCentavos: 68974 })

  it('começa com o indicador de formato e traz chave, valor e nome', () => {
    expect(payload.startsWith('000201')).toBe(true)
    expect(payload).toContain('0014br.gov.bcb.pix0136' + chave)
    expect(payload).toContain('5406689.74')
    expect(payload).toContain('5907MARIANA')
  })

  it('termina com um CRC que confere com o resto do código', () => {
    const corpo = payload.slice(0, -4)
    expect(corpo.endsWith('6304')).toBe(true)
    expect(payload.slice(-4)).toBe(crc16(corpo))
  })
})

describe('gerarChaveSimulada', () => {
  it('gera chaves diferentes no formato de chave aleatória', () => {
    const a = gerarChaveSimulada()
    const b = gerarChaveSimulada()
    expect(a).not.toBe(b)
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})
