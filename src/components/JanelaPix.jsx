import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { formatarReais } from '../lib/dinheiro.js'
import { montarPayloadPix } from '../lib/pix.js'

export default function JanelaPix({ transferencia, pagador, recebedor, onSimularPagamento, onFechar }) {
  const dialogo = useRef(null)
  const botaoFechar = useRef(null)
  const [imagem, setImagem] = useState('')
  const [aviso, setAviso] = useState('')

  const payload = montarPayloadPix({
    chave: recebedor.chavePix,
    nome: recebedor.nome,
    valorCentavos: transferencia.valorCentavos,
  })

  useEffect(() => {
    dialogo.current?.showModal()
    // sem isso o foco cai no campo do código e seleciona tudo
    botaoFechar.current?.focus()
  }, [])

  useEffect(() => {
    let ativo = true
    QRCode.toDataURL(payload, { margin: 1, width: 240, color: { dark: '#1f1d1a', light: '#fffdf8' } })
      .then((url) => ativo && setImagem(url))
      .catch(() => ativo && setImagem(''))
    return () => {
      ativo = false
    }
  }, [payload])

  async function copiar() {
    try {
      await navigator.clipboard.writeText(payload)
      setAviso('Código copiado.')
    } catch {
      setAviso('Não deu para copiar. Selecione o código e copie manualmente.')
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="janela-pix"
      aria-labelledby="titulo-pix"
      onClose={onFechar}
      onClick={(e) => e.target === dialogo.current && dialogo.current.close()}
    >
      <div className="janela-conteudo">
        <div className="faixa-simulacao" role="note">
          <strong>Pix simulado · projeto acadêmico</strong>
          <span>A chave e o QR Code são fictícios. Nenhum banco reconhece este código e nenhum dinheiro é movimentado.</span>
        </div>

        <h2 id="titulo-pix" className="janela-titulo">
          {pagador.nome} paga {recebedor.nome}
        </h2>
        <p className="janela-valor numero">{formatarReais(transferencia.valorCentavos)}</p>

        <div className="qr">
          <span className="qr-marca" aria-hidden="true">demonstração</span>
          {imagem ? (
            <img src={imagem} width="240" height="240" alt={`QR Code Pix simulado para pagar ${recebedor.nome}`} />
          ) : (
            <span className="qr-carregando">gerando QR Code…</span>
          )}
        </div>

        <dl className="dados-pix">
          <dt>Recebedor</dt>
          <dd>{recebedor.nome}</dd>
          <dt>Chave aleatória (simulada)</dt>
          <dd className="numero quebra">{recebedor.chavePix}</dd>
        </dl>

        <label className="rotulo-campo" htmlFor="pix-copia-cola">
          Pix copia e cola
        </label>
        <div className="copia-cola">
          <textarea
            id="pix-copia-cola"
            className="numero"
            readOnly
            rows={3}
            value={payload}
            onClick={(e) => e.target.select()}
          />
          <button type="button" className="botao botao-secundario botao-pequeno" onClick={copiar}>
            Copiar
          </button>
        </div>
        <p className="aviso-janela" role="status" aria-live="polite">
          {aviso}
        </p>

        <div className="janela-acoes">
          <button
            type="button"
            className="botao botao-secundario"
            onClick={() => dialogo.current.close()}
            ref={botaoFechar}
          >
            Fechar
          </button>
          <button
            type="button"
            className="botao"
            onClick={() => {
              onSimularPagamento()
              dialogo.current.close()
            }}
          >
            Simular pagamento
          </button>
        </div>
      </div>
    </dialog>
  )
}
