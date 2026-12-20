# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 命令

```bash
npm run dev      # Vite dev server, http://localhost:5173
npm run build    # 生产构建到 dist/
npm run preview  # 预览 dist/ 产物
npm run lint     # oxlint(不是 eslint)
```

**没有任何测试框架** —— 没有 vitest / jest / playwright,`package.json` 里也没有 `test` script。所以「跑测试」这条路不存在,改动要靠下面的「如何验证」来做。

`package-lock.json` 里 99 个条目的 `resolved` 都指向 `registry.npmmirror.com`(阿里镜像源),复现安装用 `npm ci`。

## 架构

单页面 React 19 + Vite 8 + Tailwind v4。无路由、无状态库、无数据层 —— 整个应用的状态就是 `NewsCardEditor` 里的一个 `useState` 对象。

数据流是单向的一条线:

```
NewsCardEditor 持有 card 状态
   ├─→ <NewsCard {...card}>          渲染预览
   └─→ <ExportButton getCardNode={…}> 导出
            └─→ exportCard(node)  in src/utils/exportImage.js
```

`App.jsx` 只做组合,不含逻辑。组件之间用**回调**(`getCardNode`)和**展开 props**传递,不传 ref 对象 —— 所以 `ExportButton` 不需要知道 ref 的存在。

目录布局(`components/` 平铺 + `utils/`)是用户明确指定的。不要自行新增子目录层,除非确实需要;模板这类数据目前内联在 `NewsCardEditor.jsx` 里,条目多起来再考虑拆分。

## 必须守住的几条约定

这些约定跨多个文件,单看某一处看不出来 —— 破坏它们通常不会报错,只会静默产出错误的图。

### 1. 导出尺寸是 1200×630,靠两层配合实现

`NewsCard` 是 **600×315 CSS px**,导出时 `scale: 2` → 1200×630。

- **不要改动 `NewsCard` 根节点的 `w-[600px] h-[315px]`**。改了导出尺寸就变,而 UI 上写的「1200 × 630」不会跟着变。
- 高度写死 + `overflow-hidden` + `line-clamp` 是**故意的**:长文本被截断,而不是撑高卡片。这样预览所见即导出所得。

### 2. 阴影挂外层、`ref` 挂内层

```jsx
<div className="shadow-card …">        {/* 装饰,不进图 */}
  <div ref={cardRef}>                  {/* html2canvas 只截这棵子树 */}
    <NewsCard />
```

html2canvas 只渲染 ref 子树,所以卡片投影在预览里有、导出的 PNG 里没有。**不要把 shadow / 动画加进 `NewsCard` 内部**。

### 3. 新增字体必须同步登记到导出等待列表

`src/utils/exportImage.js` 里显式 `document.fonts.load(…)` 了每个用到的字族和字重。截图与字体加载是竞态,漏登记的字族会在导出时静默渲染成 fallback 字形(预览正常、PNG 不对)。

**在 `NewsCard` 里引入任何新的 `font-family` + 字重组合,必须同时加进那个 load 列表。**

### 4. 中文字体与字重

- 中文字形 Playfair / Merriweather 都没有,靠 `@fontsource/noto-serif-sc` 兜底。
- 字体栈顺序是**拉丁字体在前、Noto Serif SC 在后**:拉丁字符由 Playfair / Merriweather 命中,只有中文落到 Noto。
- **不要给中文文本加 `italic`** —— 中文没有斜体字形,浏览器只会机械倾斜成假斜体。层级请用字号 + 颜色表达。
- 同理,系统字体 `SimSun` 只有单一字重,是上一轮换成 Noto Serif SC 的原因。Noto 只导入了 **400 和 900** 两个字重(其余字重会被合成加粗)。中文字体包是整字集单文件、无法按 `unicode-range` 切片,每个字重约 1.4MB woff2 —— 这是已知且已接受的体积代价。

### 5. 用 html2canvas-pro,不是 html2canvas

Tailwind v4 的**默认色板全是 `oklch()`**,原版 html2canvas 自 2022 年起未再发版、解析不了该颜色函数,会直接抛错。`html2canvas-pro` 是同 API 的维护分支。

自配的 `ink-*` / `gold-*` 是 hex,但组件里仍有用到 Tailwind 内置色板(如 `neutral-*`)。**换回原版 html2canvas 前必须先清掉所有 oklch 用法。**

### 6. 图片读成 dataURL

上传的图片用 `FileReader.readAsDataURL` 存进状态,导出时不受跨域限制、不会污染 canvas。`useCORS: true` 是为将来真的塞外链图片 URL 留的(届时对方服务器需返回 `Access-Control-Allow-Origin`)。

### 7. 模板只覆盖文字字段

`applyTemplate` 保留已上传的图片是**有意的** —— 避免误点一次模板就丢掉用户素材。给 `EMPTY_CARD` 加字段时注意别把这个行为改掉。

## Tailwind v4:配置在 CSS 里

**没有 `tailwind.config.js`,v4 也不再读它。** 全部配置在 `src/index.css` 的 `@theme` 块中。命名空间决定生成什么工具类:

| 命名空间 | 生成 |
|---|---|
| `--color-*` | `bg-*` / `text-*` / `border-*` / `ring-*` |
| `--font-*` | `font-*` |
| `--shadow-*` | `shadow-*` |
| `--drop-shadow-*` | `drop-shadow-*` |

自定义 token:`ink-50…900`(墨色梯度)、`gold-100…700`(金色强调)、`font-display`(Playfair,标题)、`font-serif`(Merriweather,正文)、`shadow-card` / `shadow-lift` / `shadow-rule` / `drop-shadow-paper`。

**v4 只为「被实际用到」的主题值产出 CSS。** 所以在 `dist` 里 grep 一个没被任何组件使用的 token(例如 `drop-shadow-paper`)会搜不到 —— 这是正常的,不代表配置失效,用到时才生成。需要强制全部输出就写 `@theme static`。

字体子集入口:`@fontsource/*` 的默认入口会把 cyrillic / vietnamese / latin-ext 一起打包(曾导致 54 个文件 / 1.4MB)。拉丁字体一律用 `latin-*.css` 入口。

## 如何验证改动

没有测试,所以靠**实际渲染**。dev server 跑起来后,Edge 无头截图(本机 Edge 在 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`):

```bash
msedge --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
  --virtual-time-budget=20000 --window-size=1500,900 \
  --screenshot="out.png" http://localhost:5173/
```

`--virtual-time-budget` 要给足,否则字体还没加载完就截了,会误判成字体问题。截图里文字太小看不清字形时,本机有 Python + PIL,可以裁剪放大后再读(判断中文究竟是衬线还是合成加粗,只能靠放大看)。

**尚未验证过的两处**,改到相关代码时优先补测:
- 实际点导出按钮、量产出的 PNG 是否真是 1200×630(目前该尺寸是从 CSS 尺寸 × scale 推导的)
- 上传图片后右侧 230px 图片栏的两栏布局(此前截图均未带图片)

## 其他

- `README.md` 是 create-vite 的未修改模板文本,不含本项目信息,不要当权威文档。
- `src/assets/`(`hero.png` / `react.svg` / `vite.svg`)是模板遗留、当前无人引用;因为项目还不是 git 仓库,未擅自删除。
- `.oxlintrc.json` 开启了 `react/only-export-components`(`allowConstantExport`)。在组件文件里导出非组件内容会告警 —— 辅助常量放在模块内部、不导出即可。
- 项目**尚未 `git init`**。
