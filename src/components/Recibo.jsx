import { useEffect, useState } from 'react'
import { formatarReais } from '../lib/dinheiro.js'
import { totalGeral, gerarResumoTexto } from '../lib/acerto.js'
import Avatar from './Avatar.jsx'
import JanelaPix from './JanelaPix.jsx'
import SeloSimulacao from './SeloSimulacao.jsx'

function dataCurta(iso) {
  if (!iso) return ''
  const [, mes, dia] = iso.slice(0, 10).split('-')
  return `${dia}/${mes}`
}

export default function Recibo({ state, saldos, transferencias, dispatch }) {
  const [aviso, setAviso] = useState('')
  const [pixAberto, setPixAberto] = useState(null)
  const porId = Object.fromEntries(state.moradores.map((m) => [m.id, m]))
  const nomes = Object.fromEntries(state.moradores.map((m) => [m.id, m.nome]))
  const total = totalGeral(state.despesas)
  const maiorSaldo = Math.max(1, ...state.moradores.map((m) => Math.abs(saldos[m.id]?.saldo ?? 0)))

  useEffect(() => {
    if (!aviso) return
    const timer = setTimeout(() => setAviso(''), 2500)
    return () => clearTimeout(timer)
  }, [aviso])

  function registrar(t) {
    dispatch({ type: 'registrarPagamento', de: t.de, para: t.para, valorCentavos: t.valorCentavos })
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(gerarResumoTexto(state))
      setAviso('Resumo copiado. É só colar no grupo da casa.')
    } catch {
      setAviso('Não deu para copiar neste navegador.')
    }
  }

  return (
    <section className="recibo" aria-labelledby="titulo-recibo">
      <div className="recibo-topo">
        <h2 className="rotulo" id="titulo-recibo">
          Quem deve para quem
        </h2>
        <p className="recibo-total">
          <span>Total gasto</span>
          <strong className="numero marca-texto">{formatarReais(total)}</strong>
        </p>
      </div>

      <div className="recibo-bloco">
        <h3 className="subrotulo">Saldo de cada um</h3>
        <ul className="saldos">
          {state.moradores.map((m) => {
            const s = saldos[m.id] ?? { saldo: 0, pagou: 0, parte: 0 }
            const largura = `${(Math.abs(s.saldo) / maiorSaldo) * 100}%`
            const tipo = s.saldo > 0 ? 'positivo' : s.saldo < 0 ? 'negativo' : 'zerado'
            return (
              <li className="saldo" key={m.id}>
                <div className="saldo-linha">
                  <span className="saldo-nome">
                    <Avatar nome={m.nome} pequeno />
                    {m.nome}
                  </span>
                  <span className={`saldo-valor numero ${tipo}`}>
                    {s.saldo > 0 ? '+' : s.saldo < 0 ? '−' : ''}
                    {formatarReais(Math.abs(s.saldo))}
                  </span>
                </div>
                <div className="barra" aria-hidden="true">
                  <span className={`barra-cheia ${tipo}`} style={{ width: largura }} />
                </div>
                <span className="saldo-detalhe numero">
                  pagou {formatarReais(s.pagou)} · parte {formatarReais(s.parte)}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="recibo-bloco">
        <h3 className="subrotulo subrotulo-com-selo">
          Para acertar
          {transferencias.length > 0 && <SeloSimulacao />}
        </h3>
        {state.despesas.length === 0 ? (
          <p className="vazio">Lance uma despesa para ver a divisão.</p>
        ) : transferencias.length === 0 ? (
          <p className="quitado">Tudo certo. Ninguém deve nada.</p>
        ) : (
          <ol className="transferencias">
            {transferencias.map((t) => (
              <li className="transferencia" key={`${t.de}-${t.para}`}>
                <p>
                  <strong>{nomes[t.de]}</strong> paga <strong>{nomes[t.para]}</strong>
                  <span className="pontilhado" aria-hidden="true" />
                  <span className="numero">{formatarReais(t.valorCentavos)}</span>
                </p>
                <div className="transferencia-acoes">
                  <button
                    type="button"
                    className="botao botao-pequeno"
                    onClick={() => setPixAberto(t)}
                  >
                    Pix simulado
                  </button>
                  <button
                    type="button"
                    className="botao botao-secundario botao-pequeno"
                    onClick={() => registrar(t)}
                  >
                    Marcar como pago
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
        {transferencias.length > 0 && (
          <p className="nota-simulacao">
            O Pix aqui é só demonstração, feito para o projeto acadêmico. Chaves e QR Codes são
            fictícios e nenhum dinheiro é movimentado.
          </p>
        )}
      </div>

      {state.pagamentos.length > 0 && (
        <div className="recibo-bloco">
          <h3 className="subrotulo">Pagamentos feitos</h3>
          <ul className="pagamentos">
            {state.pagamentos.map((p) => (
              <li key={p.id}>
                <span className="numero pag-data">{dataCurta(p.data)}</span>
                <span className="pag-texto">
                  {nomes[p.de] ?? '?'} → {nomes[p.para] ?? '?'}
                </span>
                <span className="numero">{formatarReais(p.valorCentavos)}</span>
                <button
                  type="button"
                  className="link"
                  onClick={() => dispatch({ type: 'removerPagamento', id: p.id })}
                  aria-label={`Desfazer pagamento de ${nomes[p.de] ?? ''} para ${nomes[p.para] ?? ''}`}
                >
                  desfazer
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="recibo-bloco recibo-fim">
        <button
          type="button"
          className="botao"
          onClick={copiar}
          disabled={state.despesas.length === 0}
        >
          Copiar resumo
        </button>
        <p className="aviso" role="status" aria-live="polite">
          {aviso}
        </p>
      </div>

      {pixAberto && porId[pixAberto.de] && porId[pixAberto.para] && (
        <JanelaPix
          transferencia={pixAberto}
          pagador={porId[pixAberto.de]}
          recebedor={porId[pixAberto.para]}
          onSimularPagamento={() => registrar(pixAberto)}
          onFechar={() => setPixAberto(null)}
        />
      )}
    </section>
  )
}
