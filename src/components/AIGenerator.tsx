import { useState, useCallback } from 'react'
import { buildAIPrompt, buildAINegativePrompt, AI_IMAGE_OPTIONS } from '../utils/aiPrompt'

interface AIGeneratorProps {
  onImageLoad: (image: HTMLImageElement) => void
  hasApiKey: boolean
}

export default function AIGenerator({ onImageLoad, hasApiKey }: AIGeneratorProps) {
  const [description, setDescription] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')
  const [generatedPrompt, setGeneratedPrompt] = useState('')
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem('openai_api_key') || ''
  )
  const [showKeyInput, setShowKeyInput] = useState(!hasApiKey && !apiKey)
  const [provider, setProvider] = useState<'openai' | 'stability'>('openai')
  const [stabilityKey, setStabilityKey] = useState(
    () => localStorage.getItem('stability_api_key') || ''
  )

  const handleGenerate = useCallback(async () => {
    if (!description.trim()) {
      setError('请输入图片描述')
      return
    }

    const key = provider === 'openai' ? apiKey : stabilityKey
    if (!key) {
      setShowKeyInput(true)
      setError('请先设置 API Key')
      return
    }

    setIsGenerating(true)
    setError('')
    const prompt = buildAIPrompt(description.trim())
    setGeneratedPrompt(prompt)

    try {
      let imageUrl: string

      if (provider === 'openai') {
        const response = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            model: 'dall-e-3',
            prompt,
            n: 1,
            size: AI_IMAGE_OPTIONS.size,
            quality: 'standard',
          }),
        })

        if (!response.ok) {
          const err = await response.json()
          throw new Error(err.error?.message || '生成失败')
        }

        const data = await response.json()
        imageUrl = data.data[0].url
      } else {
        const formData = new FormData()
        formData.append('prompt', prompt)
        formData.append('negative_prompt', buildAINegativePrompt())
        formData.append('output_format', 'png')

        const response = await fetch(
          'https://api.stability.ai/v2beta/stable-image/generate/core',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${key}`,
              Accept: 'image/*',
            },
            body: formData,
          }
        )

        if (!response.ok) {
          const err = await response.json()
          throw new Error(err.errors?.join(', ') || '生成失败')
        }

        const blob = await response.blob()
        imageUrl = URL.createObjectURL(blob)
      }

      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        onImageLoad(img)
        setIsGenerating(false)
      }
      img.onerror = () => {
        setError('图片加载失败，请重试')
        setIsGenerating(false)
      }
      img.src = imageUrl
    } catch (e) {
      setError(e instanceof Error ? e.message : '生成失败，请检查 API Key 和网络')
      setIsGenerating(false)
    }
  }, [description, provider, apiKey, stabilityKey, onImageLoad])

  const saveApiKey = (key: string, type: 'openai' | 'stability') => {
    if (type === 'openai') {
      setApiKey(key)
      localStorage.setItem('openai_api_key', key)
    } else {
      setStabilityKey(key)
      localStorage.setItem('stability_api_key', key)
    }
    setShowKeyInput(false)
  }

  return (
    <div className="ai-generator">
      <h3>🤖 AI 生成拼豆图</h3>

      <div className="ai-provider-select">
        <button
          className={`btn-tab ${provider === 'openai' ? 'active' : ''}`}
          onClick={() => setProvider('openai')}
        >
          OpenAI DALL·E
        </button>
        <button
          className={`btn-tab ${provider === 'stability' ? 'active' : ''}`}
          onClick={() => setProvider('stability')}
        >
          Stability AI
        </button>
      </div>

      {showKeyInput && (
        <div className="api-key-input">
          <label>{provider === 'openai' ? 'OpenAI API Key' : 'Stability AI API Key'}</label>
          <input
            type="password"
            value={provider === 'openai' ? apiKey : stabilityKey}
            onChange={(e) =>
              provider === 'openai'
                ? setApiKey(e.target.value)
                : setStabilityKey(e.target.value)
            }
            placeholder="sk-..."
          />
          <button
            className="btn-primary btn-sm"
            onClick={() => saveApiKey(provider === 'openai' ? apiKey : stabilityKey, provider)}
          >
            保存
          </button>
          <span className="key-hint">密钥仅保存在本地浏览器中</span>
        </div>
      )}

      <div className="ai-input-area">
        <label>描述你想生成的拼豆图案</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="例如：一只可爱的柴犬、像素风格的草莓蛋糕、超级马里奥风格的蘑菇..."
          rows={3}
          disabled={isGenerating}
        />
      </div>

      <button
        className="btn-primary btn-generate"
        onClick={handleGenerate}
        disabled={isGenerating || !description.trim()}
      >
        {isGenerating ? (
          <>
            <span className="spinner" />
            生成中...
          </>
        ) : (
          '✨ 生成图像'
        )}
      </button>

      {generatedPrompt && (
        <div className="generated-prompt">
          <strong>生成的提示词:</strong>
          <p>{generatedPrompt}</p>
        </div>
      )}

      {error && <div className="ai-error">{error}</div>}

      <div className="ai-tips">
        <strong>💡 提示：</strong>AI 生成的图像会自动转为像素化拼豆图纸。描述越具体，效果越好。推荐使用「像素风」、「简单图案」等关键词。
      </div>
    </div>
  )
}
