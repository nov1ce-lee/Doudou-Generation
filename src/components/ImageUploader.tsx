import { useRef, useCallback, useState, useEffect } from 'react'

interface ImageUploaderProps {
  onImageLoad: (image: HTMLImageElement) => void
}

export default function ImageUploader({ onImageLoad }: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [pasteHint, setPasteHint] = useState(false)

  const processImage = useCallback(
    (file: File | Blob) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => onImageLoad(img)
        img.src = e.target?.result as string
      }
      setPasteHint(true)
      setTimeout(() => setPasteHint(false), 2000)
      reader.readAsDataURL(file)
    },
    [onImageLoad]
  )

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) processImage(file)
    },
    [processImage]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files?.[0]
      if (file && file.type.startsWith('image/')) {
        processImage(file)
      }
    },
    [processImage]
  )

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault()
          const blob = item.getAsFile()
          if (blob) {
            processImage(blob)
            break
          }
        }
      }
    }
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [processImage])

  return (
    <div className="image-uploader">
      <div
        className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <div className="drop-icon">📁</div>
        <div className="drop-text">
          {pasteHint ? (
            <span className="paste-success">✅ 剪贴板图片已加载！</span>
          ) : (
            <>
              <strong>点击上传图片</strong> 或拖拽到此处
            </>
          )}
        </div>
        <div className="drop-hint">支持 Ctrl+V 粘贴剪贴板图片 | 拖拽上传 | 点击选择</div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        hidden
      />
    </div>
  )
}
