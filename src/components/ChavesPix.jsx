import Avatar from './Avatar.jsx'
import SeloSimulacao from './SeloSimulacao.jsx'

export default function ChavesPix({ moradores, dispatch }) {
  return (
    <details className="chaves-pix">
      <summary>
        Chaves Pix dos moradores <SeloSimulacao>simuladas</SeloSimulacao>
      </summary>
      <p className="chaves-nota">
        Estas chaves são mockups criados para o projeto acadêmico. O Acerto gera cada uma no
        formato de chave aleatória, mas elas não existem em nenhum banco e não recebem pagamentos.
      </p>
      <ul className="chaves-lista">
        {moradores.map((m) => (
          <li key={m.id}>
            <span className="chave-nome">
              <Avatar nome={m.nome} pequeno />
              {m.nome}
            </span>
            <code className="chave-valor numero">{m.chavePix}</code>
            <button
              type="button"
              className="link"
              onClick={() => dispatch({ type: 'gerarNovaChave', id: m.id })}
              aria-label={`Gerar outra chave simulada para ${m.nome}`}
            >
              gerar outra
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
