import { formatarReais } from './dinheiro.js'

export function dividirValor(centavos, n) {
  if (n <= 0) return []
  const base = Math.floor(centavos / n)
  const resto = centavos - base * n
  return Array.from({ length: n }, (_, i) => base + (i < resto ? 1 : 0))
}

export function calcularSaldos(state) {
  // sem protótipo: um id como "__proto__" vira só mais uma chave
  const saldos = Object.create(null)
  for (const morador of state.moradores) {
    saldos[morador.id] = { pagou: 0, parte: 0, enviado: 0, recebido: 0, saldo: 0 }
  }

  for (const despesa of state.despesas) {
    if (saldos[despesa.pagoPor]) saldos[despesa.pagoPor].pagou += despesa.valorCentavos

    const partes = dividirValor(despesa.valorCentavos, despesa.participantes.length)
    despesa.participantes.forEach((id, i) => {
      if (saldos[id]) saldos[id].parte += partes[i]
    })
  }

  for (const pagamento of state.pagamentos) {
    if (saldos[pagamento.de]) saldos[pagamento.de].enviado += pagamento.valorCentavos
    if (saldos[pagamento.para]) saldos[pagamento.para].recebido += pagamento.valorCentavos
  }

  for (const s of Object.values(saldos)) {
    s.saldo = s.pagou - s.parte + s.enviado - s.recebido
  }
  return saldos
}

// guloso: o maior devedor paga o maior credor até um dos dois zerar
export function calcularTransferencias(saldos) {
  const ordenar = (a, b) => b.valor - a.valor || a.id.localeCompare(b.id)

  const credores = Object.entries(saldos)
    .filter(([, s]) => s.saldo > 0)
    .map(([id, s]) => ({ id, valor: s.saldo }))
    .sort(ordenar)
  const devedores = Object.entries(saldos)
    .filter(([, s]) => s.saldo < 0)
    .map(([id, s]) => ({ id, valor: -s.saldo }))
    .sort(ordenar)

  const transferencias = []
  let i = 0
  let j = 0
  while (i < devedores.length && j < credores.length) {
    const valor = Math.min(devedores[i].valor, credores[j].valor)
    if (valor > 0) {
      transferencias.push({ de: devedores[i].id, para: credores[j].id, valorCentavos: valor })
    }
    devedores[i].valor -= valor
    credores[j].valor -= valor
    if (devedores[i].valor === 0) i++
    if (credores[j].valor === 0) j++
  }
  return transferencias
}

export function totalGeral(despesas) {
  return despesas.reduce((soma, d) => soma + d.valorCentavos, 0)
}

export function totalPorCategoria(despesas) {
  const totais = Object.create(null)
  for (const d of despesas) {
    totais[d.categoria] = (totais[d.categoria] || 0) + d.valorCentavos
  }
  return Object.entries(totais)
    .filter(([, total]) => total > 0)
    .map(([categoria, total]) => ({ categoria, total }))
    .sort((a, b) => b.total - a.total)
}

export function gerarResumoTexto(state) {
  const nomes = Object.fromEntries(state.moradores.map((m) => [m.id, m.nome]))
  const transferencias = calcularTransferencias(calcularSaldos(state))

  const linhas = [
    'Acerto da casa',
    '',
    `Total gasto: ${formatarReais(totalGeral(state.despesas))}`,
    '',
  ]
  if (transferencias.length === 0) {
    linhas.push('Tudo certo, ninguém deve nada.')
  } else {
    for (const t of transferencias) {
      linhas.push(`${nomes[t.de]} paga ${formatarReais(t.valorCentavos)} para ${nomes[t.para]}`)
    }
  }
  return linhas.join('\n')
}
