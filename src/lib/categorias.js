export const CATEGORIAS = [
  { id: 'aluguel', nome: 'Moradia' },
  { id: 'contas', nome: 'Luz, água e internet' },
  { id: 'mercado', nome: 'Mercado' },
  { id: 'limpeza', nome: 'Limpeza' },
  { id: 'outros', nome: 'Outros' },
]

export function nomeCategoria(id) {
  const categoria = CATEGORIAS.find((c) => c.id === id)
  return categoria ? categoria.nome : 'Outros'
}
