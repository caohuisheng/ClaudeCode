const express = require('express');
const todosRouter = require('./routes/todos');

const app = express();
const PORT = process.env.PORT || 3000;

// 解析 JSON 请求体
app.use(express.json());

// 简单的请求日志
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

// 健康检查，方便确认服务已启动
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.use('/todos', todosRouter);

// 404：没有匹配到任何路由
app.use((req, res) => {
  res.status(404).json({
    error: 'NotFound',
    message: `${req.method} ${req.originalUrl} 不存在`,
  });
});

// 统一错误处理（4 个参数，必须放在最后）
app.use((err, req, res, next) => {
  // express.json() 解析失败
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'BadRequest', message: '请求体不是合法的 JSON' });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);

  res.status(status).json({
    error: err.code || (status >= 500 ? 'InternalServerError' : 'Error'),
    message: status >= 500 ? '服务器内部错误' : err.message,
  });
});

// 直接运行 src/index.js 时启动监听；被 require 时只导出 app（便于测试）
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Todo API 已启动: http://localhost:${PORT}`);
    console.log(`试一下: curl http://localhost:${PORT}/todos`);
  });
}

module.exports = app;
