import { gerarChaveSimulada } from './pix.js'
import { CATEGORIAS } from './categorias.js'
import { VALOR_MAXIMO } from './dinheiro.js'

export const estadoVazio = { moradores: [], despesas: [], pagamentos: [] }

function novoId() {
  return crypto.randomUUID()
}

function hoje() {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

function moradorEmUso(state, id) {
  return (
    state.despesas.some((d) => d.pagoPor === id || d.participantes.includes(id)) ||
    state.pagamentos.some((p) => p.de === id || p.para === id)
  )
}

export function nomeJaExiste(state, nome, ignorarId) {
  const alvo = nome.toLocaleLowerCase('pt-BR')
  return state.moradores.some(
    (m) => m.id !== ignorarId && m.nome.toLocaleLowerCase('pt-BR') === alvo,
  )
}

export function reducer(state, action) {
  switch (action.type) {
    case 'adicionarMorador': {
      const nome = (action.nome || '').trim()
      if (!nome || nomeJaExiste(state, nome)) return state
      return { ...state, moradores: [...state.moradores, { id: novoId(), nome, chavePix: gerarChaveSimulada() }] }
    }
    case 'renomearMorador': {
      const nome = (action.nome || '').trim()
      if (!nome || nomeJaExiste(state, nome, action.id)) return state
      return {
        ...state,
        moradores: state.moradores.map((m) => (m.id === action.id ? { ...m, nome } : m)),
      }
    }
    case 'gerarNovaChave':
      return {
        ...state,
        moradores: state.moradores.map((m) =>
          m.id === action.id ? { ...m, chavePix: gerarChaveSimulada() } : m,
        ),
      }
    case 'removerMorador':
      if (moradorEmUso(state, action.id)) return state
      return { ...state, moradores: state.moradores.filter((m) => m.id !== action.id) }

    case 'adicionarDespesa':
      return { ...state, despesas: [...state.despesas, { ...action.despesa, id: novoId() }] }
    case 'editarDespesa':
      return {
        ...state,
        despesas: state.despesas.map((d) =>
          d.id === action.despesa.id ? { ...action.despesa } : d,
        ),
      }
    case 'removerDespesa':
      return { ...state, despesas: state.despesas.filter((d) => d.id !== action.id) }

    case 'registrarPagamento':
      return {
        ...state,
        pagamentos: [
          ...state.pagamentos,
          {
            id: novoId(),
            de: action.de,
            para: action.para,
            valorCentavos: action.valorCentavos,
            data: hoje(),
          },
        ],
      }
    case 'removerPagamento':
      return { ...state, pagamentos: state.pagamentos.filter((p) => p.id !== action.id) }

    case 'substituir':
      return action.estado
    case 'carregarExemplo':
      return criarExemplo()
    case 'limparTudo':
      return estadoVazio
    default:
      return state
  }
}

export function criarExemplo() {
  const d = new Date()
  const mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  // não deixa o exemplo ter despesa com data no futuro
  const dia = (n) => `${mes}-${String(Math.min(n, d.getDate())).padStart(2, '0')}`

  const moradores = ['Paulo', 'Cláudia', 'Rafael', 'Beatriz'].map((nome) => ({
    id: novoId(),
    nome,
    chavePix: gerarChaveSimulada(),
  }))
  const [paulo, claudia, rafael, beatriz] = moradores.map((m) => m.id)
  const todos = [paulo, claudia, rafael, beatriz]

  const despesa = (descricao, valorCentavos, pagoPor, participantes, data, categoria) => ({
    id: novoId(),
    descricao,
    valorCentavos,
    pagoPor,
    participantes,
    data,
    categoria,
  })

  return {
    moradores,
    despesas: [
      despesa('Condomínio', 85000, paulo, todos, dia(5), 'aluguel'),
      despesa('Internet fibra', 12990, rafael, todos, dia(7), 'contas'),
      despesa('Conta de luz', 31290, claudia, todos, dia(10), 'contas'),
      despesa('Gás de cozinha', 13000, paulo, todos, dia(11), 'contas'),
      despesa('Compra do mês no mercado', 68740, claudia, todos, dia(12), 'mercado'),
      despesa('Farmácia', 9480, claudia, [claudia, beatriz], dia(14), 'outros'),
      despesa('Assinatura de streaming', 5590, beatriz, todos, dia(15), 'outros'),
      despesa('Produtos de limpeza', 7350, paulo, todos, dia(16), 'limpeza'),
    ],
    pagamentos: [],
  }
}

// o localStorage pode ter sido editado à mão ou vir de uma versão antiga
const idValido = (v) => typeof v === 'string' && /^[A-Za-z0-9-]{1,64}$/.test(v)
const chaveValida = (v) =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
const texto = (v, max) => typeof v === 'string' && v.trim() !== '' && v.length <= max
const centavos = (v) => Number.isSafeInteger(v) && v > 0 && v <= VALOR_MAXIMO
const dataIso = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

export function normalizarEstado(dados) {
  if (!dados || typeof dados !== 'object') return estadoVazio
  const lista = (v) => (Array.isArray(v) ? v : [])

  const moradores = lista(dados.moradores)
    .filter((m) => m && idValido(m.id) && texto(m.nome, 60))
    .map((m) => ({
      id: m.id,
      nome: m.nome,
      chavePix: chaveValida(m.chavePix) ? m.chavePix : gerarChaveSimulada(),
    }))
  const ids = new Set(moradores.map((m) => m.id))

  const despesas = lista(dados.despesas)
    .filter(
      (d) =>
        d &&
        idValido(d.id) &&
        texto(d.descricao, 200) &&
        centavos(d.valorCentavos) &&
        ids.has(d.pagoPor) &&
        Array.isArray(d.participantes) &&
        d.participantes.length > 0 &&
        d.participantes.every((p) => ids.has(p)) &&
        dataIso(d.data),
    )
    .map((d) => ({
      id: d.id,
      descricao: d.descricao,
      valorCentavos: d.valorCentavos,
      pagoPor: d.pagoPor,
      participantes: [...new Set(d.participantes)],
      data: d.data,
      categoria: CATEGORIAS.some((c) => c.id === d.categoria) ? d.categoria : 'outros',
    }))

  const pagamentos = lista(dados.pagamentos)
    .filter(
      (p) =>
        p &&
        idValido(p.id) &&
        ids.has(p.de) &&
        ids.has(p.para) &&
        p.de !== p.para &&
        centavos(p.valorCentavos) &&
        dataIso(p.data),
    )
    .map((p) => ({ id: p.id, de: p.de, para: p.para, valorCentavos: p.valorCentavos, data: p.data }))

  return { moradores, despesas, pagamentos }
}
