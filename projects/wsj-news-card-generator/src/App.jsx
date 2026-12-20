import NewsCardEditor from './components/NewsCardEditor'

/* 编辑器自己持有卡片状态、模板、表单和预览两栏布局,
   App 只负责把它挂进来 —— 这样将来加路由/多页面时不用先拆这一层。 */
export default function App() {
  return <NewsCardEditor />
}
