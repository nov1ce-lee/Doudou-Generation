interface ControlsProps {
  gridWidth: number
  gridHeight: number
  onWidthChange: (w: number) => void
  onHeightChange: (h: number) => void
  onSizeChange: (w: number, h: number) => void
  cellSize: number
  onCellSizeChange: (s: number) => void
  showGrid: boolean
  onShowGridChange: (s: boolean) => void
  showSymbols: boolean
  onShowSymbolsChange: (s: boolean) => void
  lockAspect: boolean
  onLockAspectChange: (l: boolean) => void
  toggleFullscreen: () => void
  sourceAspectRatio: number | null
}

export default function Controls({
  gridWidth,
  gridHeight,
  onWidthChange,
  onHeightChange,
  onSizeChange,
  cellSize,
  onCellSizeChange,
  showGrid,
  onShowGridChange,
  showSymbols,
  onShowSymbolsChange,
  lockAspect,
  onLockAspectChange,
  toggleFullscreen,
  sourceAspectRatio,
}: ControlsProps) {
  const handleWidthChange = (w: number) => {
    if (lockAspect && sourceAspectRatio) {
      const h = Math.max(8, Math.min(128, Math.round(w / sourceAspectRatio)))
      onSizeChange(w, h)
    } else {
      onWidthChange(w)
    }
  }

  const handleHeightChange = (h: number) => {
    if (lockAspect && sourceAspectRatio) {
      const w = Math.max(8, Math.min(128, Math.round(h * sourceAspectRatio)))
      onSizeChange(w, h)
    } else {
      onHeightChange(h)
    }
  }

  return (
    <div className="controls-panel">
      <div className="control-group">
        <label>画布宽度 (像素格)</label>
        <div className="control-row">
          <input
            type="range"
            min={8}
            max={128}
            value={gridWidth}
            onChange={(e) => handleWidthChange(Number(e.target.value))}
          />
          <span className="control-value">{gridWidth}</span>
        </div>
      </div>

      <div className="control-group">
        <label>画布高度 (像素格)</label>
        <div className="control-row">
          <input
            type="range"
            min={8}
            max={128}
            value={gridHeight}
            onChange={(e) => handleHeightChange(Number(e.target.value))}
          />
          <span className="control-value">{gridHeight}</span>
        </div>
      </div>

      <div className="control-group check-group">
        <label>
          <input
            type="checkbox"
            checked={lockAspect}
            onChange={(e) => onLockAspectChange(e.target.checked)}
            disabled={!sourceAspectRatio}
          />
          锁定原图长宽比 {!sourceAspectRatio && '(请先上传图片)'}
        </label>
      </div>

      <div className="control-group">
        <label>显示大小</label>
        <div className="control-row">
          <input
            type="range"
            min={4}
            max={40}
            value={cellSize}
            onChange={(e) => onCellSizeChange(Number(e.target.value))}
          />
          <span className="control-value">{cellSize}px</span>
        </div>
      </div>

      <div className="control-group check-group">
        <label>
          <input
            type="checkbox"
            checked={showGrid}
            onChange={(e) => onShowGridChange(e.target.checked)}
          />
          显示网格线
        </label>
      </div>

      <div className="control-group check-group">
        <label>
          <input
            type="checkbox"
            checked={showSymbols}
            onChange={(e) => onShowSymbolsChange(e.target.checked)}
            disabled={cellSize < 16}
          />
          显示色号标记 {cellSize < 16 && '(需≥16px)'}
        </label>
      </div>

      <button className="btn-secondary" onClick={toggleFullscreen}>
        全屏预览
      </button>
    </div>
  )
}
