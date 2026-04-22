// lib/pix.ts
// Gera payload PIX Copia e Cola (padrão EMV/BR Code)

export function gerarPixCopiaCola({
  chave,
  nome,
  cidade,
  valor,
  txid,
  descricao,
}: {
  chave: string
  nome: string
  cidade: string
  valor: number
  txid: string
  descricao?: string
}): string {
  const formatarCampo = (id: string, valor: string) => {
    const tamanho = valor.length.toString().padStart(2, '0')
    return `${id}${tamanho}${valor}`
  }

  const merchantAccountInfo = formatarCampo('00', 'BR.GOV.BCB.PIX') +
    formatarCampo('01', chave) +
    (descricao ? formatarCampo('02', descricao.substring(0, 72)) : '')

  const txidLimpo = txid.replace(/[^a-zA-Z0-9]/g, '').substring(0, 25) || '***'
  const nomeLimpo = nome.substring(0, 25).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const cidadeLimpa = cidade.substring(0, 15).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const valorStr = valor.toFixed(2)

  let payload =
    formatarCampo('00', '01') +                                          // payload format
    formatarCampo('26', merchantAccountInfo) +                           // merchant account
    formatarCampo('52', '0000') +                                        // merchant category
    formatarCampo('53', '986') +                                         // BRL
    formatarCampo('54', valorStr) +                                      // valor
    formatarCampo('58', 'BR') +                                          // país
    formatarCampo('59', nomeLimpo) +                                     // nome
    formatarCampo('60', cidadeLimpa) +                                   // cidade
    formatarCampo('62', formatarCampo('05', txidLimpo)) +               // txid
    '6304'                                                                // CRC placeholder

  // CRC16 CCITT
  payload += crc16(payload)
  return payload
}

function crc16(str: string): string {
  let crc = 0xffff
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
    }
  }
  return ((crc & 0xffff).toString(16).toUpperCase().padStart(4, '0'))
}

export function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
