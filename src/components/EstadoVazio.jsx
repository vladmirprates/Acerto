export default function EstadoVazio({ compartilhado, onExemplo, onContinuar }) {
  return (
    <section className="boas-vindas" aria-labelledby="titulo-inicio">
      <h2 id="titulo-inicio">Quem pagou o quê, e quanto cada um deve.</h2>
      <p className="boas-vindas-texto">
        Numa república ou numa casa de família, cada um paga uma conta diferente, e no fim do
        mês ninguém lembra mais quem está devendo. Anote aqui e o Acerto faz a conta com o
        menor número de transferências possível.
      </p>
      <ol className="passos">
        <li>
          <span className="passo-num numero">1</span>
          <span>
            {compartilhado
              ? 'Crie a casa, cadastre quem mora nela e mande o link para os outros.'
              : 'Cadastre quem mora na casa.'}
          </span>
        </li>
        <li>
          <span className="passo-num numero">2</span>
          <span>Lance cada despesa: valor, quem pagou e entre quem dividir.</span>
        </li>
        <li>
          <span className="passo-num numero">3</span>
          <span>Veja quem paga quem e marque quando o pix cair.</span>
        </li>
      </ol>
      <div className="boas-vindas-acoes">
        {onContinuar && (
          <button type="button" className="botao" onClick={onContinuar}>
            Voltar para as contas
          </button>
        )}
        <button type="button" className="botao botao-secundario" onClick={onExemplo}>
          Ver com dados de exemplo
        </button>
      </div>
    </section>
  )
}
