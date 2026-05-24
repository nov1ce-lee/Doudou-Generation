import { useRef, useEffect, useState, useCallback } from 'react'
import type { PixelGrid } from '../utils/pixelate'
import { renderPixelGridToCanvas } from '../utils/pixelate'
import type { EditMode } from './EditingToolbar'
import type { BeadColor } from '../utils/beadColors'
import { BEAD_COLORS } from '../utils/beadColors'

interface PixelCanvasProps {
  pixelGrid: PixelGrid | null
  cellSize: number
  showGrid: boolean
  showSymbols: boolean
  showCoords: boolean
  showHeavyGrid: boolean
  editMode: EditMode
  selectedColor: BeadColor | null
  onPaintStrokeStart: () => void
  onPaintStrokeEnd: () => void
  onPaintCell: (x: number, y: number, color: BeadColor) => void
  onSinglePaint: (x: number, y: number, color: BeadColor) => void
  onFillSelection: (x1: number, y1: number, x2: number, y2: number, color: BeadColor) => void
  onEditModeChange: (mode: EditMode) => void
  onColorChange: (color: BeadColor) => void
  onUndo: () => void
  onSave: () => void
  onToggleFullscreen: () => void
  onShowSymbolsChange: (s: boolean) => void
  onShowGridChange: (s: boolean) => void
  onCellSizeChange: (s: number) => void
}

const KEY_MAP: Record<string, EditMode> = {
  'g': 'pan',
  'p': 'paint',
  's': 'select',
}

function getLabelMargin(showCoords: boolean) {
  return showCoords ? 24 : 0
}

