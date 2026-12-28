import qrcode from 'qrcode-generator'

/** Draws a QR code as one SVG path, with the quiet border scanners need. */
export function qrSvg(text: string): string {
  const code = qrcode(0, 'M')
  code.addData(text)
  code.make()
  const size = code.getModuleCount()
  let path = ''
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) if (code.isDark(row, col)) path += `M${col + 4} ${row + 4}h1v1h-1z`
  }
  const side = size + 8
  return `<svg viewBox="0 0 ${side} ${side}" role="img" aria-label="QR code to play on your phone" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="#141516" d="${path}"/></svg>`
}
