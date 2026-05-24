import { BEAD_COLORS, findClosestBeadColor, type BeadColor } from './beadColors'

export interface PixelCell {
  x: number
  y: number
  r: number
  g: number
  b: number
  colorName: string
  colorHex: string
}

export interface PixelGrid {
  width: number
  height: number
  pixelSize: number
  cells: PixelCell[][]
  usedColors: Map<string, { color: BeadColor; count: number }>
  totalBeads: number
}

export interface CropRect {
  left: number
  top: number
  right: number
  bottom: number
}

export function autoTrimSource(
  source: HTMLImageElement | HTMLCanvasElement,
  threshold = 10,
): CropRect | null {
  const canvas = document.createElement('canvas')
  const maxPreview = 200
  const pw = Math.min(source instanceof HTMLImageElement ? source.naturalWidth : source.width, maxPreview)
  const ph = Math.min(source instanceof HTMLImageElement ? source.naturalHeight : source.height, maxPreview)
  const ratio = (source instanceof HTMLImageElement ? source.naturalWidth : source.width) / pw

  canvas.width = pw
  canvas.height = ph
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(source, 0, 0, pw, ph)
  const data = ctx.getImageData(0, 0, pw, ph).data

  function colorDistance(i: number, j: number): number {
    const a = i * 4, b = j * 4
    return Math.abs(data[a] - data[b]) + Math.abs(data[a + 1] - data[b + 1]) + Math.abs(data[a + 2] - data[b + 2])
  }

  function isUniformRegion(startY: number, endY: number, startX: number, endX: number): boolean {
    let totalDiff = 0
    let count = 0
    const sampleStep = Math.max(1, Math.floor((endX - startX) / 10))
    for (let y = startY; y < endY; y += sampleStep) {
      for (let x = startX; x < endX; x += sampleStep) {
        const idx = y * pw + x
        if (x + 1 < endX) {
          totalDiff += colorDistance(idx, idx + 1)
          count++
        }
        if (y + 1 < endY) {
          totalDiff += colorDistance(idx, idx + pw)
          count++
        }
      }
    }
    return count > 0 && (totalDiff / count) < threshold
  }

  let top = 0, bottom = ph - 1, left = 0, right = pw - 1

  while (top < bottom && isUniformRegion(top, top + 1, 0, pw)) top++
  while (bottom > top && isUniformRegion(bottom, bottom + 1, 0, pw)) bottom--
  while (left < right && isUniformRegion(0, ph, left, left + 1)) left++
  while (right > left && isUniformRegion(0, ph, right, right + 1)) right++

  const margin = 1
  top = Math.max(0, top - margin)
  left = Math.max(0, left - margin)
  bottom = Math.min(ph - 1, bottom + margin)
  right = Math.min(pw - 1, right + margin)

  const contentW = right - left + 1
  const contentH = bottom - top + 1
  const totalArea = pw * ph

  if (contentW * contentH < totalArea * 0.05 || contentW * contentH > totalArea * 0.98) {
    return null
  }

  return {
    left: Math.round(left * ratio),
    top: Math.round(top * ratio),
    right: Math.round(right * ratio),
    bottom: Math.round(bottom * ratio),
  }
}

export function pixelateImage(
  source: HTMLImageElement | HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number
): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')!

  ctx.imageSmoothingEnabled = false
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight)

  return ctx.getImageData(0, 0, targetWidth, targetHeight)
}

export function imageDataToPixelCells(
  imageData: ImageData,
  palette: BeadColor[] = BEAD_COLORS
): { cells: PixelCell[][]; usedColors: Map<string, { color: BeadColor; count: number }> } {
  const { width, height } = imageData
  const cells: PixelCell[][] = []
  const usedColors = new Map<string, { color: BeadColor; count: number }>()

  for (let y = 0; y < height; y++) {
    const row: PixelCell[] = []
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      const r = imageData.data[idx]
      const g = imageData.data[idx + 1]
      const b = imageData.data[idx + 2]
      const a = imageData.data[idx + 3]

      if (a < 128) {
        row.push({
          x,
          y,
          r: 255,
          g: 255,
          b: 255,
          colorName: '白色',
          colorHex: '#FFFFFF',
        })
        continue
      }

      const closest = findClosestBeadColor(r, g, b, palette)

      const existing = usedColors.get(closest.name)
      if (existing) {
        existing.count++
      } else {
        usedColors.set(closest.name, { color: closest, count: 1 })
      }

      row.push({
        x,
        y,
        r: closest.rgb[0],
        g: closest.rgb[1],
        b: closest.rgb[2],
        colorName: closest.name,
        colorHex: closest.hex,
      })
    }
    cells.push(row)
  }

  return { cells, usedColors }
}

