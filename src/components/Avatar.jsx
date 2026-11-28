const CORES = ['#5b6b5d', '#7a5c48', '#4f5d75', '#80602a', '#6b4f6b', '#3f6666', '#8c4f43']

function corDoNome(nome) {
  let soma = 0
  for (const letra of nome) soma = (soma * 31 + letra.charCodeAt(0)) % 997
  return CORES[soma % CORES.length]
}

export default function Avatar({ nome, pequeno = false }) {
  const inicial = nome.trim().charAt(0).toUpperCase() || '?'
  return (
    <span
      className={pequeno ? 'avatar avatar-pequeno' : 'avatar'}
      style={{ backgroundColor: corDoNome(nome) }}
      aria-hidden="true"
    >
      {inicial}
    </span>
  )
}
