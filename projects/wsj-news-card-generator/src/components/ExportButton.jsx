import { useState } from 'react'
import { exportCard } from '../utils/exportImage'

/**
 * 导出按钮。自己持有 loading / error 状态,不把这些细节漏给编辑器。
 *
 * 实际渲染引擎是 html2canvas-pro(html2canvas 的维护分支,API 完全一致)。
 * 换它的原因:Tailwind v4 的默认色板全是 oklch(),原版 html2canvas 自 2022 年
 * 起未再发版,解析不了该颜色函数,会直接抛错。
 *
 * @param {() => HTMLElement | null} getCardNode  返回要截图的节点
 * @param {string} filename
 */
export default function ExportButton({
  getCardNode,
  filename = 'wsj-news-card.png',
}) {
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState(null)

  async function handleClick() {
    setIsExporting(true)
    setError(null)
    try {
      await exportCard(getCardNode(), { filename })
    } catch (e) {
      setError(e)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={isExporting}
        onClick={handleClick}
        aria-busy={isExporting}
        className="group inline-flex items-center gap-2.5 rounded-none bg-ink-900 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition-colors hover:bg-gold-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-ink-300 disabled:hover:bg-ink-300"
      >
        {isExporting ? (
          <>
            {/* 转圈:用 currentColor,不影响按钮文字色 */}
            <svg
              className="h-3.5 w-3.5 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
                className="opacity-25"
              />
              <path
                d="M12 2a10 10 0 0 1 10 10"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            导出中
          </>
        ) : (
          <>
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 19h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            导出 PNG
          </>
        )}
      </button>

      {error && (
        <p className="text-xs text-red-600">
          导出失败:{error.message}
        </p>
      )}
    </div>
  )
}
