import { useEffect, useState } from 'react'

const TEXTO_STATUS = {
  carregando: 'carregando…',
  salvando: 'salvando…',
  sincronizado: 'sincronizado',
  offline: 'sem conexão',
  erro: 'erro ao salvar',
}

export default function BarraCasa({ casa, status, erro, linkConvite }) {
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    if (!aviso) return undefined
    const timer = setTimeout(() => setAviso(''), 3000)
    return () => clearTimeout(timer)
  }, [aviso])

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(linkConvite)
      setAviso('Link copiado. Mande só para quem mora na casa.')
    } catch {
      setAviso('Não deu para copiar. Copie o endereço da barra do navegador.')
    }
  }

  return (
    <section className="barra-casa" aria-label="Casa compartilhada">
      <div className="barra-casa-linha">
        <p className="barra-casa-nome">
          <span className="rotulo">Casa</span>
          <strong>{casa.nome}</strong>
          <span className={`status-sync status-${status}`} role="status">
            {TEXTO_STATUS[status] ?? ''}
          </span>
        </p>
        <button type="button" className="botao botao-secundario botao-pequeno" onClick={copiarLink}>
          Convidar moradores
        </button>
      </div>
      <p className="aviso-barra" aria-live="polite">
        {aviso}
      </p>
      {erro && (
        <p className="erro-sync" role="alert">
          {erro}
        </p>
      )}
      <p className="nota-prototipo">
        <strong>Protótipo:</strong> o acesso é por link secreto, sem login. Quem tiver o link vê e
        edita as contas da casa. A versão final teria uma conta para cada morador.
      </p>
    </section>
  )
}
