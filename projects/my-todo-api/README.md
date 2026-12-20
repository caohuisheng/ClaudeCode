# my-todo-api

一个基于 **Node.js + Express** 的 Todo REST API 示例项目。数据保存在内存数组中，**不使用数据库**，服务重启后数据会重置。

## 目录结构

```
my-todo-api/
├── src/
│   ├── index.js       # 入口文件：中间件、错误处理、启动服务
│   └── routes/
│       └── todos.js   # Todo 路由 + 内存数据存储
├── package.json
├── .gitignore
└── README.md
```

## 环境要求

- Node.js >= 18（开发时使用 v22）

## 启动

```bash
npm install     # 安装依赖
npm start       # 启动服务，默认 http://localhost:3000
```

开发时可以用热重载：

```bash
npm run dev     # 依赖 Node 内置的 --watch
```

自定义端口：

```bash
PORT=4000 npm start
```

启动成功后会看到：

```
Todo API 已启动: http://localhost:3000
```

## 数据模型

每个 todo 对象形如：

```json
{
  "id": 1,
  "title": "学习 Express 路由",
  "completed": false,
  "createdAt": "2026-01-01T08:00:00.000Z"
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | number | 自增正整数，由服务端生成 |
| `title` | string | 必填，非空，最长 200 字符 |
| `completed` | boolean | 是否完成，默认 `false` |
| `createdAt` | string | ISO 8601 格式的创建时间 |
| `updatedAt` | string | 仅在被 PUT 更新过之后出现 |

服务启动时内置了 2 条示例数据，方便直接测试 GET 接口。

## 接口一览

| 方法 | 路径 | 说明 | 成功状态码 |
| --- | --- | --- | --- |
| GET | `/todos` | 获取全部 todo | 200 |
| GET | `/todos/:id` | 获取单个 todo | 200 |
| POST | `/todos` | 新建 todo | 201 |
| PUT | `/todos/:id` | 更新 todo | 200 |
| DELETE | `/todos/:id` | 删除 todo | 200 |
| GET | `/health` | 健康检查 | 200 |

> `PUT /todos/:id` 采用“部分更新”的语义：请求体中 `title`、`completed` 至少传一个即可，未传的字段保持不变。这样只需要改完成状态时不必重复带上标题。

## 请求与响应

- 请求体统一使用 `Content-Type: application/json`。
- 响应统一是 JSON（DELETE 成功时返回被删除的那个对象）。
- 全部字段和值都按字面量校验，类型不对返回 400。

### 错误格式

所有错误都返回统一结构：

```json
{
  "error": "ValidationError",
  "message": "title 不能为空"
}
```

| 状态码 | `error` | 触发场景 |
| --- | --- | --- |
| 400 | `BadRequest` | 请求体不是合法 JSON，或不是 JSON 对象 |
| 400 | `InvalidId` | `:id` 不是正整数，例如 `/todos/abc` |
| 400 | `ValidationError` | `title` / `completed` 字段缺失或类型错误 |
| 404 | `NotFound` | id 不存在，或访问了未定义的路由 |
| 500 | `InternalServerError` | 未预期的服务端异常 |

## 用 curl 测试

以下命令假设服务运行在 `http://localhost:3000`。Windows 的 Git Bash / PowerShell 都可以直接执行（PowerShell 中把行尾的 `\` 换成反引号 `` ` ``）。

### 1. 获取全部 todo

```bash
curl http://localhost:3000/todos
```

### 2. 获取单个 todo

```bash
curl http://localhost:3000/todos/1
```

### 3. 新建 todo

```bash
curl -X POST http://localhost:3000/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"买牛奶"}'
```

返回 `201 Created`，响应头里带 `Location: /todos/3`：

```json
{
  "id": 3,
  "title": "买牛奶",
  "completed": false,
  "createdAt": "2026-01-01T08:10:00.000Z"
}
```

也可以同时指定 `completed`：

```bash
curl -X POST http://localhost:3000/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"已经做完的事","completed":true}'
```

### 4. 更新 todo

只改标题：

```bash
curl -X PUT http://localhost:3000/todos/3 \
  -H "Content-Type: application/json" \
  -d '{"title":"买酸奶"}'
```

只标记完成：

```bash
curl -X PUT http://localhost:3000/todos/3 \
  -H "Content-Type: application/json" \
  -d '{"completed":true}'
```

### 5. 删除 todo

```bash
curl -X DELETE http://localhost:3000/todos/3
```

### 6. 错误场景

```bash
# 404：id 不存在
curl -i http://localhost:3000/todos/999

# 400：id 不是数字
curl -i http://localhost:3000/todos/abc

# 400：title 为空
curl -i -X POST http://localhost:3000/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"  "}'

# 400：completed 类型错误
curl -i -X POST http://localhost:3000/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"测试","completed":"yes"}'

# 400：请求体不是合法 JSON
curl -i -X POST http://localhost:3000/todos \
  -H "Content-Type: application/json" \
  -d '{"title":'

# 404：路由不存在
curl -i http://localhost:3000/nope
```

加 `-i` 可以同时看到状态码和响应头。

## 在代码中复用 app

`src/index.js` 导出了 `app` 实例，只有直接运行该文件时才会 `listen`。因此可以直接写测试：

```js
const request = require('supertest');
const app = require('../src/index');

test('GET /todos 返回数组', async () => {
  const res = await request(app).get('/todos');
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
});
```

## 已知限制

- 数据只存在进程内存里，重启即丢失，也没有并发控制。
- 没有鉴权、没有分页、没有持久化——这是一个教学用的最小实现。
