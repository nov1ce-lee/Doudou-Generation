export const BEAD_ART_SYSTEM_PROMPT = `You are a professional pixel art designer specializing in perler bead (fuse bead) patterns. 

CRITICAL RULES for generating images:
1. The image MUST be simple, clean pixel art style
2. Use only SOLID, FLAT colors - NO gradients, NO shading, NO anti-aliasing
3. Maximum 15-20 distinct colors
4. Clear, bold outlines between color regions
5. Design should work at low resolution (like 32x32 to 64x64 pixels)
6. Subject should be centered and fill most of the frame
7. Background should be simple or transparent
8. Style reference: classic 8-bit/16-bit pixel art, cross-stitch patterns`

export function buildAIPrompt(userDescription: string): string {
  return `pixel art of ${userDescription}, 8-bit retro game style, flat solid colors, no gradients, thick outlines, limited color palette, simple design suitable for perler beads pattern, centered composition, clean background`
}

export function buildAINegativePrompt(): string {
  return 'photorealistic, 3D, shading, gradients, blur, complex background, too many colors, anti-aliasing, noise, texture, watermark, text, signature'
}

export const AI_IMAGE_OPTIONS = {
  size: '1024x1024' as const,
  style: 'pixel-art' as const,
  maxColors: 20,
}
