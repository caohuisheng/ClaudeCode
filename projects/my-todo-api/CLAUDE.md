# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 命令

```bash
npm install    # lock 里 65 条 resolved 全部指向 registry.npmmirror.com（用户 npm registry 已设为阿里镜像），复现安装用 npm ci
npm start      # node src/index.js，默认 http://localhost:3000，用 PORT=4000 npm start 覆盖
npm run dev    # node --watch，Node 内置热重载，没有 nodemon
```

**没有测试框架，也没有 linter** —— `package.json` 里没有 `test` script，依赖只有 express 一个。改动只能靠下面「如何验证改动」实跑。

## 架构

Express **5**（不是 4）。只有两个源文件，职责分得很开：

- `src/index.js` —— 装配层：`express.json()`、请求日志、`/health`、挂载 `/todos`、404 兜底、统一错误处理、启动监听。
- `src/routes/todos.js` —— 内存数据（`todos` 数组 + 自增 `nextId`）+ 全部业务路由 + 字段校验。

### 错误处理是跨文件的约定（单看一个文件看不出来）

路由里**不写** `res.status(400).json(...)`，而是 `throw httpError(400, 'ValidationError', '…')`，由 `src/index.js` 末尾的 4 参数错误处理中间件统一转成 `{ error, message }`。由此推出几条必须守住的：

- 错误处理中间件必须留在中间件链**最后**且保持 4 个参数，路由的注册要排在 404 兜底之前。
- 路由处理器保持**同步 throw**（不混用 async + try/catch 两种风格）。Express 5 会捕获同步 throw。
- `err.type === 'entity.parse.failed'` 那个特判是 `express.json()` 解析失败专用 → 400；它发生在进入路由之前，只能靠 `err.type` 识别。
- 5xx 只回「服务器内部错误」，不把 `err.message` 泄漏出去；`err.code`（如 `ValidationError`）就是响应里的 `error` 字段。

### 两条给未来改动埋的线

- `app.listen` 只在 `require.main === module` 时执行，其余情况只导出 `app` —— 这样 `require('../src/index')` 就能直接喂给 supertest，不用起真实端口。
- router 上挂了 `reset()`（清空数据并把 `nextId` 归 1），**没有**暴露成 HTTP 接口，是留给将来写测试用的。

## 有意为之，别顺手"修正"

- **PUT 是部分更新语义**：`title` / `completed` 传其中任意一个即可，未传的字段保持不变。这不是 HTTP PUT 的全量替换，README 里已明确写了。为了让「只勾完成状态」不必重复带标题才这样设计。
- **DELETE 返回 200 + 被删除的对象**，不是 204 空响应 —— 因为需求要求「响应统一用 JSON」。
- **`:id` 用 `/^\d+/` 校验后转数字**，不用 `parseInt`。所以 `/todos/1abc` 是 400 `InvalidId`，而不是被静默当成 id=1。
- **零额外依赖**：校验手写在路由/工具函数里，没有引 zod、express-validator 之类。
- 别按 Express 4 的习惯改代码。Express 5 底层换成 path-to-regexp v8，通配符语法变了（要加通配路由得写成 `/*splat` 而不是 `*`）。

## 如何验证改动

没有测试，所以靠实跑。起服务后逐条 curl：

```bash
PORT=3111 node src/index.js &
curl -s -w '\n[%{http_code}]\n' localhost:3111/todos/1
```

- **Git Bash 里 `curl -d '{"title":"中文"}'` 的中文会被 shell 编码破坏**（服务端回显乱码），这是终端问题不是接口问题。要传中文用 `--data-binary @body.json`（文件存 UTF-8），或改英文值、`\u` 转义。
- README 的「错误场景」一节已经列好全部 400/404 用例，加新的错误分支时照着补一条，重点看**状态码 + 错误体**是否符合上面的约定。

## 其他

- git 仓库根目录在**上两级**（`D:/code/AIProgramming/ClaudeCode`），本目录没有 `.git`。提交是整仓一起提交，会连带 `projects/` 下其他项目 —— 别在本目录单独 `git init`。
- 同级 `projects/wsj-news-card-generator/` 有自己的 CLAUDE.md，风格与本文件一致。
- `README.md` 是本项目的实际文档（接口表、字段表、错误码表、curl 用例齐全）。改动接口行为时同步更新它，别让它过期。
