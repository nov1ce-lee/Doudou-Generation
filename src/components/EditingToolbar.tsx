import { BEAD_COLORS, type BeadColor } from '../utils/beadColors'

export type EditMode = 'pan' | 'paint' | 'select'

interface EditingToolbarProps {
  editMode: EditMode
  onEditModeChange: (mode: EditMode) => void
  selectedColor: BeadColor
  onColorChange: (color: BeadColor) => void
  canUndo: boolean
  onUndo: () => void
  onSave: () => void
  onLoad: () => void
  showGrid: boolean
  onShowGridChange: (s: boolean) => void
  showSymbols: boolean
  onShowSymbolsChange: (s: boolean) => void
  showCoords: boolean
  onShowCoordsChange: (s: boolean) => void
  showHeavyGrid: boolean
  onShowHeavyGridChange: (s: boolean) => void
  autoTrim: boolean
  onAutoTrimChange: (s: boolean) => void
  hasSourceImage: boolean
  cellSize: number
}

export default function EditingToolbar({
  editMode,
  onEditModeChange,
  selectedColor,
  onColorChange,
  canUndo,
  onUndo,
  onSave,
  onLoad,
  showGrid,
  onShowGridChange,
  showSymbols,
  onShowSymbolsChange,
  showCoords,
  onShowCoordsChange,
  showHeavyGrid,
  onShowHeavyGridChange,
  autoTrim,
  onAutoTrimChange,
  hasSourceImage,
  cellSize,
}: EditingToolbarProps) {
  return (
    <div className="editing-toolbar">
      <h4>🖌️ 编辑工具</h4>

      <div className="edit-mode-buttons">
        <button
          className={`btn-edit-mode ${editMode === 'pan' ? 'active' : ''}`}
          onClick={() => onEditModeChange('pan')}
          title="拖动平移画布 (G键)"
        >
          ✋ 拖动
        </button>
        <button
          className={`btn-edit-mode ${editMode === 'paint' ? 'active' : ''}`}
          onClick={() => onEditModeChange('paint')}
          title="点击/拖拽涂色 (P键)"
        >
          🖊️ 画笔
        </button>
        <button
          className={`btn-edit-mode ${editMode === 'select' ? 'active' : ''}`}
          onClick={() => onEditModeChange('select')}
          title="框选区域批量填充 (S键)"
        >
          ⬜ 框选
        </button>
      </div>

      <div className="view-toggles">
        <button
          className={`btn-edit-mode ${showGrid ? 'active' : ''}`}
          onClick={() => onShowGridChange(!showGrid)}
          title="显示/隐藏网格线 (K键)"
        >
          {showGrid ? '📏 网格 开' : '📏 网格 关'}
        </button>
        <button
          className={`btn-edit-mode ${showSymbols ? 'active' : ''}`}
          onClick={() => onShowSymbolsChange(!showSymbols)}
          title={`显示/隐藏色号标记${cellSize < 16 ? ' (需显示大小≥16px)' : ''} (H键)`}
        >
          {showSymbols ? '🔤 色号 开' : '🔤 色号 关'}
        </button>
      </div>

      <div className="view-toggles">
        <button
          className={`btn-edit-mode ${showCoords ? 'active' : ''}`}
          onClick={() => onShowCoordsChange(!showCoords)}
          title="显示/隐藏坐标编号"
        >
          {showCoords ? '🔢 坐标 开' : '🔢 坐标 关'}
        </button>
        <button
          className={`btn-edit-mode ${showHeavyGrid ? 'active' : ''}`}
          onClick={() => onShowHeavyGridChange(!showHeavyGrid)}
          title="显示/隐藏每 5 格粗辅助线"
        >
          {showHeavyGrid ? '📐 5格线 开' : '📐 5格线 关'}
        </button>
      </div>

      <div className="view-toggles">
        <button
          className={`btn-edit-mode ${autoTrim ? 'active' : ''}`}
          onClick={() => onAutoTrimChange(!autoTrim)}
          disabled={!hasSourceImage}
          title={hasSourceImage ? '自动裁剪周边空白/纯色区域' : '请先上传原图'}
        >
          ✂️ 裁边{!hasSourceImage ? ' (无原图)' : autoTrim ? ' 开' : ' 关'}
        </button>
      </div>

      <div className="color-picker">
        <label>当前颜色: </label>
        <div className="selected-color-display">
          <div
            className="color-swatch-lg"
            style={{ backgroundColor: selectedColor.hex }}
          />
          <span>{selectedColor.name}</span>
        </div>
        <div className="color-palette">
          {BEAD_COLORS.map((color) => (
            <button
              key={color.name}
              className={`color-swatch-btn ${selectedColor.name === color.name ? 'selected' : ''}`}
              style={{ backgroundColor: color.hex }}
              title={color.name}
              onClick={() => onColorChange(color)}
            />
          ))}
        </div>
      </div>

      <div className="edit-actions">
        <button
          className="btn-edit-action"
          onClick={onUndo}
          disabled={!canUndo}
          title="撤销上一步操作"
        >
          ↩️ 撤销
        </button>
        <button className="btn-edit-action" onClick={onSave} title="保存项目到本地文件">
          💾 保存
        </button>
        <button className="btn-edit-action" onClick={onLoad} title="从本地文件加载项目">
          📂 加载
        </button>
      </div>

      <div className="edit-mode-hint">
        {editMode === 'pan' && '✋ 拖动画布移动视图'}
        {editMode === 'paint' && '🖊️ 按住拖拽连续涂色'}
        {editMode === 'select' && '⬜ 拖拽框选区域后自动填充选中颜色'}
      </div>

      <div className="shortcut-hints">
        <span title="按 G 键">G 拖动</span>
        <span title="按 P 键">P 画笔</span>
        <span title="按 S 键">S 框选</span>
        <span title="按 H 键">H 色号</span>
        <span title="按 K 键">K 网格</span>
        <span title="Ctrl+Z">Ctrl+Z 撤销</span>
        <span title="Ctrl+S">Ctrl+S 保存</span>
        <span title="[ ] 切换颜色">[ ] 换色</span>
        <span title="1-9 快速选色">1-9 选色</span>
      </div>
    </div>
  )
}