export function buildPixelGrid(
  source: HTMLImageElement | HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  palette: BeadColor[] = BEAD_COLORS,
  cropRect?: CropRect | null,
): PixelGrid {
  let sx = 0, sy = 0, sw = source instanceof HTMLImageElement ? source.naturalWidth : source.width
  let sh = source instanceof HTMLImageElement ? source.naturalHeight : source.height

  if (cropRect) {
    sx = cropRect.left
    sy = cropRect.top
    sw = cropRect.right - cropRect.left
    sh = cropRect.bottom - cropRect.top
  }

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight)
  const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight)

  const { cells, usedColors } = imageDataToPixelCells(imageData, palette)

  const totalBeads = Array.from(usedColors.values()).reduce(
    (sum, { count }) => sum + count,
    0
  )

  return {
    width: targetWidth,
    height: targetHeight,
    pixelSize: 1,
    cells,
    usedColors,
    totalBeads,
  }
}

export function renderPixelGridToCanvas(
  grid: PixelGrid,
  canvas: HTMLCanvasElement,
  cellSize: number,
  showGrid: boolean = true,
  showSymbols: boolean = true,
  showCoords: boolean = false,
  showHeavyGrid: boolean = false,
): void {
  const { width, height, cells } = grid
  const labelMargin = showCoords ? 24 : 0
  const totalW = width * cellSize + labelMargin
  const totalH = height * cellSize + labelMargin

  canvas.width = totalW
  canvas.height = totalH
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, totalW, totalH)

  const offsetX = labelMargin
  const offsetY = labelMargin

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = cells[y][x]
      ctx.fillStyle = cell.colorHex
      ctx.fillRect(offsetX + x * cellSize, offsetY + y * cellSize, cellSize, cellSize)

      if (showGrid) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)'
        ctx.lineWidth = 0.5
        ctx.strokeRect(offsetX + x * cellSize, offsetY + y * cellSize, cellSize, cellSize)
      }

      if (showHeavyGrid && (x + 1) % 5 === 0 && x < width - 1) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(offsetX + (x + 1) * cellSize + 0.5, offsetY)
        ctx.lineTo(offsetX + (x + 1) * cellSize + 0.5, offsetY + height * cellSize)
        ctx.stroke()
      }
      if (showHeavyGrid && (y + 1) % 5 === 0 && y < height - 1) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(offsetX, offsetY + (y + 1) * cellSize + 0.5)
        ctx.lineTo(offsetX + width * cellSize, offsetY + (y + 1) * cellSize + 0.5)
        ctx.stroke()
      }

      if (showSymbols && cellSize >= 16) {
        ctx.fillStyle = getContrastColor(cell.r, cell.g, cell.b)
        ctx.font = `${Math.max(8, cellSize * 0.4)}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const symbol = getColorSymbol(cell.colorName)
        ctx.fillText(
          symbol,
          offsetX + x * cellSize + cellSize / 2,
          offsetY + y * cellSize + cellSize / 2,
        )
      }
    }
  }

  if (showCoords) {
    ctx.fillStyle = '#666'
    ctx.font = `${Math.min(11, cellSize * 0.65)}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    for (let x = 0; x < width; x++) {
      if (x % 5 !== 0 && cellSize < 16) continue
      ctx.fillText(
        String(x + 1),
        offsetX + x * cellSize + cellSize / 2,
        offsetY - 12,
      )
    }

    ctx.textAlign = 'right'
    for (let y = 0; y < height; y++) {
      if (y % 5 !== 0 && cellSize < 10) continue
      ctx.fillText(
        String(y + 1),
        offsetX - 4,
        offsetY + y * cellSize + cellSize / 2 + 1,
      )
    }

    ctx.strokeStyle = '#ccc'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(offsetX, 0)
    ctx.lineTo(offsetX, totalH)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, offsetY)
    ctx.lineTo(totalW, offsetY)
    ctx.stroke()
  }
}

