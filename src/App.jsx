import { useEffect, useRef, useState } from 'react'
import './App.css'

const RATIOS = {
  square: { label: '1:1', width: 1080, height: 1080 },
  portrait: { label: '4:5', width: 1080, height: 1350 },
  story: { label: '9:16', width: 1080, height: 1920 },
}


const DEFAULT_TEMPLATES = [
  {
    id: 'template-1',
    name: '기본 정사각형',
    message: '오늘의 특별한 순간',
    fontSize: 54,
    fontColor: '#ffffff',
    textX: 540,
    textY: 540,
    ratio: 'square',
    image: null,
  },
  {
    id: 'template-2',
    name: '감성 포스터',
    message: '행복한 하루 보내세요',
    fontSize: 64,
    fontColor: '#ffffff',
    textX: 540,
    textY: 675,
    ratio: 'portrait',
    image: null,
  },
  {
    id: 'template-3',
    name: '스토리 디자인',
    message: '오늘도 빛나는 하루',
    fontSize: 60,
    fontColor: '#ffffff',
    textX: 540,
    textY: 960,
    ratio: 'story',
    image: null,
  },
]

function wrapText(ctx, text, maxWidth) {
  const paragraphs = String(text).split('\n')
  const lines = []

  const segment = (value) => {
    if (typeof Intl.Segmenter === 'function') {
      const segmenter = new Intl.Segmenter('ko', {
        granularity: 'grapheme',
      })
      return [...segmenter.segment(value)].map(item => item.segment)
    }
    return Array.from(value)
  }

  paragraphs.forEach((paragraph) => {
    const characters = segment(paragraph)
    let line = ''

    characters.forEach((character) => {
      const testLine = line + character

      if (line && ctx.measureText(testLine).width > maxWidth) {
        lines.push(line)
        line = character
      } else {
        line = testLine
      }
    })

    lines.push(line)
  })

  return lines
}