export default function PixelCanvas({
  pixelGrid,
  cellSize,
  showGrid,
  showSymbols,
  showCoords,
  showHeavyGrid,
  editMode,
  selectedColor,
  onPaintStrokeStart,
  onPaintStrokeEnd,
  onPaintCell,
  onSinglePaint,
  onFillSelection,
  onEditModeChange,
  onColorChange,
  onUndo,
  onSave,
  onToggleFullscreen,
  onShowSymbolsChange,
  onShowGridChange,
  onCellSizeChange,
}: PixelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStartX, setDragStartX] = useState(0)
  const [dragStartY, setDragStartY] = useState(0)
  const [dragOffsetStartX, setDragOffsetStartX] = useState(0)
  const [dragOffsetStartY, setDragOffsetStartY] = useState(0)
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null)
  const [selectionEnd, setSelectionEnd] = useState<{ x: number; y: number } | null>(null)
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null)
  const hasMovedRef = useRef(false)
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null)

  const labelMargin = getLabelMargin(showCoords)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !pixelGrid) return
    renderPixelGridToCanvas(pixelGrid, canvas, cellSize, showGrid, showSymbols, showCoords, showHeavyGrid)
  }, [pixelGrid, cellSize, showGrid, showSymbols, showCoords, showHeavyGrid])

  const drawSelectionOverlay = useCallback(() => {
    const overlay = overlayCanvasRef.current
    const canvas = canvasRef.current
    if (!overlay || !canvas || !pixelGrid) return
    overlay.width = canvas.width
    overlay.height = canvas.height
    overlay.style.width = canvas.style.width
    overlay.style.height = canvas.style.height
    const ctx = overlay.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, overlay.width, overlay.height)

    if (selectionStart && selectionEnd) {
      const minX = Math.min(selectionStart.x, selectionEnd.x)
      const maxX = Math.max(selectionStart.x, selectionEnd.x)
      const minY = Math.min(selectionStart.y, selectionEnd.y)
      const maxY = Math.max(selectionStart.y, selectionEnd.y)

      ctx.fillStyle = 'rgba(232, 115, 74, 0.25)'
      ctx.fillRect(
        labelMargin + minX * cellSize + offsetX,
        labelMargin + minY * cellSize + offsetY,
        (maxX - minX + 1) * cellSize,
        (maxY - minY + 1) * cellSize,
      )
      ctx.strokeStyle = 'rgba(232, 115, 74, 0.8)'
      ctx.lineWidth = 2
      ctx.setLineDash([4, 2])
      ctx.strokeRect(
        labelMargin + minX * cellSize + offsetX,
        labelMargin + minY * cellSize + offsetY,
        (maxX - minX + 1) * cellSize,
        (maxY - minY + 1) * cellSize,
      )
      ctx.setLineDash([])
    }

    if (hoverCell && editMode === 'paint') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'
      ctx.lineWidth = 2
      ctx.strokeRect(
        labelMargin + hoverCell.x * cellSize + offsetX,
        labelMargin + hoverCell.y * cellSize + offsetY,
        cellSize,
        cellSize,
      )
    }
  }, [selectionStart, selectionEnd, hoverCell, editMode, pixelGrid, cellSize, offsetX, offsetY, labelMargin])

  useEffect(() => {
    drawSelectionOverlay()
  }, [drawSelectionOverlay])

  const screenToGrid = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const canvas = canvasRef.current
      if (!canvas || !pixelGrid) return null
      const rect = canvas.getBoundingClientRect()
      const totalW = pixelGrid.width * cellSize + labelMargin
      const totalH = pixelGrid.height * cellSize + labelMargin
      const scaleX = totalW / rect.width
      const scaleY = totalH / rect.height
      const gx = Math.floor(((clientX - rect.left) * scaleX - labelMargin - offsetX) / cellSize)
      const gy = Math.floor(((clientY - rect.top) * scaleY - labelMargin - offsetY) / cellSize)
      if (gx < 0 || gx >= pixelGrid.width || gy < 0 || gy >= pixelGrid.height) return null
      return { x: gx, y: gy }
    },
    [pixelGrid, cellSize, offsetX, offsetY, labelMargin]
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!pixelGrid) return
      hasMovedRef.current = false

      if (editMode === 'pan') {
        setIsDragging(true)
        setDragStartX(e.clientX)
        setDragStartY(e.clientY)
        setDragOffsetStartX(offsetX)
        setDragOffsetStartY(offsetY)
        return
      }

      if (!selectedColor) return

      const cell = screenToGrid(e.clientX, e.clientY)
      if (!cell) return

      if (editMode === 'paint') {
        setIsDragging(true)
        onPaintStrokeStart()
        onPaintCell(cell.x, cell.y, selectedColor)
      } else if (editMode === 'select') {
        setSelectionStart(cell)
        setSelectionEnd(cell)
        setIsDragging(true)
      }
    },
    [pixelGrid, selectedColor, editMode, offsetX, offsetY, screenToGrid, onPaintCell, onPaintStrokeStart]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (editMode === 'pan' && isDragging) {
        hasMovedRef.current = true
        const dx = e.clientX - dragStartX
        const dy = e.clientY - dragStartY
        setOffsetX(dragOffsetStartX + dx)
        setOffsetY(dragOffsetStartY + dy)
        return
      }

      const cell = screenToGrid(e.clientX, e.clientY)
      setHoverCell(cell)

      if (editMode === 'select' && isDragging && selectionStart && cell) {
        setSelectionEnd(cell)
        return
      }

      if (editMode === 'paint' && isDragging && selectedColor && cell) {
        hasMovedRef.current = true
        onPaintCell(cell.x, cell.y, selectedColor)
      }
    },
    [editMode, isDragging, dragStartX, dragStartY, dragOffsetStartX, dragOffsetStartY, selectedColor, selectionStart, screenToGrid, onPaintCell]
  )

  const handleMouseUp = useCallback(
    () => {
      if (editMode === 'paint' && isDragging) {
        onPaintStrokeEnd()
      }
      if (editMode === 'select' && isDragging && selectionStart && selectionEnd && selectedColor) {
        onFillSelection(selectionStart.x, selectionStart.y, selectionEnd.x, selectionEnd.y, selectedColor)
      }
      setIsDragging(false)
      setSelectionStart(null)
      setSelectionEnd(null)
    },
    [editMode, isDragging, selectionStart, selectionEnd, selectedColor, onFillSelection, onPaintStrokeEnd]
  )

  const handleMouseLeave = useCallback(() => {
    if (isDragging && editMode === 'paint') {
      onPaintStrokeEnd()
    }
    setIsDragging(false)
    setSelectionStart(null)
    setSelectionEnd(null)
    setHoverCell(null)
  }, [isDragging, editMode, onPaintStrokeEnd])

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (hasMovedRef.current) return
      if (!pixelGrid || !selectedColor || editMode !== 'paint') return
      const cell = screenToGrid(e.clientX, e.clientY)
      if (!cell) return
      onSinglePaint(cell.x, cell.y, selectedColor)
    },
    [pixelGrid, selectedColor, editMode, onSinglePaint, screenToGrid]
  )

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      const wrapper = containerRef.current
      if (!wrapper || !pixelGrid) return
      const rect = wrapper.getBoundingClientRect()
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return
      }
      e.preventDefault()
      const delta = e.deltaY > 0 ? -1 : 1
      const newSize = Math.max(4, Math.min(40, cellSize + delta))
      onCellSizeChange(newSize)
    },
    [pixelGrid, cellSize, onCellSizeChange]
  )

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault()
        onUndo()
        return
      }
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault()
        onSave()
        return
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        onToggleFullscreen()
        return
      }
      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault()
        onShowSymbolsChange(!showSymbols)
        return
      }
      if (e.key === 'k' || e.key === 'K') {
        e.preventDefault()
        onShowGridChange(!showGrid)
        return
      }

      const mode = KEY_MAP[e.key.toLowerCase()]
      if (mode && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        onEditModeChange(mode)
        return
      }

      if (e.key === '[' || e.key === ']') {
        e.preventDefault()
        const currentIdx = BEAD_COLORS.findIndex((c) => c.name === selectedColor?.name)
        if (currentIdx === -1) return
        const delta = e.key === '[' ? -1 : 1
        const nextIdx = (currentIdx + delta + BEAD_COLORS.length) % BEAD_COLORS.length
        onColorChange(BEAD_COLORS[nextIdx])
        return
      }

      if (e.key >= '0' && e.key <= '9') {
        const idx = e.key === '0' ? 9 : Number(e.key) - 1
        if (idx < BEAD_COLORS.length) {
          e.preventDefault()
          onColorChange(BEAD_COLORS[idx])
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [editMode, selectedColor, showGrid, showSymbols, onUndo, onSave, onToggleFullscreen, onEditModeChange, onColorChange, onShowSymbolsChange, onShowGridChange])

  const canvasWidth = pixelGrid ? pixelGrid.width * cellSize + labelMargin : 0
  const canvasHeight = pixelGrid ? pixelGrid.height * cellSize + labelMargin : 0

  const getCursorStyle = () => {
    if (!pixelGrid) return 'default'
    if (editMode === 'pan') return isDragging ? 'grabbing' : 'grab'
    if (editMode === 'paint') return 'crosshair'
    if (editMode === 'select') return 'crosshair'
    return 'default'
  }

  if (!pixelGrid) {
    return (
      <div className="canvas-placeholder">
        <div className="placeholder-icon">🎨</div>
        <div>上传图片后，像素化图纸将显示在这里</div>
      </div>
    )
  }

  return (
    <div className="pixel-canvas-container" ref={containerRef}>
      <div
        className="pixel-canvas-wrapper"
        style={{ cursor: getCursorStyle() }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
      >
        <div
          style={{
            transform: `translate(${offsetX}px, ${offsetY}px)`,
            position: 'relative',
          }}
        >
          <canvas
            ref={canvasRef}
            className="pixel-canvas"
            style={{
              width: canvasWidth,
              height: canvasHeight,
              imageRendering: 'pixelated',
            }}
          />
          <canvas
            ref={overlayCanvasRef}
            className="pixel-canvas-overlay"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: canvasWidth,
              height: canvasHeight,
              pointerEvents: 'none',
              imageRendering: 'pixelated',
            }}
          />
        </div>
      </div>
    </div>
  )
}
