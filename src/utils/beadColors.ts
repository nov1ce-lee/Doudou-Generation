export interface BeadColor {
  name: string
  hex: string
  rgb: [number, number, number]
}

export const BEAD_COLORS: BeadColor[] = [
  { name: '白色', hex: '#FFFFFF', rgb: [255, 255, 255] },
  { name: '黑色', hex: '#1A1A1A', rgb: [26, 26, 26] },
  { name: '灰色', hex: '#9E9E9E', rgb: [158, 158, 158] },
  { name: '深灰', hex: '#616161', rgb: [97, 97, 97] },
  { name: '浅灰', hex: '#D4D4D4', rgb: [212, 212, 212] },
  { name: '红色', hex: '#E53935', rgb: [229, 57, 53] },
  { name: '深红', hex: '#B71C1C', rgb: [183, 28, 28] },
  { name: '粉色', hex: '#F48FB1', rgb: [244, 143, 177] },
  { name: '深粉', hex: '#E91E63', rgb: [233, 30, 99] },
  { name: '浅粉', hex: '#FCE4EC', rgb: [252, 228, 236] },
  { name: '橙色', hex: '#FB8C00', rgb: [251, 140, 0] },
  { name: '深橙', hex: '#E65100', rgb: [230, 81, 0] },
  { name: '黄色', hex: '#FDD835', rgb: [253, 216, 53] },
  { name: '浅黄', hex: '#FFF9C4', rgb: [255, 249, 196] },
  { name: '金色', hex: '#FFB300', rgb: [255, 179, 0] },
  { name: '绿色', hex: '#43A047', rgb: [67, 160, 71] },
  { name: '深绿', hex: '#2E7D32', rgb: [46, 125, 50] },
  { name: '浅绿', hex: '#A5D6A7', rgb: [165, 214, 167] },
  { name: '草绿', hex: '#7CB342', rgb: [124, 179, 66] },
  { name: '薄荷绿', hex: '#80CBC4', rgb: [128, 203, 196] },
  { name: '蓝色', hex: '#1E88E5', rgb: [30, 136, 229] },
  { name: '深蓝', hex: '#1565C0', rgb: [21, 101, 192] },
  { name: '浅蓝', hex: '#90CAF9', rgb: [144, 202, 249] },
  { name: '天蓝', hex: '#4FC3F7', rgb: [79, 195, 247] },
  { name: '紫色', hex: '#8E24AA', rgb: [142, 36, 170] },
  { name: '深紫', hex: '#6A1B9A', rgb: [106, 27, 154] },
  { name: '浅紫', hex: '#CE93D8', rgb: [206, 147, 216] },
  { name: '薰衣草', hex: '#B39DDB', rgb: [179, 157, 219] },
  { name: '棕色', hex: '#795548', rgb: [121, 85, 72] },
  { name: '深棕', hex: '#4E342E', rgb: [78, 52, 46] },
  { name: '浅棕', hex: '#A1887F', rgb: [161, 136, 127] },
  { name: '肤色', hex: '#FFCC80', rgb: [255, 204, 128] },
  { name: '奶油', hex: '#FFF8E1', rgb: [255, 248, 225] },
  { name: '透明/夜光', hex: '#E8F5E9', rgb: [232, 245, 233] },
  { name: '荧光粉', hex: '#FF4081', rgb: [255, 64, 129] },
  { name: '荧光绿', hex: '#76FF03', rgb: [118, 255, 3] },
  { name: '荧光黄', hex: '#FFEA00', rgb: [255, 234, 0] },
  { name: '荧光橙', hex: '#FF6D00', rgb: [255, 109, 0] },
  { name: '青色', hex: '#00BCD4', rgb: [0, 188, 212] },
  { name: '深青', hex: '#00838F', rgb: [0, 131, 143] },
  { name: '玫红', hex: '#D81B60', rgb: [216, 27, 96] },
  { name: '桃红', hex: '#F06292', rgb: [240, 98, 146] },
  { name: '杏色', hex: '#FFAB91', rgb: [255, 171, 145] },
  { name: '蓝灰', hex: '#78909C', rgb: [120, 144, 156] },
  { name: '哑光黑', hex: '#2C2C2C', rgb: [44, 44, 44] },
  { name: '哑光白', hex: '#F5F5F5', rgb: [245, 245, 245] },
  { name: '铁锈红', hex: '#BF360C', rgb: [191, 54, 12] },
  { name: '橄榄绿', hex: '#827717', rgb: [130, 119, 23] },
  { name: '海军蓝', hex: '#1A237E', rgb: [26, 35, 126] },
  { name: '酒红', hex: '#880E4F', rgb: [136, 14, 79] },
]

function rgbToLinear(v: number): number {
  const s = v / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function findClosestBeadColor(
  r: number,
  g: number,
  b: number,
  palette: BeadColor[] = BEAD_COLORS
): BeadColor {
  let minDist = Infinity
  let closest = palette[0]

  const lr = rgbToLinear(r)
  const lg = rgbToLinear(g)
  const lb = rgbToLinear(b)

  for (const color of palette) {
    const clr = rgbToLinear(color.rgb[0])
    const clg = rgbToLinear(color.rgb[1])
    const clb = rgbToLinear(color.rgb[2])

    const dr = lr - clr
    const dg = lg - clg
    const db = lb - clb

    const dist = 0.299 * dr * dr + 0.587 * dg * dg + 0.114 * db * db
    if (dist < minDist) {
      minDist = dist
      closest = color
    }
  }

  return closest
}

export function quantizeColors(
  pixels: ImageData,
  palette: BeadColor[] = BEAD_COLORS
): { quantized: ImageData; colorMap: Map<string, BeadColor> } {
  const data = new Uint8ClampedArray(pixels.data)
  const colorMap = new Map<string, BeadColor>()

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const a = data[i + 3]

    if (a < 128) {
      data[i] = 255
      data[i + 1] = 255
      data[i + 2] = 255
      data[i + 3] = 0
      continue
    }

    const closest = findClosestBeadColor(r, g, b, palette)
    data[i] = closest.rgb[0]
    data[i + 1] = closest.rgb[1]
    data[i + 2] = closest.rgb[2]
    data[i + 3] = 255
    colorMap.set(closest.name, closest)
  }

  const quantized = new ImageData(data, pixels.width, pixels.height)
  return { quantized, colorMap }
}
