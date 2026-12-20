/**
 * WSJ 风格新闻卡片。
 *
 * 尺寸策略:卡片本身 600×315 CSS px,导出时 scale:2 → 1200×630(社交媒体分享尺寸)。
 * 不把卡片做成 1200px 宽再靠父元素 transform 缩小,因为 html2canvas 会继承
 * 那个 transform,截出来是模糊/错位的。
 *
 * 高度写死 315px + overflow-hidden + line-clamp,保证长文本被优雅截断,
 * 而不是撑高卡片导致导出尺寸不是 1200x630。预览所见即导出所得。
 *
 * 这个节点会被原样截图,所以不要在这里加 shadow / 动画。
 */
export default function NewsCard({
  category,
  headline,
  deck,
  summary,
  byline,
  date,
  image,
}) {
  return (
    <div className="flex h-[315px] w-[600px] flex-col overflow-hidden bg-white font-serif text-ink-800">
      {/* 报头 —— 金色分隔线 */}
      <header className="flex items-baseline justify-between border-b-2 border-gold-500 px-7 pt-5 pb-2">
        <span className="font-display text-[13px] font-bold tracking-[0.2em] text-ink-900 uppercase">
          The Wall Street Journal
        </span>
        <span className="text-[10px] tracking-[0.12em] text-ink-400">{date}</span>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* 文字栏 */}
        <div className="flex flex-1 flex-col px-7 py-5">
          {/* 分类标签 —— 金色强调 */}
          <span className="text-[10px] font-bold tracking-[0.22em] text-gold-600 uppercase">
            {category}
          </span>

          <h1 className="mt-2 line-clamp-3 font-display text-[30px] leading-[1.05] font-black tracking-[-0.02em] text-ink-900">
            {headline}
          </h1>

          {/* 不加 italic:中文没有斜体字形,浏览器只会把字机械倾斜成假斜体。
              层级改用字号 + 颜色区分(400 与摘要同字重)。 */}
          {deck && (
            <p className="mt-2 line-clamp-2 text-[15px] font-normal leading-snug text-ink-600">
              {deck}
            </p>
          )}

          {/* 金色装饰短线 */}
          <div className="mt-3 h-[2px] w-10 bg-gold-300" />

          <p className="mt-3 line-clamp-2 text-[12px] font-normal leading-[1.5] text-ink-500">
            {summary}
          </p>

          {/* mt-auto 把署名压到底部 */}
          <span className="mt-auto pt-2 text-[10px] tracking-[0.14em] text-ink-400 uppercase">
            By {byline}
          </span>
        </div>

        {/* 特色图片 —— 可选,满幅贴边 */}
        {image && (
          <div className="w-[230px] shrink-0">
            <img
              src={image}
              alt=""
              crossOrigin="anonymous"
              className="h-full w-full object-cover"
            />
          </div>
        )}
      </div>
    </div>
  )
}
