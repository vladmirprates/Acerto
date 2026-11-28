import { useState } from 'react'

export default function NovaCasa({ naoEncontrada, semConexao, onCriar }) {
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function criar(evento) {
    evento.preventDefault()
    const limpo = nome.trim()
    if (!limpo) {
      setErro('Dê um nome para a casa.')
      return
    }
    setEnviando(true)
    setErro('')
    try {
      await onCriar(limpo)
    } catch {
      setErro('Não foi possível criar a casa. Confira a conexão e tente de novo.')
      setEnviando(false)
    }
  }

  return (
    <section className="secao" aria-labelledby="titulo-nova-casa">
      <h2 className="rotulo" id="titulo-nova-casa">
        Nova casa
      </h2>
      {naoEncontrada && (
        <p className="erro-sync" role="alert">
          Não existe casa com esse link. Confira se ele foi copiado inteiro ou crie uma nova.
        </p>
      )}
      {semConexao && (
        <p className="erro-sync" role="alert">
          Sem conexão com o servidor agora. Tente de novo em instantes.
        </p>
      )}
      <form className="linha-form" onSubmit={criar} noValidate>
        <label className="sr-only" htmlFor="nome-casa">
          Nome da casa
        </label>
        <input
          id="nome-casa"
          type="text"
          value={nome}
          onChange={(e) => {
            setNome(e.target.value)
            if (erro) setErro('')
          }}
          placeholder="Ex.: Casa da família Souza"
          maxLength={60}
          autoComplete="off"
          aria-invalid={erro ? 'true' : undefined}
          aria-describedby="erro-casa"
        />
        <button type="submit" className="botao" disabled={enviando}>
          {enviando ? 'Criando…' : 'Criar casa'}
        </button>
      </form>
      <p className="erro" id="erro-casa" aria-live="polite">
        {erro}
      </p>
      <p className="dica dica-solta">
        Depois de criar, use “Convidar moradores” para mandar o link para quem mora com você.
      </p>
    </section>
  )
}