function App() {
  const canvasRef = useRef(null)
  const imageRef = useRef(null)

  const [image, setImage] = useState(null)
  const [message, setMessage] = useState('오늘의 특별한 순간')
  const [fontSize, setFontSize] = useState(54)
  const [fontColor, setFontColor] = useState('#ffffff')
  const [textX, setTextX] = useState(540)
  const [textY, setTextY] = useState(540)
  const [ratio, setRatio] = useState('square')
  const [error, setError] = useState('')


  const [templates, setTemplates] = useState(() => {
    try {
      const saved = localStorage.getItem('imageEditorTemplates')
      return saved ? JSON.parse(saved) : DEFAULT_TEMPLATES
    } catch {
      return DEFAULT_TEMPLATES
    }
  })

  const [newTemplateName, setNewTemplateName] = useState('')
  const [editingTemplateId, setEditingTemplateId] = useState(null)
  const [editingTemplateName, setEditingTemplateName] = useState('')

  const dimensions = RATIOS[ratio]

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      setError('PNG 또는 JPEG 파일만 업로드할 수 있습니다.')
      e.target.value = ''
      return
    }

    setError('')
    const reader = new FileReader()

    reader.onload = () => {
      const img = new Image()

      img.onload = () => {
        imageRef.current = img
        setImage(reader.result)
      }

      img.onerror = () => setError('이미지를 읽을 수 없습니다.')
      img.src = reader.result
    }

    reader.onerror = () => setError('파일을 읽는 중 오류가 발생했습니다.')
    reader.readAsDataURL(file)
  }

  const handleRatioChange = (value) => {
    setRatio(value)
    setTextX(540)
    setTextY(RATIOS[value].height / 2)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')

    if (!ctx) return

    const { width, height } = dimensions

    ctx.clearRect(0, 0, width, height)

    if (imageRef.current) {
      const img = imageRef.current
      const scale = Math.max(width / img.width, height / img.height)

      const drawWidth = img.width * scale
      const drawHeight = img.height * scale
      const x = (width - drawWidth) / 2
      const y = (height - drawHeight) / 2

      ctx.drawImage(img, x, y, drawWidth, drawHeight)
    } else {
      ctx.fillStyle = '#e9eef2'
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = '#64748b'
      ctx.font = '28px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('이미지를 업로드해 주세요', width / 2, height / 2)
    }


    ctx.font = `bold ${fontSize}px sans-serif`
    ctx.fillStyle = fontColor
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(0,0,0,0.45)'
    ctx.shadowBlur = 5

    const maxWidth = width - 80
    const lines = wrapText(ctx, message, maxWidth)
    const lineHeight = fontSize * 1.35
    const totalHeight = lines.length * lineHeight

    // 문구가 세로 영역을 벗어나지 않도록 글자 크기 조절
    const fittedFontSize = Math.min(
      fontSize,
      (height - 80) / (lines.length * 1.35)
    )

    ctx.font = `bold ${fittedFontSize}px sans-serif`

    const fittedLineHeight = fittedFontSize * 1.35
    const startY = textY - ((lines.length - 1) * fittedLineHeight) / 2

    lines.forEach((line, index) => {
      ctx.fillText(
        line,
        textX,
        startY + index * fittedLineHeight,
        maxWidth
      )
    })

    ctx.shadowBlur = 0

  }, [image, message, fontSize, fontColor, textX, textY, dimensions])


  // 현재 편집 내용과 템플릿을 JSON 파일로 내보내기
  const exportJSON = () => {
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      currentDesign: {
        message,
        fontSize,
        fontColor,
        textX,
        textY,
        ratio,
        image,
      },
      templates,
    }

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: 'application/json' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'image-editor-backup.json'
    link.click()

    URL.revokeObjectURL(url)
  }


  // JSON 데이터의 기본 형식 검사
  const isValidTemplate = (item) => {
    return (
      item &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      typeof item.message === 'string' &&
      typeof item.fontSize === 'number' &&
      Number.isFinite(item.fontSize) &&
      typeof item.fontColor === 'string' &&
      /^#[0-9a-fA-F]{6}$/.test(item.fontColor) &&
      typeof item.textX === 'number' &&
      Number.isFinite(item.textX) &&
      typeof item.textY === 'number' &&
      Number.isFinite(item.textY) &&
      Object.keys(RATIOS).includes(item.ratio) &&
      (item.image === null ||
        (typeof item.image === 'string' &&
          item.image.startsWith('data:image/')))
    )
  }

  // JSON 파일 가져오기
  const importJSON = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.json')) {
      setError('JSON 파일만 가져올 수 있습니다.')
      e.target.value = ''
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('파일 크기는 10MB 이하만 가능합니다.')
      e.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)

        if (
          !data ||
          data.version !== 1 ||
          !Array.isArray(data.templates) ||
          !data.currentDesign ||
          !isValidTemplate({
            id: 'current',
            name: 'current',
            ...data.currentDesign,
          }) ||
          !data.templates.every(isValidTemplate)
        ) {
          throw new Error('잘못된 JSON 형식입니다.')
        }

        if (data.templates.length > 100) {
          throw new Error('템플릿은 최대 100개까지 가져올 수 있습니다.')
        }

        if (!window.confirm('현재 편집 내용과 템플릿을 복원할까요?')) {
          e.target.value = ''
          return
        }

        const design = data.currentDesign

        setTemplates(data.templates)
        setMessage(design.message)
        setFontSize(design.fontSize)
        setFontColor(design.fontColor)
        setTextX(design.textX)
        setTextY(design.textY)
        setRatio(design.ratio)

        if (design.image) {
          const img = new Image()

          img.onload = () => {
            imageRef.current = img
            setImage(design.image)
          }

          img.onerror = () => {
            setError('백업 이미지 복원에 실패했습니다.')
          }

          img.src = design.image
        } else {
          imageRef.current = null
          setImage(null)
        }

        setError('')
      } catch {
        setError('JSON 파일이 올바르지 않습니다. 백업 파일을 확인해 주세요.')
      }
    }

    reader.onerror = () => {
      setError('파일을 읽을 수 없습니다.')
    }

    reader.readAsText(file)
    e.target.value = ''
  }


  const handleDownload = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const link = document.createElement('a')
    link.download = `image-${ratio}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }


  // 템플릿 변경 사항 자동 저장
  useEffect(() => {
    try {
      localStorage.setItem(
        'imageEditorTemplates',
        JSON.stringify(templates)
      )
    } catch {
      setError('템플릿 저장 공간이 부족합니다.')
    }
  }, [templates])

  // 현재 편집 내용을 템플릿으로 저장
  const saveTemplate = () => {
    const name = newTemplateName.trim()

    if (!name) {
      setError('템플릿 이름을 입력해 주세요.')
      return
    }

    const newTemplate = {
      id: crypto.randomUUID(),
      name,
      message,
      fontSize,
      fontColor,
      textX,
      textY,
      ratio,
      image,
    }

    setTemplates(old => [...old, newTemplate])
    setNewTemplateName('')
    setError('')
  }

  // 템플릿 불러오기
  const loadTemplate = (template) => {
    setMessage(template.message)
    setFontSize(template.fontSize)
    setFontColor(template.fontColor)
    setTextX(template.textX)
    setTextY(template.textY)
    setRatio(template.ratio)

    if (template.image) {
      const img = new Image()

      img.onload = () => {
        imageRef.current = img
        setImage(template.image)
      }

      img.onerror = () => {
        setError('템플릿 이미지를 불러오지 못했습니다.')
      }

      img.src = template.image
    } else {
      imageRef.current = null
      setImage(null)
    }

    setError('')
  }

  // 템플릿 이름 수정
  const renameTemplate = (id) => {
    const name = editingTemplateName.trim()

    if (!name) {
      setError('새 템플릿 이름을 입력해 주세요.')
      return
    }

    setTemplates(old =>
      old.map(item =>
        item.id === id ? { ...item, name } : item
      )
    )

    setEditingTemplateId(null)
    setEditingTemplateName('')
    setError('')
  }

  // 템플릿 삭제
  const deleteTemplate = (id) => {
    if (!window.confirm('이 템플릿을 삭제할까요?')) return

    setTemplates(old => old.filter(item => item.id !== id))
  }

  return (
    <main className="app">
      <header>
        <h1>이미지·텍스트 합성 도구</h1>
        <p>나만의 이미지와 문구를 자유롭게 꾸며보세요.</p>
      </header>

      <section className="editor">
        <div className="preview">
          <h2>미리보기 ({dimensions.label})</h2>
          <canvas
            ref={canvasRef}
            width={dimensions.width}
            height={dimensions.height}
          />
          <button className="download" onClick={handleDownload}>
            PNG 이미지 다운로드
          </button>
        </div>

        <div className="controls">
          <h2>이미지 편집</h2>

          <label>이미지 업로드</label>
          <input
            type="file"
            accept="image/png,image/jpeg"
            onChange={handleImageUpload}
          />

          {error && <p className="error">{error}</p>}

          <label>화면 비율</label>
          <div className="ratio-buttons">
            {Object.entries(RATIOS).map(([key, value]) => (
              <button
                key={key}
                className={ratio === key ? 'selected' : ''}
                onClick={() => handleRatioChange(key)}
              >
                {value.label}
              </button>
            ))}
          </div>

          <label>문구 입력</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="이미지에 넣을 문구를 입력하세요."
          />

          <label>글자 크기: {fontSize}px</label>
          <input
            type="range"
            min="20"
            max="120"
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
          />

          <label>글자 색상</label>
          <input
            type="color"
            value={fontColor}
            onChange={(e) => setFontColor(e.target.value)}
          />

          <label>가로 위치: {textX}</label>
          <input
            type="range"
            min="0"
            max={dimensions.width}
            value={textX}
            onChange={(e) => setTextX(Number(e.target.value))}
          />

          <label>세로 위치: {textY}</label>
          <input
            type="range"
            min="0"
            max={dimensions.height}
            value={textY}
            onChange={(e) => setTextY(Number(e.target.value))}
          />
        </div>
      </section>


      <section className="template-section">
        <h2>템플릿 관리</h2>


        <div className="json-controls">
          <button onClick={exportJSON}>
            JSON 백업 다운로드
          </button>

          <label className="json-upload">
            JSON 백업 가져오기
            <input
              type="file"
              accept=".json,application/json"
              onChange={importJSON}
            />
          </label>
        </div>

        <div className="template-create">
          <input
            type="text"
            placeholder="새 템플릿 이름"
            value={newTemplateName}
            onChange={(e) => setNewTemplateName(e.target.value)}
          />

          <button onClick={saveTemplate}>
            현재 디자인 저장
          </button>
        </div>

        <div className="template-list">
          {templates.map((template) => (
            <div className="template-card" key={template.id}>
              {editingTemplateId === template.id ? (
                <>
                  <input
                    value={editingTemplateName}
                    onChange={(e) => setEditingTemplateName(e.target.value)}
                  />

                  <button onClick={() => renameTemplate(template.id)}>
                    저장
                  </button>

                  <button onClick={() => setEditingTemplateId(null)}>
                    취소
                  </button>
                </>
              ) : (
                <>
                  <strong>{template.name}</strong>

                  <button onClick={() => loadTemplate(template)}>
                    불러오기
                  </button>

                  <button
                    onClick={() => {
                      setEditingTemplateId(template.id)
                      setEditingTemplateName(template.name)
                    }}
                  >
                    이름 수정
                  </button>

                  <button onClick={() => deleteTemplate(template.id)}>
                    삭제
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

export default App
