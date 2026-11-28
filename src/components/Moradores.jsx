import { useState } from 'react'
import { nomeJaExiste } from '../lib/estado.js'
import Avatar from './Avatar.jsx'

function contarLancamentos(state, id) {
  const despesas = state.despesas.filter(
    (d) => d.pagoPor === id || d.participantes.includes(id),
  ).length
  const pagamentos = state.pagamentos.filter((p) => p.de === id || p.para === id).length
  return { despesas, pagamentos }
}

function descreverLancamentos({ despesas, pagamentos }) {
  const partes = []
  if (despesas) partes.push(`${despesas} ${despesas === 1 ? 'despesa' : 'despesas'}`)
  if (pagamentos) partes.push(`${pagamentos} ${pagamentos === 1 ? 'pagamento' : 'pagamentos'}`)
  return partes.join(' e ')
}

function ChipMorador({ morador, state, dispatch, onAviso }) {
  const [editando, setEditando] = useState(false)
  const [rascunho, setRascunho] = useState(morador.nome)

  function abrirEdicao() {
    setRascunho(morador.nome)
    setEditando(true)
    onAviso('')
  }

  function salvar() {
    const limpo = rascunho.trim()
    if (!limpo || limpo === morador.nome) {
      setEditando(false)
      return
    }
    if (nomeJaExiste(state, limpo, morador.id)) {
      onAviso(`Já existe um morador chamado ${limpo}.`)
      return
    }
    dispatch({ type: 'renomearMorador', id: morador.id, nome: limpo })
    setEditando(false)
    onAviso('')
  }

  function remover() {
    const uso = contarLancamentos(state, morador.id)
    if (uso.despesas || uso.pagamentos) {
      onAviso(
        `${morador.nome} aparece em ${descreverLancamentos(uso)}. ` +
          'Exclua ou edite esses lançamentos antes de remover, senão as contas deixam de fechar.',
      )
      return
    }
    onAviso('')
    dispatch({ type: 'removerMorador', id: morador.id })
  }

  if (editando) {
    return (
      <li className="chip chip-editando">
        <Avatar nome={rascunho || morador.nome} pequeno />
        <input
          className="chip-input"
          value={rascunho}
          onChange={(e) => setRascunho(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              salvar()
            }
            if (e.key === 'Escape') {
              setEditando(false)
              onAviso('')
            }
          }}
          onBlur={salvar}
          maxLength={30}
          aria-label={`Novo nome para ${morador.nome}`}
          autoFocus
        />
      </li>
    )
  }

  return (
    <li className="chip">
      <Avatar nome={morador.nome} pequeno />
      <button
        type="button"
        className="chip-nome"
        onClick={abrirEdicao}
        title="Clique para renomear"
      >
        {morador.nome}
      </button>
      <button
        type="button"
        className="chip-remover"
        onClick={remover}
        aria-label={`Remover ${morador.nome}`}
        title={`Remover ${morador.nome}`}
      >
        ×
      </button>
    </li>
  )
}

export default function Moradores({ state, dispatch, children }) {
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  function adicionar(evento) {
    evento.preventDefault()
    const limpo = nome.trim()
    if (!limpo) {
      setErro('Digite um nome.')
      return
    }
    if (nomeJaExiste(state, limpo)) {
      setErro(`${limpo} já está na lista.`)
      return
    }
    dispatch({ type: 'adicionarMorador', nome: limpo })
    setNome('')
    setErro('')
  }

  return (
    <section className="secao" aria-labelledby="titulo-moradores">
      <h2 className="rotulo" id="titulo-moradores">
        Moradores
      </h2>

      {state.moradores.length > 0 && (
        <>
          <ul className="chips">
            {state.moradores.map((m) => (
              <ChipMorador
                key={m.id}
                morador={m}
                state={state}
                dispatch={dispatch}
                onAviso={setAviso}
              />
            ))}
          </ul>
          <p className="aviso-morador" aria-live="polite">
            {aviso}
          </p>
          <p className="dica">Clique no nome para renomear.</p>
        </>
      )}

      <form className="linha-form" onSubmit={adicionar} noValidate>
        <label className="sr-only" htmlFor="novo-morador">
          Nome do morador
        </label>
        <input
          id="novo-morador"
          type="text"
          value={nome}
          onChange={(e) => {
            setNome(e.target.value)
            if (erro) setErro('')
          }}
          placeholder="Nome de quem mora na casa"
          maxLength={30}
          autoComplete="off"
          aria-invalid={erro ? 'true' : undefined}
          aria-describedby={erro ? 'erro-morador' : undefined}
        />
        <button type="submit" className="botao">
          Adicionar
        </button>
      </form>
      <p className="erro" id="erro-morador" aria-live="polite">
        {erro}
      </p>
      {children}
    </section>
  )
}