const SYMBOL_MAP: Record<string, string> = {
  '白色': 'W',
  '黑色': 'B',
  '灰色': 'G',
  '深灰': 'DG',
  '浅灰': 'LG',
  '红色': 'R',
  '深红': 'DR',
  '粉色': 'P',
  '深粉': 'DP',
  '浅粉': 'LP',
  '橙色': 'O',
  '深橙': 'DO',
  '黄色': 'Y',
  '浅黄': 'LY',
  '金色': 'GD',
  '绿色': 'GN',
  '深绿': 'DGn',
  '浅绿': 'LGn',
  '草绿': 'GG',
  '薄荷绿': 'MT',
  '蓝色': 'BL',
  '深蓝': 'DB',
  '浅蓝': 'LB',
  '天蓝': 'SB',
  '紫色': 'PR',
  '深紫': 'DPR',
  '浅紫': 'LPR',
  '薰衣草': 'LV',
  '棕色': 'BR',
  '深棕': 'DBR',
  '浅棕': 'LBR',
  '肤色': 'SK',
  '奶油': 'CR',
  '荧光粉': 'NP',
  '荧光绿': 'NG',
  '荧光黄': 'NY',
  '荧光橙': 'NO',
  '青色': 'CY',
  '深青': 'DC',
  '玫红': 'MR',
  '桃红': 'PC',
  '杏色': 'AP',
  '蓝灰': 'BG',
  '哑光黑': 'MB',
  '哑光白': 'MW',
  '铁锈红': 'RS',
  '橄榄绿': 'OL',
  '海军蓝': 'NV',
  '酒红': 'WN',
  '透明/夜光': 'GL',
}

function getColorSymbol(name: string): string {
  return SYMBOL_MAP[name] || name.charAt(0)
}

function getContrastColor(r: number, g: number, b: number): string {
  const brightness = (r * 299 + g * 587 + b * 114) / 1000
  return brightness > 150 ? '#1A1A1A' : '#FFFFFF'
}

export function clonePixelGrid(grid: PixelGrid): PixelGrid {
  return {
    ...grid,
    cells: grid.cells.map((row) => row.map((cell) => ({ ...cell }))),
    usedColors: new Map(
      Array.from(grid.usedColors.entries()).map(([k, v]) => [k, { ...v }])
    ),
  }
}

export function recalcUsedColors(
  cells: PixelCell[][],
): { usedColors: Map<string, { color: BeadColor; count: number }>; totalBeads: number } {
  const usedColors = new Map<string, { color: BeadColor; count: number }>()
  let totalBeads = 0

  for (const row of cells) {
    for (const cell of row) {
      totalBeads++
      const existing = usedColors.get(cell.colorName)
      if (existing) {
        existing.count++
      } else {
        const color = BEAD_COLORS.find((c) => c.name === cell.colorName) || {
          name: cell.colorName,
          hex: cell.colorHex,
          rgb: [cell.r, cell.g, cell.b] as [number, number, number],
        }
        usedColors.set(cell.colorName, { color, count: 1 })
      }
    }
  }

  return { usedColors, totalBeads }
}

export function setCellInGrid(
  grid: PixelGrid,
  x: number,
  y: number,
  beadColor: BeadColor,
): PixelGrid {
  const newCells = grid.cells.map((row) => row.map((cell) => ({ ...cell })))
  newCells[y][x] = {
    x,
    y,
    r: beadColor.rgb[0],
    g: beadColor.rgb[1],
    b: beadColor.rgb[2],
    colorName: beadColor.name,
    colorHex: beadColor.hex,
  }

  const { usedColors, totalBeads } = recalcUsedColors(newCells)

  return {
    ...grid,
    cells: newCells,
    usedColors,
    totalBeads,
  }
}

export function fillCellsInGrid(
  grid: PixelGrid,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  beadColor: BeadColor,
): PixelGrid {
  const minX = Math.max(0, Math.min(x1, x2))
  const maxX = Math.min(grid.width - 1, Math.max(x1, x2))
  const minY = Math.max(0, Math.min(y1, y2))
  const maxY = Math.min(grid.height - 1, Math.max(y1, y2))

  const newCells = grid.cells.map((row) => row.map((cell) => ({ ...cell })))

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      newCells[y][x] = {
        x,
        y,
        r: beadColor.rgb[0],
        g: beadColor.rgb[1],
        b: beadColor.rgb[2],
        colorName: beadColor.name,
        colorHex: beadColor.hex,
      }
    }
  }

  const { usedColors, totalBeads } = recalcUsedColors(newCells)

  return {
    ...grid,
    cells: newCells,
    usedColors,
    totalBeads,
  }
}
