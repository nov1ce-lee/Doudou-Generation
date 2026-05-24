import { useRef } from 'react'
import { renderPixelGridToCanvas } from '../utils/pixelate'
import type { PixelGrid } from '../utils/pixelate'

interface ExportPanelProps {
  pixelGrid: PixelGrid | null
  showGrid: boolean
  showSymbols: boolean
  showCoords: boolean
  showHeavyGrid: boolean
}

export default function ExportPanel({
  pixelGrid,
  showGrid,
  showSymbols,
  showCoords,
  showHeavyGrid,
}: ExportPanelProps) {
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null)

  const exportPNG = () => {
    if (!pixelGrid) return
    const canvas = document.createElement('canvas')
    renderPixelGridToCanvas(pixelGrid, canvas, 24, showGrid, showSymbols, showCoords, showHeavyGrid)
    const link = document.createElement('a')
    link.download = `doudou-pattern-${pixelGrid.width}x${pixelGrid.height}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const exportSVG = () => {
    if (!pixelGrid) return
    const { width, height, cells } = pixelGrid
    const cellSize = 20
    const labelMargin = showCoords ? 24 : 0
    const totalW = width * cellSize + labelMargin
    const totalH = height * cellSize + labelMargin

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">`
    svg += `<rect width="${totalW}" height="${totalH}" fill="white"/>`

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const cell = cells[y][x]
        svg += `<rect x="${labelMargin + x * cellSize}" y="${labelMargin + y * cellSize}" width="${cellSize}" height="${cellSize}" fill="${cell.colorHex}"`
        if (showGrid) {
          svg += ` stroke="rgba(0,0,0,0.15)" stroke-width="0.5"`
        }
        svg += '/>'

        if (showSymbols) {
          svg += `<text x="${labelMargin + x * cellSize + cellSize / 2}" y="${labelMargin + y * cellSize + cellSize / 2 + 3}" text-anchor="middle" font-size="7" fill="rgba(0,0,0,0.4)" font-family="sans-serif">${cell.colorName.charAt(0)}</text>`
        }
      }
    }

    if (showHeavyGrid) {
      for (let x = 5; x < width; x += 5) {
        svg += `<line x1="${labelMargin + x * cellSize + 0.5}" y1="${labelMargin}" x2="${labelMargin + x * cellSize + 0.5}" y2="${labelMargin + height * cellSize}" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"/>`
      }
      for (let y = 5; y < height; y += 5) {
        svg += `<line x1="${labelMargin}" y1="${labelMargin + y * cellSize + 0.5}" x2="${labelMargin + width * cellSize}" y2="${labelMargin + y * cellSize + 0.5}" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"/>`
      }
    }

    if (showCoords) {
      for (let x = 0; x < width; x++) {
        if (x % 5 !== 0) continue
        svg += `<text x="${labelMargin + x * cellSize + cellSize / 2}" y="${labelMargin - 8}" text-anchor="middle" font-size="9" fill="#666" font-family="sans-serif">${x + 1}</text>`
      }
      for (let y = 0; y < height; y++) {
        if (y % 5 !== 0) continue
        svg += `<text x="${labelMargin - 4}" y="${labelMargin + y * cellSize + cellSize / 2 + 2}" text-anchor="end" font-size="9" fill="#666" font-family="sans-serif">${y + 1}</text>`
      }
      svg += `<line x1="${labelMargin}" y1="0" x2="${labelMargin}" y2="${totalH}" stroke="#ccc" stroke-width="1"/>`
      svg += `<line x1="0" y1="${labelMargin}" x2="${totalW}" y2="${labelMargin}" stroke="#ccc" stroke-width="1"/>`
    }

    svg += '</svg>'

    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const link = document.createElement('a')
    link.download = `doudou-pattern-${pixelGrid.width}x${pixelGrid.height}.svg`
    link.href = URL.createObjectURL(blob)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const exportCSV = () => {
    if (!pixelGrid) return
    const { cells } = pixelGrid
    const header = [''].concat(Array.from({ length: cells[0].length }, (_, x) => String(x + 1))).join(',')
    const csvRows = [header]
    for (let y = 0; y < cells.length; y++) {
      csvRows.push([String(y + 1)].concat(cells[y].map((c) => c.colorName)).join(','))
    }
    const csv = csvRows.join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.download = `doudou-colors-${pixelGrid.width}x${pixelGrid.height}.csv`
    link.href = URL.createObjectURL(blob)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const printPattern = () => {
    if (!pixelGrid) return
    const canvas = document.createElement('canvas')
    renderPixelGridToCanvas(pixelGrid, canvas, 24, true, true, showCoords, showHeavyGrid)
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(`
      <html>
        <head><title>拼豆图纸 - ${pixelGrid.width}×${pixelGrid.height}</title>
        <style>
          body { display:flex; flex-direction:column; align-items:center; padding:20px; font-family:sans-serif; }
          img { max-width:100%; }
          h2 { margin-bottom:10px; }
          .stats { margin-bottom:16px; color:#666; }
          @media print { .stats { display:block; } }
        </style>
        </head>
        <body>
          <h2>拼豆图纸 ${pixelGrid.width}×${pixelGrid.height}</h2>
          <div class="stats">总豆数: ${pixelGrid.totalBeads} | 颜色数: ${pixelGrid.usedColors.size}</div>
          <img src="${canvas.toDataURL('image/png')}" />
        </body>
      </html>
    `)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }

  if (!pixelGrid) return null

  return (
    <div className="export-panel">
      <h4>📥 导出图纸</h4>
      <div className="export-buttons">
        <button className="btn-export" onClick={exportPNG}>
          🖼️ PNG
        </button>
        <button className="btn-export" onClick={exportSVG}>
          📐 SVG
        </button>
        <button className="btn-export" onClick={exportCSV}>
          📊 CSV色表
        </button>
        <button className="btn-export" onClick={printPattern}>
          🖨️ 打印
        </button>
      </div>
      <canvas ref={hiddenCanvasRef} hidden />
    </div>
  )
}
