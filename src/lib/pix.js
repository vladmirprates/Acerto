// Pix copia e cola (BR Code, padrão EMV do Banco Central).
// As chaves são simuladas e não existem em nenhum banco.

const CIDADE_SIMULADA = 'SAO PAULO'
const TXID_SIMULADO = 'ACERTOSIMULADO'

export function gerarChaveSimulada() {
  return crypto.randomUUID()
}

// cada campo é ID (2 dígitos) + tamanho (2 dígitos) + valor
function campo(id, valor) {
  return id + String(valor.length).padStart(2, '0') + valor
}

// nome e cidade só aceitam ASCII
export function normalizarTexto(texto, limite) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, limite)
}

// CRC16-CCITT (polinômio 0x1021, início 0xFFFF), campo 63
export function crc16(texto) {
  let crc = 0xffff
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function montarPayloadPix({ chave, nome, valorCentavos, cidade = CIDADE_SIMULADA, txid = TXID_SIMULADO }) {
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', chave)
  const valor = (valorCentavos / 100).toFixed(2)

  const semCrc =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    campo('54', valor) +
    campo('58', 'BR') +
    campo('59', normalizarTexto(nome, 25) || 'MORADOR') +
    campo('60', normalizarTexto(cidade, 15) || 'BRASIL') +
    campo('62', campo('05', txid)) +
    '6304'

  return semCrc + crc16(semCrc)
}
