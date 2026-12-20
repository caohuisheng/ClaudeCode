import { useRef, useState } from 'react'
import ExportButton from './ExportButton'
import NewsCard from './NewsCard'

/* 预设模板。放在这里是因为约定的目录结构里没有 data/ 层;
   模板超过十几条、或要支持外部 JSON 加载时,再拆成独立文件。 */
const TEMPLATES = [
  {
    id: 'markets',
    name: '市场',
    card: {
      category: 'Markets',
      headline: '科技股领涨,纳指创下年内新高',
      deck: '投资者押注利率见顶,资金重新流向成长型板块',
      summary: '分析师提醒,主要股指估值已处于历史高位,短期波动风险不容忽视。',
      byline: 'Jane Doe',
    },
  },
  {
    id: 'technology',
    name: '科技',
    card: {
      category: 'Technology',
      headline: '生成式 AI 进入企业深水区',
      deck: '从试点到规模化部署,落地成本成为新的分水岭',
      summary: '多家公司表示,真正的瓶颈不在模型能力,而在数据治理与流程重构。',
      byline: 'Alex Chen',
    },
  },
  {
    id: 'world',
    name: '国际',
    card: {
      category: 'World',
      headline: '全球供应链再度承压',
      deck: '红海航线扰动推高运费,欧洲制造商首当其冲',
      summary: '航运数据提供商称,绕行成本已传导至零售端价格。',
      byline: 'Maria Lopez',
    },
  },
  {
    id: 'opinion',
    name: '观点',
    card: {
      category: 'Opinion',
      headline: '低利率时代真的结束了吗?',
      deck: '市场对通胀路径的判断,可能过于乐观',
      summary: '本轮周期与过去四十年最大的不同,在于财政政策的角色已经改变。',
      byline: 'Robert Hayes',
    },
  },
]

const DATE = '2026-12-20'

const EMPTY_CARD = {
  category: '',
  headline: '',
  deck: '',
  summary: '',
  byline: '',
  date: DATE,
  image: null,
}

/* 表单控件统一样式:WSJ 风格 —— 小号大写字距标签 + 干净边框 + 金色聚焦 */
const FIELD =
  'w-full rounded-none border border-ink-200 bg-white px-3 py-2 text-sm text-ink-800 transition-colors placeholder:text-ink-300 focus:border-gold-500 focus:outline-none'

const LABEL = 'text-[10px] font-semibold tracking-[0.18em] text-ink-400 uppercase'

export default function NewsCardEditor() {
  const [card, setCard] = useState({ ...TEMPLATES[0].card, date: DATE, image: null })
  const [activeTemplate, setActiveTemplate] = useState(TEMPLATES[0].id)
  const [isDragging, setIsDragging] = useState(false)

  const cardRef = useRef(null)
  const fileInputRef = useRef(null)

  const onChange = (key, value) => setCard((c) => ({ ...c, [key]: value }))

  /* 模板只覆盖文字字段:用户已上传的图片保留,否则一次误点就会丢掉素材 */
  function applyTemplate(template) {
    setActiveTemplate(template.id)
    setCard((c) => ({ ...c, ...template.card }))
  }

  function readImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    // 读成 dataURL 而不是 blob URL —— 导出时不受跨域限制
    reader.onload = () => onChange('image', reader.result)
    reader.readAsDataURL(file)
  }

  function handleDrop(e) {
    e.preventDefault()
    setIsDragging(false)
    readImageFile(e.dataTransfer.files?.[0])
  }

  return (
    <div className="min-h-screen bg-ink-50 p-8 font-sans">
      <div className="mx-auto max-w-6xl">
        {/* ── 模板选择器:编辑器上方 ───────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-200 pb-6">
          <span className={`${LABEL} mr-1`}>模板</span>
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => applyTemplate(t)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
                activeTemplate === t.id
                  ? 'border-gold-500 bg-gold-500 text-white'
                  : 'border-ink-200 bg-white text-ink-500 hover:border-gold-500 hover:text-gold-600'
              }`}
            >
              {t.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setActiveTemplate(null)
              setCard((c) => ({ ...EMPTY_CARD, image: c.image }))
            }}
            className="ml-auto text-xs text-ink-400 underline-offset-4 transition-colors hover:text-gold-600 hover:underline"
          >
            清空
          </button>
        </div>

        <div className="mt-8 flex flex-col gap-10 lg:flex-row">
          {/* ── 左:表单 ─────────────────────────────────── */}
          <form className="flex w-full shrink-0 flex-col gap-4 lg:w-96">
            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>分类 Category</span>
              <input
                value={card.category}
                onChange={(e) => onChange('category', e.target.value)}
                placeholder="Markets"
                className={FIELD}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>标题 Headline</span>
              <input
                value={card.headline}
                onChange={(e) => onChange('headline', e.target.value)}
                placeholder="不超过三行"
                className={FIELD}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>副标题 Deck</span>
              <input
                value={card.deck}
                onChange={(e) => onChange('deck', e.target.value)}
                placeholder="一句话补充"
                className={FIELD}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>摘要 Summary</span>
              <textarea
                value={card.summary}
                onChange={(e) => onChange('summary', e.target.value)}
                rows={4}
                placeholder="导语,超过两行会被截断"
                className={`${FIELD} resize-none`}
              />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>作者 Byline</span>
                <input
                  value={card.byline}
                  onChange={(e) => onChange('byline', e.target.value)}
                  placeholder="Jane Doe"
                  className={FIELD}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>日期 Date</span>
                <input
                  type="date"
                  value={card.date}
                  onChange={(e) => onChange('date', e.target.value)}
                  className={FIELD}
                />
              </label>
            </div>

            {/* ── 特色图片:拖拽 + 点击 ─────────────────────── */}
            <div className="flex flex-col gap-1.5">
              <span className={LABEL}>特色图片 Featured Image(可选)</span>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => readImageFile(e.target.files?.[0])}
              />

              {card.image ? (
                <div className="relative border border-ink-200 bg-white p-2">
                  <img
                    src={card.image}
                    alt="已上传的图片预览"
                    className="h-28 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onChange('image', null)}
                    className="absolute top-3 right-3 bg-ink-900/80 px-2 py-1 text-[10px] tracking-wider text-white uppercase transition-colors hover:bg-gold-600"
                  >
                    移除
                  </button>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      fileInputRef.current?.click()
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex h-28 cursor-pointer flex-col items-center justify-center gap-1 border border-dashed text-center transition-colors ${
                    isDragging
                      ? 'border-gold-500 bg-gold-100'
                      : 'border-ink-300 bg-white hover:border-gold-500'
                  }`}
                >
                  <span className="text-xs text-ink-500">拖拽图片到此处</span>
                  <span className="text-[10px] tracking-[0.12em] text-ink-400 uppercase">
                    或点击选择文件
                  </span>
                </div>
              )}
            </div>
          </form>

          {/* ── 右:实时预览 ───────────────────────────────── */}
          <div className="flex flex-1 flex-col gap-5">
            <span className={LABEL}>实时预览 Preview</span>

            <div className="overflow-auto pb-2">
              {/* 阴影挂外层、ref 挂内层 —— 预览有质感,导出图里不带阴影 */}
              <div className="inline-block shadow-card transition-shadow hover:shadow-lift">
                <div ref={cardRef}>
                  <NewsCard {...card} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <ExportButton getCardNode={() => cardRef.current} />
              <span className="text-[10px] tracking-[0.12em] text-ink-400 uppercase">
                1200 × 630 PNG
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
