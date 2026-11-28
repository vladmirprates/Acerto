export default function Rodape({ compartilhado, onSair, podeSair }) {
  return (
    <footer className="rodape">
      <p>
        {compartilhado
          ? 'As contas ficam salvas no servidor e aparecem para todos que têm o link da casa.'
          : 'Os dados ficam salvos só neste navegador.'}
      </p>
      {podeSair && (
        <button type="button" className="link link-perigo" onClick={onSair}>
          {compartilhado ? 'Sair desta casa' : 'Limpar tudo'}
        </button>
      )}
    </footer>
  )
}
