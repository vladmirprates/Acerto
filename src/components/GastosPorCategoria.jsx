import { formatarReais } from '../lib/dinheiro.js'
import { nomeCategoria } from '../lib/categorias.js'
import { totalPorCategoria, totalGeral } from '../lib/acerto.js'

export default function GastosPorCategoria({ despesas }) {
  if (despesas.length === 0) return null

  const total = totalGeral(despesas)
  const linhas = totalPorCategoria(despesas)
    .filter((l) => l.total > 0)
    .sort((a, b) => b.total - a.total)

  return (
    <section className="secao" aria-labelledby="titulo-categorias">
      <h2 className="rotulo" id="titulo-categorias">
        Para onde foi o dinheiro
      </h2>
      <ul className="categorias">
        {linhas.map((l) => {
          const pct = total > 0 ? Math.round((l.total / total) * 100) : 0
          return (
            <li className="categoria" key={l.categoria}>
              <span className="cat-nome">{nomeCategoria(l.categoria)}</span>
              <div className="barra" aria-hidden="true">
                <span className="barra-cheia neutra" style={{ width: `${pct}%` }} />
              </div>
              <span className="cat-valor numero">
                {formatarReais(l.total)} <span className="cat-pct">{pct}%</span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
