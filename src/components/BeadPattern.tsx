import type { PixelGrid } from '../utils/pixelate'

interface BeadPatternProps {
  pixelGrid: PixelGrid | null
}

export default function BeadPattern({ pixelGrid }: BeadPatternProps) {
  if (!pixelGrid) {
    return (
      <div className="pattern-placeholder">
        <div className="placeholder-icon">📋</div>
        <div>生成图纸后，色号清单将显示在这里</div>
      </div>
    )
  }

  const { usedColors, totalBeads, width, height } = pixelGrid
  const sortedColors = Array.from(usedColors.entries()).sort(
    (a, b) => b[1].count - a[1].count
  )

  return (
    <div className="bead-pattern">
      <div className="pattern-header">
        <h3>📊 图纸统计</h3>
        <div className="pattern-stats">
          <span className="stat">
            尺寸: <strong>{width} × {height}</strong>
          </span>
          <span className="stat">
            总豆数: <strong>{totalBeads}</strong>
          </span>
          <span className="stat">
            颜色数: <strong>{sortedColors.length}</strong>
          </span>
        </div>
      </div>

      <div className="color-list">
        <h4>色号清单</h4>
        <div className="color-grid">
          {sortedColors.map(([name, { color, count }]) => (
            <div key={name} className="color-item">
              <div
                className="color-swatch"
                style={{ backgroundColor: color.hex }}
                title={name}
              />
              <div className="color-info">
                <span className="color-name">{name}</span>
                <span className="color-count">{count} 颗</span>
              </div>
              <div
                className="color-bar"
                style={{
                  width: `${Math.max(4, (count / totalBeads) * 100)}%`,
                  backgroundColor: color.hex,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {totalBeads > 0 && (
        <div className="pattern-tips">
          <h4>💡 制作提示</h4>
          <ul>
            <li>推荐使用 5mm 标准拼豆</li>
            <li>准备 {Math.ceil(totalBeads / 1000)} 块拼豆板（按每板 1000 颗估算）</li>
            <li>熨烫时使用中温，覆盖烘焙纸</li>
            <li>颜色数越少，制作越方便</li>
          </ul>
        </div>
      )}
    </div>
  )
}
