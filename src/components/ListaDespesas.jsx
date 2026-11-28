import { useState } from 'react'
import { formatarReais } from '../lib/dinheiro.js'
import { CATEGORIAS, nomeCategoria } from '../lib/categorias.js'

function dataCurta(iso) {
  const [, mes, dia] = iso.split('-')
  return `${dia}/${mes}`
}

export default function ListaDespesas({ despesas, moradores, editandoId, onEditar, onExcluir }) {
  const [filtro, setFiltro] = useState('todas')

  const nomes = Object.fromEntries(moradores.map((m) => [m.id, m.nome]))
  const visiveis = despesas
    .filter((d) => filtro === 'todas' || d.categoria === filtro)
    .sort((a, b) => b.data.localeCompare(a.data))

  return (
    <section className="secao" aria-labelledby="titulo-lista">
      <div className="cabeca-secao">
        <h2 className="rotulo" id="titulo-lista">
          Lançamentos <span className="contagem numero">{despesas.length}</span>
        </h2>
        {despesas.length > 0 && (
          <div className="filtro">
            <label htmlFor="filtro-categoria">Mostrar</label>
            <select
              id="filtro-categoria"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            >
              <option value="todas">todas</option>
              {CATEGORIAS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {despesas.length === 0 ? (
        <p className="vazio">Nenhuma despesa lançada. Comece pela conta mais recente.</p>
      ) : visiveis.length === 0 ? (
        <p className="vazio">Nada nessa categoria.</p>
      ) : (
        <ul className="lancamentos">
          {visiveis.map((d) => (
            <li
              key={d.id}
              className={d.id === editandoId ? 'lancamento lancamento-ativo' : 'lancamento'}
            >
              <span className="lanc-data numero">{dataCurta(d.data)}</span>
              <div className="lanc-info">
                <span className="lanc-desc">{d.descricao}</span>
                <span className="lanc-meta">
                  {nomeCategoria(d.categoria)} · pago por {nomes[d.pagoPor] ?? '?'} ·{' '}
                  {d.participantes.length === moradores.length
                    ? 'todos'
                    : `entre ${d.participantes.length}`}
                </span>
              </div>
              <span className="lanc-valor numero">{formatarReais(d.valorCentavos)}</span>
              <div className="lanc-acoes">
                <button type="button" className="link" onClick={() => onEditar(d)}>
                  editar
                </button>
                <button type="button" className="link link-perigo" onClick={() => onExcluir(d)}>
                  excluir
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
