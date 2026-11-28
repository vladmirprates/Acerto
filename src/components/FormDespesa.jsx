import { useState } from 'react'
import { lerValor, formatarReais, centavosParaTexto } from '../lib/dinheiro.js'
import { CATEGORIAS } from '../lib/categorias.js'
import { dividirValor } from '../lib/acerto.js'

function hoje() {
  const agora = new Date()
  const local = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

function valoresIniciais(despesa, moradores) {
  if (despesa) {
    return {
      descricao: despesa.descricao,
      valor: centavosParaTexto(despesa.valorCentavos),
      pagoPor: despesa.pagoPor,
      data: despesa.data,
      categoria: despesa.categoria,
      participantes: despesa.participantes,
    }
  }
  return {
    descricao: '',
    valor: '',
    pagoPor: moradores[0]?.id ?? '',
    data: hoje(),
    categoria: CATEGORIAS[0].id,
    participantes: moradores.map((m) => m.id),
  }
}

// o input date aceita anos com 5 ou 6 dígitos, que quebram a ordenação
const DATA_MIN = '2000-01-01'
const DATA_MAX = '2100-12-31'
function dataPermitida(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso >= DATA_MIN && iso <= DATA_MAX
}

function previaDivisao(centavos, quantidade) {
  if (!centavos || quantidade === 0) return ''
  const partes = dividirValor(centavos, quantidade)
  const maior = Math.max(...partes)
  const menor = Math.min(...partes)
  if (quantidade === 1) return `${formatarReais(maior)} fica com uma pessoa só`
  if (maior === menor) return `${formatarReais(maior)} para cada um`
  return `${formatarReais(menor)} a ${formatarReais(maior)} para cada um (sobra de centavos)`
}

export default function FormDespesa({ moradores, despesa, onSalvar, onCancelar }) {
  const [campos, setCampos] = useState(() => valoresIniciais(despesa, moradores))
  const [erros, setErros] = useState({})
  const editando = Boolean(despesa)

  // morador cadastrado com o formulário aberto entra marcado na divisão
  const [conhecidos, setConhecidos] = useState(() => moradores.map((m) => m.id))
  const recemChegados = moradores.map((m) => m.id).filter((id) => !conhecidos.includes(id))
  if (recemChegados.length > 0) {
    setConhecidos([...conhecidos, ...recemChegados])
    if (!editando) {
      setCampos((atual) => ({
        ...atual,
        pagoPor: atual.pagoPor || recemChegados[0],
        participantes: [...atual.participantes, ...recemChegados],
      }))
    }
  }

  const idsValidos = new Set(moradores.map((m) => m.id))
  const participantes = campos.participantes.filter((id) => idsValidos.has(id))
  const centavos = lerValor(campos.valor)

  function alterar(campo, valor) {
    setCampos((atual) => ({ ...atual, [campo]: valor }))
    if (erros[campo]) setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  function alternarParticipante(id) {
    const marcado = participantes.includes(id)
    alterar(
      'participantes',
      marcado ? participantes.filter((p) => p !== id) : [...participantes, id],
    )
  }

  function validar() {
    const novos = {}
    if (!campos.descricao.trim()) novos.descricao = 'Diga o que foi pago.'
    if (!centavos || centavos <= 0) novos.valor = 'Valor inválido. Use algo como 89,90.'
    if (campos.data && !dataPermitida(campos.data)) novos.data = 'Use uma data entre 2000 e 2100.'
    if (!idsValidos.has(campos.pagoPor)) novos.pagoPor = 'Escolha quem pagou.'
    if (participantes.length === 0) novos.participantes = 'Marque pelo menos uma pessoa.'
    return novos
  }

  function enviar(evento) {
    evento.preventDefault()
    const novos = validar()
    setErros(novos)
    if (Object.keys(novos).length > 0) return

    onSalvar({
      descricao: campos.descricao.trim(),
      valorCentavos: centavos,
      pagoPor: campos.pagoPor,
      data: campos.data || hoje(),
      categoria: campos.categoria,
      participantes,
    })

    if (!editando) {
      // mantém quem pagou, data e categoria para o próximo lançamento
      setCampos((atual) => ({ ...atual, descricao: '', valor: '' }))
    }
  }

  const previa = previaDivisao(centavos, participantes.length)

  return (
    <section
      className={editando ? 'secao secao-editando' : 'secao'}
      id="nova-despesa"
      aria-labelledby="titulo-form"
    >
      <h2 className="rotulo" id="titulo-form">
        {editando ? 'Editando despesa' : 'Nova despesa'}
      </h2>

      <form className="form-despesa" onSubmit={enviar} noValidate>
        <div className="campo campo-largo">
          <label htmlFor="desc">O que foi pago</label>
          <input
            id="desc"
            type="text"
            value={campos.descricao}
            onChange={(e) => alterar('descricao', e.target.value)}
            placeholder="Ex.: conta de luz de outubro"
            maxLength={60}
            autoComplete="off"
            aria-invalid={erros.descricao ? 'true' : undefined}
            aria-describedby="erro-desc"
          />
          <p className="erro" id="erro-desc" aria-live="polite">
            {erros.descricao}
          </p>
        </div>

        <div className="campo">
          <label htmlFor="valor">Valor (R$)</label>
          <input
            id="valor"
            className="numero"
            type="text"
            inputMode="decimal"
            value={campos.valor}
            onChange={(e) => alterar('valor', e.target.value)}
            placeholder="0,00"
            autoComplete="off"
            aria-invalid={erros.valor ? 'true' : undefined}
            aria-describedby="erro-valor"
          />
          <p className="erro" id="erro-valor" aria-live="polite">
            {erros.valor}
          </p>
        </div>

        <div className="campo">
          <label htmlFor="pagou">Quem pagou</label>
          <select
            id="pagou"
            value={campos.pagoPor}
            onChange={(e) => alterar('pagoPor', e.target.value)}
            aria-invalid={erros.pagoPor ? 'true' : undefined}
            aria-describedby="erro-pagou"
          >
            {!idsValidos.has(campos.pagoPor) && <option value="">Escolha</option>}
            {moradores.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
          <p className="erro" id="erro-pagou" aria-live="polite">
            {erros.pagoPor}
          </p>
        </div>

        <div className="campo">
          <label htmlFor="data">Data</label>
          <input
            id="data"
            className="numero"
            type="date"
            min={DATA_MIN}
            max={DATA_MAX}
            value={campos.data}
            onChange={(e) => alterar('data', e.target.value)}
            aria-invalid={erros.data ? 'true' : undefined}
            aria-describedby="erro-data"
          />
          <p className="erro" id="erro-data" aria-live="polite">
            {erros.data}
          </p>
        </div>

        <div className="campo">
          <label htmlFor="categoria">Categoria</label>
          <select
            id="categoria"
            value={campos.categoria}
            onChange={(e) => alterar('categoria', e.target.value)}
          >
            {CATEGORIAS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="campo campo-largo divisao" aria-describedby="erro-participantes">
          <legend>Dividir entre</legend>
          <div className="checks">
            {moradores.map((m) => (
              <label className="check" key={m.id}>
                <input
                  type="checkbox"
                  checked={participantes.includes(m.id)}
                  onChange={() => alternarParticipante(m.id)}
                />
                <span>{m.nome}</span>
              </label>
            ))}
          </div>
          <div className="atalhos">
            <button
              type="button"
              className="link"
              onClick={() => alterar('participantes', moradores.map((m) => m.id))}
            >
              todos
            </button>
            <button type="button" className="link" onClick={() => alterar('participantes', [])}>
              ninguém
            </button>
          </div>
          <p className="erro" id="erro-participantes" aria-live="polite">
            {erros.participantes}
          </p>
        </fieldset>

        <div className="rodape-form campo-largo">
          <p className="previa numero" aria-live="polite">
            {previa}
          </p>
          <div className="botoes">
            {editando && (
              <button type="button" className="botao botao-secundario" onClick={onCancelar}>
                Cancelar
              </button>
            )}
            <button type="submit" className="botao">
              {editando ? 'Salvar alterações' : 'Lançar despesa'}
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
