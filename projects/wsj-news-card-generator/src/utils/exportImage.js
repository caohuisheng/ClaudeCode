import html2canvas from 'html2canvas-pro'

/**
 * 把一个 DOM 节点渲染成 PNG 并触发下载。
 *
 * @param {HTMLElement} node     要导出的卡片根节点
 * @param {object}      options
 * @param {string}      options.filename  下载文件名
 * @param {number}      options.scale     像素倍率,2 表示 2x 高清
 * @param {string}      options.backgroundColor  背景色(卡片有透明区域时必填)
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function exportCard(node, options = {}) {
  const { filename = 'news-card.png', scale = 2, backgroundColor = '#ffffff' } = options

  if (!node) throw new Error('exportCard: 找不到要导出的节点')

  // 字体没加载完就截图会拿到 fallback 字形。document.fonts.ready 只保证
  // 已声明的字体就绪,所以再显式 load 一次本次要用的字族。
  if (document.fonts) {
    await Promise.all([
      document.fonts.load('700 40px "Playfair Display"'),
      document.fonts.load('900 40px "Playfair Display"'),
      document.fonts.load('400 17px "Merriweather"'),
      document.fonts.load('300 17px "Merriweather"'),
      // 中文标题/正文实际命中的字族,字重需与 NewsCard 里用的一致
      document.fonts.load('900 30px "Noto Serif SC"'),
      document.fonts.load('400 30px "Noto Serif SC"'),
    ])
    await document.fonts.ready
  }

  const canvas = await html2canvas(node, {
    scale,
    backgroundColor,
    useCORS: true, // 卡片内含外链图片时必须开启,且服务端要允许跨域
    logging: false,
  })

  downloadCanvas(canvas, filename)
  return canvas
}

/** 从 canvas 直接下载,配合预览使用 */
export function downloadCanvas(canvas, filename = 'news-card.png') {
  const link = document.createElement('a')
  link.download = filename
  link.href = canvas.toDataURL('image/png')
  link.click()
}
