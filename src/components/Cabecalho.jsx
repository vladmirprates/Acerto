export default function Cabecalho({ onInicio, mostrarInicio }) {
  return (
    <header className="cabecalho">
      <h1 className="marca">
        <button type="button" className="marca-botao" onClick={onInicio} title="Ir para o início">
          <span className="marca-texto">acerto.</span>
        </button>
      </h1>
      <p className="subtitulo">as contas da casa, sem planilha e sem climão</p>
      {mostrarInicio && (
        <nav className="cabecalho-nav" aria-label="Navegação">
          <button type="button" className="link" onClick={onInicio}>
            início
          </button>
        </nav>
      )}
    </header>
  )
}
