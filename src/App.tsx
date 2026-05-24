import { useState, useCallback, useRef, useMemo } from 'react'
import ImageUploader from './components/ImageUploader'
import PixelCanvas from './components/PixelCanvas'
import BeadPattern from './components/BeadPattern'
import Controls from './components/Controls'
import AIGenerator from './components/AIGenerator'
import ExportPanel from './components/ExportPanel'
import EditingToolbar from './components/EditingToolbar'
import type { EditMode } from './components/EditingToolbar'
import { buildPixelGrid, autoTrimSource, clonePixelGrid, setCellInGrid, fillCellsInGrid, recalcUsedColors } from './utils/pixelate'
import type { PixelGrid, CropRect } from './utils/pixelate'
import type { BeadColor } from './utils/beadColors'
import { BEAD_COLORS } from './utils/beadColors'
import './App.css'

type Tab = 'upload' | 'ai' | 'pattern'

const MAX_UNDO = 50

export default function App() {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null)
  const [pixelGrid, setPixelGrid] = useState<PixelGrid | null>(null)
  const [gridWidth, setGridWidth] = useState(48)
  const [gridHeight, setGridHeight] = useState(48)
  const [cellSize, setCellSize] = useState(20)
  const [showGrid, setShowGrid] = useState(true)
  const [showSymbols, setShowSymbols] = useState(true)
  const [showCoords, setShowCoords] = useState(false)
  const [showHeavyGrid, setShowHeavyGrid] = useState(false)
  const [autoTrim, setAutoTrim] = useState(false)
  const [activeTab, setActiveTab] = useState<Tab>('upload')
  const [hasApiKey] = useState(
    () => !!localStorage.getItem('openai_api_key') || !!localStorage.getItem('stability_api_key')
  )
  const previewRef = useRef<HTMLDivElement>(null)
  const paintStrokeRef = useRef(false)
  const cropRectRef = useRef<CropRect | null>(null)

  const [lockAspect, setLockAspect] = useState(false)
  const [editMode, setEditMode] = useState<EditMode>('paint')
  const [selectedColor, setSelectedColor] = useState<BeadColor>(BEAD_COLORS[0])
  const [undoHistory, setUndoHistory] = useState<PixelGrid[]>([])

  const sourceAspectRatio = useMemo(() => {
    if (!sourceImage) return null
    return sourceImage.naturalWidth / sourceImage.naturalHeight
  }, [sourceImage])

  const pushUndo = useCallback((grid: PixelGrid) => {
    setUndoHistory((prev) => {
      const next = [...prev, clonePixelGrid(grid)]
      if (next.length > MAX_UNDO) return next.slice(next.length - MAX_UNDO)
      return next
    })
  }, [])

  const buildGrid = useCallback(
    (image: HTMLImageElement | null, w: number, h: number, trim: boolean) => {
      if (!image) return null
      let crop: CropRect | null = null
      if (trim) {
        crop = autoTrimSource(image)
        cropRectRef.current = crop
      } else {
        cropRectRef.current = null
      }
      return buildPixelGrid(image, w, h, BEAD_COLORS, crop)
    },
    []
  )

  const handleImageLoad = useCallback(
    (image: HTMLImageElement) => {
      setSourceImage(image)
      cropRectRef.current = null
      const grid = buildGrid(image, gridWidth, gridHeight, autoTrim)
      if (grid) {
        setPixelGrid(grid)
        setUndoHistory([])
      }
    },
    [gridWidth, gridHeight, autoTrim, buildGrid]
  )

  const handlePaintStrokeStart = useCallback(() => {
    if (paintStrokeRef.current) return
    paintStrokeRef.current = true
    setPixelGrid((prev) => {
      if (!prev) return prev
      pushUndo(prev)
      return prev
    })
  }, [pushUndo])

  const handlePaintStrokeEnd = useCallback(() => {
    paintStrokeRef.current = false
  }, [])

  const handlePaintCell = useCallback(
    (x: number, y: number, color: BeadColor) => {
      setPixelGrid((prev) => {
        if (!prev) return prev
        return setCellInGrid(prev, x, y, color)
      })
    },
    []
  )

  const handleFillSelection = useCallback(
    (x1: number, y1: number, x2: number, y2: number, color: BeadColor) => {
      setPixelGrid((prev) => {
        if (!prev) return prev
        pushUndo(prev)
        return fillCellsInGrid(prev, x1, y1, x2, y2, color)
      })
    },
    [pushUndo]
  )

  const handleSinglePaint = useCallback(
    (x: number, y: number, color: BeadColor) => {
      setPixelGrid((prev) => {
        if (!prev) return prev
        pushUndo(prev)
        return setCellInGrid(prev, x, y, color)
      })
    },
    [pushUndo]
  )

  const handleUndo = useCallback(() => {
    setUndoHistory((prev) => {
      if (prev.length === 0) return prev
      const last = prev[prev.length - 1]
      setPixelGrid(last)
      return prev.slice(0, -1)
    })
  }, [])

  const handleSave = useCallback(() => {
    if (!pixelGrid) return
    const data = {
      width: pixelGrid.width,
      height: pixelGrid.height,
      cells: pixelGrid.cells.map((row) =>
        row.map((cell) => ({
          colorName: cell.colorName,
          colorHex: cell.colorHex,
          r: cell.r,
          g: cell.g,
          b: cell.b,
        }))
      ),
    }
    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const link = document.createElement('a')
    link.download = `doudou-project-${Date.now()}.json`
    link.href = URL.createObjectURL(blob)
    link.click()
    URL.revokeObjectURL(link.href)
  }, [pixelGrid])

  const handleLoad = useCallback(() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target?.result as string)
          const cells = data.cells.map((row: { colorName: string; colorHex: string; r: number; g: number; b: number }[], y: number) =>
            row.map((cell, x) => ({
              x,
              y,
              r: cell.r,
              g: cell.g,
              b: cell.b,
              colorName: cell.colorName,
              colorHex: cell.colorHex,
            }))
          )
          const { usedColors, totalBeads } = recalcUsedColors(cells)
          const grid: PixelGrid = {
            width: data.width,
            height: data.height,
            pixelSize: 1,
            cells,
            usedColors,
            totalBeads,
          }
          setPixelGrid(grid)
          setGridWidth(data.width)
          setGridHeight(data.height)
          setUndoHistory([])
          setSourceImage(null)
        } catch {
          alert('文件格式无效，请选择正确的项目文件')
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }, [])

  const toggleFullscreen = useCallback(() => {
    const el = previewRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      el.requestFullscreen()
    }
  }, [])

  const handleGridSizeChange = useCallback(
    (newWidth: number, newHeight: number) => {
      setGridWidth(newWidth)
      setGridHeight(newHeight)
      if (sourceImage) {
        const grid = buildGrid(sourceImage, newWidth, newHeight, autoTrim)
        if (grid) {
          setPixelGrid(grid)
          setUndoHistory([])
        }
      }
    },
    [sourceImage, autoTrim, buildGrid]
  )

  const handleAutoTrimToggle = useCallback(
    (trim: boolean) => {
      setAutoTrim(trim)
      if (sourceImage) {
        const grid = buildGrid(sourceImage, gridWidth, gridHeight, trim)
        if (grid) {
          setPixelGrid(grid)
          setUndoHistory([])
        }
      }
    },
    [sourceImage, gridWidth, gridHeight, buildGrid]
  )

  return (
    <div className="app">
      <header className="app-header">
        <h1>🔮 拼豆图纸生成器</h1>
        <p className="app-subtitle">上传图片或 AI 生成 → 像素化 → 编辑涂改 → 拼豆图纸</p>
      </header>

      <nav className="tab-bar">
        <button
          className={`tab ${activeTab === 'upload' ? 'active' : ''}`}
          onClick={() => setActiveTab('upload')}
        >
          📤 上传图片
        </button>
        <button
          className={`tab ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
        >
          🤖 AI 生成
        </button>
        <button
          className={`tab ${activeTab === 'pattern' ? 'active' : ''}`}
          onClick={() => setActiveTab('pattern')}
          disabled={!pixelGrid}
        >
          📋 图纸详情
        </button>
      </nav>

      <main className="app-main">
        <aside className="sidebar">
          {activeTab === 'upload' && (
            <ImageUploader onImageLoad={handleImageLoad} />
          )}
          {activeTab === 'ai' && (
            <AIGenerator
              onImageLoad={handleImageLoad}
              hasApiKey={hasApiKey}
            />
          )}
          {activeTab === 'pattern' && (
            <BeadPattern pixelGrid={pixelGrid} />
          )}

          {pixelGrid && (
            <>
              <EditingToolbar
                editMode={editMode}
                onEditModeChange={setEditMode}
                selectedColor={selectedColor}
                onColorChange={setSelectedColor}
                canUndo={undoHistory.length > 0}
                onUndo={handleUndo}
                onSave={handleSave}
                onLoad={handleLoad}
                showGrid={showGrid}
                onShowGridChange={setShowGrid}
                showSymbols={showSymbols}
                onShowSymbolsChange={setShowSymbols}
                showCoords={showCoords}
                onShowCoordsChange={setShowCoords}
                showHeavyGrid={showHeavyGrid}
                onShowHeavyGridChange={setShowHeavyGrid}
                autoTrim={autoTrim}
                onAutoTrimChange={handleAutoTrimToggle}
                hasSourceImage={!!sourceImage}
                cellSize={cellSize}
              />
              <Controls
                gridWidth={gridWidth}
                gridHeight={gridHeight}
                onWidthChange={(w) => handleGridSizeChange(w, gridHeight)}
                onHeightChange={(h) => handleGridSizeChange(gridWidth, h)}
                onSizeChange={handleGridSizeChange}
                cellSize={cellSize}
                onCellSizeChange={setCellSize}
                showGrid={showGrid}
                onShowGridChange={setShowGrid}
                showSymbols={showSymbols}
                onShowSymbolsChange={setShowSymbols}
                lockAspect={lockAspect}
                onLockAspectChange={setLockAspect}
                toggleFullscreen={toggleFullscreen}
                sourceAspectRatio={sourceAspectRatio}
              />
              <ExportPanel
                pixelGrid={pixelGrid}
                showGrid={showGrid}
                showSymbols={showSymbols}
                showCoords={showCoords}
                showHeavyGrid={showHeavyGrid}
              />
            </>
          )}
        </aside>

        <section className="preview-area" ref={previewRef}>
          <PixelCanvas
            pixelGrid={pixelGrid}
            cellSize={cellSize}
            showGrid={showGrid}
            showSymbols={showSymbols}
            showCoords={showCoords}
            showHeavyGrid={showHeavyGrid}
            editMode={editMode}
            selectedColor={pixelGrid ? selectedColor : null}
            onPaintStrokeStart={handlePaintStrokeStart}
            onPaintStrokeEnd={handlePaintStrokeEnd}
            onPaintCell={handlePaintCell}
            onSinglePaint={handleSinglePaint}
            onFillSelection={handleFillSelection}
            onEditModeChange={setEditMode}
            onColorChange={setSelectedColor}
            onUndo={handleUndo}
            onSave={handleSave}
            onToggleFullscreen={toggleFullscreen}
            onShowSymbolsChange={setShowSymbols}
            onShowGridChange={setShowGrid}
            onCellSizeChange={setCellSize}
          />
        </section>
      </main>
    </div>
  )
}
