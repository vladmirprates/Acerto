import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { criarExemplo, estadoVazio, reducer } from './estado.js'
import { carregarCasa, criarCasa as criarCasaNoBanco, sincronizar, UUID } from './repositorio.js'
import { criarCliente, supabaseConfigurado } from './supabase.js'
import { useEstadoSalvo } from './useEstadoSalvo.js'

const ULTIMA_CASA = 'acerto:casa'
const RECARGA_MS = 30000

// o código vai depois do "#", parte da URL que o navegador não envia a servidores
function casaDoLink() {
  const m = window.location.hash.match(/casa=([0-9a-f-]{36})/i)
  return m && UUID.test(m[1]) ? m[1].toLowerCase() : null
}

function lerUltimaCasa() {
  try {
    const id = localStorage.getItem(ULTIMA_CASA)
    return id && UUID.test(id) ? id : null
  } catch {
    return null
  }
}

function guardarUltimaCasa(id) {
  try {
    if (id) localStorage.setItem(ULTIMA_CASA, id)
    else localStorage.removeItem(ULTIMA_CASA)
  } catch {
    // sem localStorage o link continua funcionando
  }
}

function mensagemDeErro(erro) {
  if (/limite/i.test(erro.message)) return 'A casa atingiu o limite de registros desta versão.'
  if (/fetch|network/i.test(erro.message)) return 'Sem conexão com o servidor. A alteração não foi salva.'
  return 'Não foi possível salvar a alteração. Os dados foram recarregados.'
}

function useCasaLocal() {
  const [state, dispatch] = useEstadoSalvo()
  return {
    modo: 'local',
    state,
    dispatch,
    casa: null,
    status: 'local',
    erro: '',
    linkConvite: '',
    criarCasa: async (_nome, comExemplo) => {
      if (comExemplo) dispatch({ type: 'carregarExemplo' })
    },
    sair: () => dispatch({ type: 'limparTudo' }),
  }
}

function useCasaCompartilhada() {
  const [casaId, setCasaId] = useState(() => casaDoLink() ?? lerUltimaCasa())
  const [casa, setCasa] = useState(null)
  const [status, setStatus] = useState(casaId ? 'carregando' : 'sem-casa')
  const [erro, setErro] = useState('')
  const [state, aplicar] = useReducer(reducer, estadoVazio)

  const estadoRef = useRef(state)
  const fila = useRef(Promise.resolve())
  const pendentes = useRef(0)
  const recargaAdiada = useRef(false)
  const canal = useRef(null)

  const cliente = useMemo(() => (casaId ? criarCliente(casaId) : null), [casaId])

  const trocarEstado = useCallback((estado) => {
    estadoRef.current = estado
    aplicar({ type: 'substituir', estado })
  }, [])

  const recarregar = useCallback(async () => {
    if (!cliente) return
    // não sobrescreve o que ainda está sendo enviado
    if (pendentes.current > 0) {
      recargaAdiada.current = true
      return
    }
    try {
      const resultado = await carregarCasa(cliente, casaId)
      if (pendentes.current > 0) {
        recargaAdiada.current = true
        return
      }
      if (!resultado) {
        setStatus('nao-encontrada')
        setCasa(null)
        guardarUltimaCasa(null)
        return
      }
      setCasa(resultado.casa)
      trocarEstado(resultado.estado)
      setStatus('sincronizado')
      guardarUltimaCasa(casaId)
      if (casaDoLink() !== casaId) window.history.replaceState(null, '', `#casa=${casaId}`)
    } catch {
      setStatus((atual) => (atual === 'carregando' ? 'offline' : atual))
    }
  }, [cliente, casaId, trocarEstado])

  // carrega a casa e escuta as mudanças feitas em outros aparelhos
  useEffect(() => {
    if (!cliente) return undefined
    setStatus('carregando')
    recarregar()

    const ch = cliente
      .channel(`casa:${casaId}`, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'mudou' }, () => recarregar())
      .subscribe()
    canal.current = ch

    const aoVoltar = () => document.visibilityState === 'visible' && recarregar()
    document.addEventListener('visibilitychange', aoVoltar)
    const timer = setInterval(recarregar, RECARGA_MS)

    return () => {
      document.removeEventListener('visibilitychange', aoVoltar)
      clearInterval(timer)
      cliente.removeChannel(ch)
      canal.current = null
    }
  }, [cliente, casaId, recarregar])

  useEffect(() => {
    const aoMudarLink = () => {
      const id = casaDoLink()
      if (id && id !== casaId) setCasaId(id)
    }
    window.addEventListener('hashchange', aoMudarLink)
    return () => window.removeEventListener('hashchange', aoMudarLink)
  }, [casaId])

  // aplica na tela na hora e envia a diferença ao banco, uma alteração por vez
  const dispatch = useCallback(
    (action) => {
      if (!cliente) return
      const antes = estadoRef.current
      const depois = reducer(antes, action)
      if (depois === antes) return
      trocarEstado(depois)
      pendentes.current++
      setStatus('salvando')
      fila.current = fila.current
        .then(() => sincronizar(cliente, casaId, antes, depois))
        .then(() => {
          canal.current?.send({ type: 'broadcast', event: 'mudou', payload: {} })
          setErro('')
          setStatus('sincronizado')
        })
        .catch((e) => {
          setErro(mensagemDeErro(e))
          setStatus('erro')
          recargaAdiada.current = true
        })
        .finally(() => {
          pendentes.current--
          if (pendentes.current === 0 && recargaAdiada.current) {
            recargaAdiada.current = false
            recarregar()
          }
        })
    },
    [cliente, casaId, recarregar, trocarEstado],
  )

  const criarCasa = useCallback(
    async (nome, comExemplo) => {
      const id = crypto.randomUUID()
      const novoCliente = criarCliente(id)
      await criarCasaNoBanco(novoCliente, id, nome)
      if (comExemplo) await sincronizar(novoCliente, id, estadoVazio, criarExemplo())
      window.history.replaceState(null, '', `#casa=${id}`)
      guardarUltimaCasa(id)
      setErro('')
      setCasaId(id)
    },
    [],
  )

  const sair = useCallback(() => {
    guardarUltimaCasa(null)
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    trocarEstado(estadoVazio)
    setCasa(null)
    setStatus('sem-casa')
    setCasaId(null)
  }, [trocarEstado])

  const linkConvite = casaId
    ? `${window.location.origin}${window.location.pathname}#casa=${casaId}`
    : ''

  return { modo: 'compartilhado', state, dispatch, casa, status, erro, linkConvite, criarCasa, sair }
}

// a escolha é fixa no build, então o hook usado nunca muda entre renderizações
export const useCasa = supabaseConfigurado ? useCasaCompartilhada : useCasaLocal
