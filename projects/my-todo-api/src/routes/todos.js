const express = require('express');

const router = express.Router();

/**
 * 内存数据存储。
 * 服务重启后数据会丢失，这里只是为了演示，不涉及任何数据库。
 */
let nextId = 3;
const todos = [
  {
    id: 1,
    title: '学习 Express 路由',
    completed: false,
    createdAt: '2026-01-01T08:00:00.000Z',
  },
  {
    id: 2,
    title: '写一份 README',
    completed: true,
    createdAt: '2026-01-01T08:05:00.000Z',
  },
];

/* ------------------------------- 工具函数 ------------------------------- */

/** 构造一个带 status 的错误，交给统一错误处理中间件 */
function httpError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

/** 解析并校验路径参数 id */
function parseId(raw) {
  if (!/^\d+$/.test(raw)) {
    throw httpError(400, 'InvalidId', `id 必须是正整数，收到 "${raw}"`);
  }
  return Number(raw);
}

/** 按 id 查找，找不到抛 404 */
function findTodo(rawId) {
  const id = parseId(rawId);
  const todo = todos.find((t) => t.id === id);
  if (!todo) {
    throw httpError(404, 'NotFound', `id 为 ${id} 的 todo 不存在`);
  }
  return todo;
}

/** 校验 title，返回错误信息或 null */
function validateTitle(value) {
  if (typeof value !== 'string') return 'title 必须是字符串';
  if (value.trim() === '') return 'title 不能为空';
  if (value.trim().length > 200) return 'title 长度不能超过 200 个字符';
  return null;
}

/** 校验 completed */
function validateCompleted(value) {
  if (typeof value !== 'boolean') return 'completed 必须是布尔值 (true / false)';
  return null;
}

/* -------------------------------- 路由 -------------------------------- */

// GET /todos —— 返回全部 todo
router.get('/', (req, res) => {
  res.json(todos);
});

// GET /todos/:id —— 返回单个 todo
router.get('/:id', (req, res) => {
  res.json(findTodo(req.params.id));
});

// POST /todos —— 新建 todo
// body: { title: string, completed?: boolean }
router.post('/', (req, res) => {
  const body = req.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw httpError(400, 'BadRequest', '请求体必须是一个 JSON 对象');
  }

  const titleError = validateTitle(body.title);
  if (titleError) throw httpError(400, 'ValidationError', titleError);

  if (body.completed !== undefined && validateCompleted(body.completed)) {
    throw httpError(400, 'ValidationError', validateCompleted(body.completed));
  }

  const todo = {
    id: nextId++,
    title: body.title.trim(),
    completed: body.completed === undefined ? false : body.completed,
    createdAt: new Date().toISOString(),
  };
  todos.push(todo);

  res.status(201).location(`/todos/${todo.id}`).json(todo);
});

// PUT /todos/:id —— 更新 todo（支持只传 title 或 completed 其中之一）
router.put('/:id', (req, res) => {
  const todo = findTodo(req.params.id);
  const body = req.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw httpError(400, 'BadRequest', '请求体必须是一个 JSON 对象');
  }

  const hasTitle = body.title !== undefined;
  const hasCompleted = body.completed !== undefined;
  if (!hasTitle && !hasCompleted) {
    throw httpError(400, 'ValidationError', '请求体至少要包含 title 或 completed 中的一个字段');
  }

  if (hasTitle) {
    const titleError = validateTitle(body.title);
    if (titleError) throw httpError(400, 'ValidationError', titleError);
  }
  if (hasCompleted) {
    const completedError = validateCompleted(body.completed);
    if (completedError) throw httpError(400, 'ValidationError', completedError);
  }

  if (hasTitle) todo.title = body.title.trim();
  if (hasCompleted) todo.completed = body.completed;
  todo.updatedAt = new Date().toISOString();

  res.json(todo);
});

// DELETE /todos/:id —— 删除 todo，返回被删除的对象
router.delete('/:id', (req, res) => {
  const todo = findTodo(req.params.id);
  todos.splice(todos.indexOf(todo), 1);
  res.json(todo);
});

/* ------------------------------ 内部辅助 ------------------------------ */

// 方便在测试里重置数据（不对外暴露成接口）
router.reset = () => {
  todos.length = 0;
  nextId = 1;
};

module.exports = router;
