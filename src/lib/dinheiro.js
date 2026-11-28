const formatador = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

// R$ 100 milhões, bem abaixo de Number.MAX_SAFE_INTEGER
export const VALOR_MAXIMO = 10_000_000_000

export function formatarReais(centavos) {
  // o Intl coloca um espaço não separável depois do "R$"
  return formatador.format((centavos || 0) / 100).replace(/ /g, ' ')
}

export function lerValor(texto) {
  if (texto === null || texto === undefined) return null
  let limpo = String(texto).replace(/R\$/gi, '').replace(/\s/g, '')
  if (!limpo) return null

  const temPonto = limpo.includes('.')
  const temVirgula = limpo.includes(',')

  if (temPonto && temVirgula) {
    // formato brasileiro: 1.234,56
    limpo = limpo.replace(/\./g, '').replace(',', '.')
  } else if (temVirgula) {
    limpo = limpo.replace(',', '.')
  } else if (temPonto && /^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    // "1.234" é milhar, não decimal
    limpo = limpo.replace(/\./g, '')
  }

  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null

  const [inteiro, decimal = ''] = limpo.split('.')
  const centavos = Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'))
  return centavos > 0 && centavos <= VALOR_MAXIMO ? centavos : null
}

export function centavosParaTexto(centavos) {
  const reais = Math.floor(centavos / 100)
  const resto = String(centavos % 100).padStart(2, '0')
  return `${reais},${resto}`
}
