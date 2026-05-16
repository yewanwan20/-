# Knowledge Butler

本地知识库 RAG 应用，支持上传文档并进行智能问答。

## 功能

- **文档管理** — 上传 PDF、TXT、Markdown、网页链接，自动分块并向量化
- **智能问答** — 基于文档内容进行 RAG（检索增强生成）对话
- **对话管理** — 支持多轮对话，保留历史记录
- **完全本地** — 数据存储在本地 SQLite，无需额外数据库服务

## 技术栈

Next.js + sql.js + DeepSeek API

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env.local
# 编辑 .env.local，填入你的 DeepSeek API Key（从 https://platform.deepseek.com/api_keys 获取）

# 3. 启动开发服务器
npm run dev
```

打开 http://localhost:3000 即可使用。

## 环境变量

| 变量 | 必填 | 说明 |
|------|------|------|
| `DEEPSEEK_API_KEY` | 是 | DeepSeek API 密钥 |
