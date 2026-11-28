import { useEffect, useReducer } from 'react'
import { estadoVazio, normalizarEstado, reducer } from './estado.js'

const CHAVE = 'acerto:v1'

function carregar() {
  try {
    const bruto = localStorage.getItem(CHAVE)
    if (bruto) return normalizarEstado(JSON.parse(bruto))
  } catch {
    // dado corrompido: começa do zero
  }
  return estadoVazio
}

export function useEstadoSalvo() {
  const [state, dispatch] = useReducer(reducer, undefined, carregar)

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(state))
    } catch {
      // modo privado ou cota cheia: segue só na memória
    }
  }, [state])

  return [state, dispatch]
}
