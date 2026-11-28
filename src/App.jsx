import { useMemo, useState } from 'react'
import { useCasa } from './lib/useCasa.js'
import { calcularSaldos, calcularTransferencias } from './lib/acerto.js'
import Cabecalho from './components/Cabecalho.jsx'
import BarraCasa from './components/BarraCasa.jsx'
import NovaCasa from './components/NovaCasa.jsx'
import Moradores from './components/Moradores.jsx'
import FormDespesa from './components/FormDespesa.jsx'
import ListaDespesas from './components/ListaDespesas.jsx'
import Recibo from './components/Recibo.jsx'
import GastosPorCategoria from './components/GastosPorCategoria.jsx'
import EstadoVazio from './components/EstadoVazio.jsx'
import Rodape from './components/Rodape.jsx'
import ChavesPix from './components/ChavesPix.jsx'

export default function App() {
  const { modo, state, dispatch, casa, status, erro, linkConvite, criarCasa, sair } = useCasa()
  const [emEdicao, setEmEdicao] = useState(null)
  const [naTelaInicial, setNaTelaInicial] = useState(false)

  const saldos = useMemo(() => calcularSaldos(state), [state])
  const transferencias = useMemo(() => calcularTransferencias(saldos), [saldos])

  const compartilhado = modo === 'compartilhado'
  const semCasa = compartilhado && !casa
  const semMoradores = state.moradores.length === 0
  const mostrarInicio = semCasa || semMoradores || naTelaInicial

  function irPara(telaInicial) {
    setNaTelaInicial(telaInicial)
    setEmEdicao(null)
    window.scrollTo({ top: 0 })
  }

  async function abrirExemplo() {
    if (compartilhado) {
      if (casa && !window.confirm('Criar uma casa nova com dados de exemplo? Esta casa continua salva e acessível pelo link.')) return
    } else if (!semMoradores && !window.confirm('Trocar os dados atuais pelos dados de exemplo?')) {
      return
    }
    await criarCasa('Casa de exemplo', true)
    irPara(false)
  }

  function salvarDespesa(despesa) {
    if (emEdicao) {
      dispatch({ type: 'editarDespesa', despesa: { ...despesa, id: emEdicao.id } })
      setEmEdicao(null)
    } else {
      dispatch({ type: 'adicionarDespesa', despesa })
    }
  }

  function editar(despesa) {
    setEmEdicao(despesa)
    document.getElementById('nova-despesa')?.scrollIntoView({ block: 'start' })
  }

  function excluir(despesa) {
    if (!window.confirm(`Excluir "${despesa.descricao}"?`)) return
    if (emEdicao?.id === despesa.id) setEmEdicao(null)
    dispatch({ type: 'removerDespesa', id: despesa.id })
  }

  function aoSair() {
    const pergunta = compartilhado
      ? 'Sair desta casa neste aparelho? As contas continuam salvas para quem tem o link.'
      : 'Apagar moradores, despesas e pagamentos? Não dá para desfazer.'
    if (!window.confirm(pergunta)) return
    sair()
    irPara(false)
  }

  let conteudo
  if (compartilhado && status === 'carregando' && !casa) {
    conteudo = (
      <main className="inicio">
        <p className="carregando" role="status">Abrindo a casa…</p>
      </main>
    )
  } else if (mostrarInicio) {
    conteudo = (
      <main className="inicio">
        <EstadoVazio
          compartilhado={compartilhado}
          onExemplo={abrirExemplo}
          onContinuar={semCasa || semMoradores ? null : () => irPara(false)}
        />
        {semCasa ? (
          <NovaCasa
            naoEncontrada={status === 'nao-encontrada'}
            semConexao={status === 'offline'}
            onCriar={(nome) => criarCasa(nome, false)}
          />
        ) : (
          semMoradores && <Moradores state={state} dispatch={dispatch} />
        )}
      </main>
    )
  } else {
    conteudo = (
      <main className="grade">
        <div className="area-moradores">
          <Moradores state={state} dispatch={dispatch}>
            <ChavesPix moradores={state.moradores} dispatch={dispatch} />
          </Moradores>
        </div>

        <div className="area-recibo">
          <Recibo state={state} saldos={saldos} transferencias={transferencias} dispatch={dispatch} />
        </div>

        <div className="area-form">
          <FormDespesa
            key={emEdicao ? emEdicao.id : 'nova'}
            moradores={state.moradores}
            despesa={emEdicao}
            onSalvar={salvarDespesa}
            onCancelar={() => setEmEdicao(null)}
          />
        </div>

        <div className="area-lista">
          <ListaDespesas
            despesas={state.despesas}
            moradores={state.moradores}
            editandoId={emEdicao?.id}
            onEditar={editar}
            onExcluir={excluir}
          />
        </div>

        <div className="area-categorias">
          <GastosPorCategoria despesas={state.despesas} />
        </div>
      </main>
    )
  }

  return (
    <div className="pagina">
      <Cabecalho onInicio={() => irPara(true)} mostrarInicio={!mostrarInicio} />
      {compartilhado && casa && (
        <BarraCasa casa={casa} status={status} erro={erro} linkConvite={linkConvite} />
      )}
      {conteudo}
      <Rodape
        compartilhado={compartilhado}
        onSair={aoSair}
        podeSair={compartilhado ? Boolean(casa) : !semMoradores}
      />
    </div>
  )
}
