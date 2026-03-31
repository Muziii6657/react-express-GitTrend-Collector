# GitHub Trending Collector

一个基于 React + Express + Vite 的 GitHub 热门项目采集与展示工具。

---
！！！注意python_version文件夹，这是纯python核心功能实现，最初的核心程序，GitHub Trending Collector是在此基础上实现的！！！
Puppeteer 对标 DrissionPage：在 server.ts 中负责“打开 GitHub Trending 动态页面”和“处理 JS 动态加载”。能像真实浏览器一样运行，完美解决 GitHub 的动态渲染问题。
Axios 对标 requests/httpx：在 server.ts 中负责“直接调用 GitHub 官方 RESTful API”。支持异步高并发拉取，能够秒级获取 Star、Fork、作者等增强信息。
---

前端提供可视化筛选、搜索与排序，后端通过网页解析 + GitHub API 二次补全的方式抓取数据并持久化到本地 JSON。

## 功能特性

- 抓取 GitHub Trending 页面仓库列表
- 使用 GitHub REST API 补充仓库详情（stars、forks、watchers、issues、license 等）
- 支持中文界面展示
- 支持按语言筛选、关键词搜索、按 stars/forks 排序
- 结果持久化到本地 `data/trending.json`
- 开发模式下由 Express 托管 Vite 中间件

## 技术栈

- 前端：React 19、TypeScript、Vite、Tailwind CSS、motion、lucide-react
- 后端：Express、TypeScript、axios、cheerio、cors
- 数据：JSON 文件存储（`data/trending.json`）

## 项目结构

```text
.
├─ data/
│  └─ trending.json
├─ src/
│  ├─ App.tsx
│  ├─ index.css
│  └─ main.tsx
├─ index.html
├─ server.ts
├─ package.json
└─ tsconfig.json
```

1. **根目录核心文件**
server.ts (核心后端逻辑):
这是项目的“大脑”。它负责启动 Web 服务器。
核心功能实现： 里面定义了 /api/scrape 接口，使用 Axios 访问 GitHub 官网，并用 Cheerio 提取数据。
它还负责将抓取到的数据保存到本地文件中。
package.json:
项目的配置清单。记录了项目依赖哪些库（如 React, Express, Axios）以及运行项目的命令（如 npm run dev）。
vite.config.ts:
前端构建工具 Vite 的配置文件，负责处理代码的编译和热更新。
tsconfig.json:
TypeScript 的配置文件，定义了代码检查和编译的规则。
2. **src/ 目录 (前端界面)**
src/App.tsx:
核心前端逻辑： 这是您看到的网页界面。它负责调用后端的 API，并将返回的 JSON 数据渲染成美观的卡片列表。
包含了搜索、过滤和排序的交互逻辑。
src/main.tsx:
前端的入口文件，负责将 React 应用挂载到 HTML 页面上。
src/index.css:
定义了全局样式，使用了 Tailwind CSS 来快速构建响应式布局。
3. **data/ 目录 (数据持久化)**
data/trending.json:
这是后端抓取后的“成果”。数据被抓取下来后会以 JSON 格式存储在这里，前端每次刷新页面都会从这个文件读取数据，这样就不需要每次都去请求 GitHub 官网，速度极快。
4. **其他**
index.html:
网页的壳子，所有的 React 组件最终都会显示在这个文件里。



## 运行环境

- Node.js 18+
- npm 9+

## 快速开始

1. 安装依赖

```bash
npm install
```

会根据 **package.json** 文件在您的文件夹下创建一个 **node_modules** 目录

还会生成一个 **package-lock.json** 文件，记录了每个库的具体版本号和下载地址，确保下次安装时一模一样。

2. （可选）配置 GitHub Token（用于提高 API 速率限制）

```bash
# Windows PowerShell
$env:GITHUB_TOKEN="your_token"

# macOS / Linux
export GITHUB_TOKEN="your_token"
```
![Uploading image.png…]()

3. 启动开发环境

```bash
npm run dev
```

服务默认启动在：

- http://localhost:3000

![image-20260320215149346](readme.assets/image-20260320215149346.png)

## 可用脚本

```bash
npm run dev      # 启动 Express + Vite 开发服务
npm run build    # 构建前端产物到 dist
npm run preview  # 预览前端构建结果（Vite preview）
npm run lint     # TypeScript 类型检查
```

说明：当前 `clean` 脚本是 `rm -rf dist`，在 Windows 原生命令行可能不可用，可改为跨平台工具（如 rimraf）。

## API 说明

### GET /api/health

**windows**：                       Invoke-RestMethod -Uri http://localhost:3000/api/health

**Mac/Linux/Git Bash:**     curl http://localhost:3000/api/health

健康检查。

示例响应：

```json
{
	"status": "ok",
	"time": "2026-03-20T10:00:00.000Z"
}
```

![image-20260320215005810](readme.assets/image-20260320215005810.png)

### GET /api/trending

读取本地 `data/trending.json` 并返回当前缓存结果。

### POST /api/scrape

触发抓取流程：

1. 请求 GitHub Trending 页面
2. 使用 cheerio 解析仓库基础信息
3. 调用 GitHub API 补充更多字段
4. 保存到 `data/trending.json`

示例响应：

```json
{
	"success": true,
	"count": 15,
	"data": []
}
```

## 数据字段

每条仓库数据包含：

- `repoPath`
- `name`
- `author`
- `description`
- `language`
- `stars`
- `forks`
- `url`
- `watchers`（可选）
- `open_issues`（可选）
- `last_update`（可选）
- `created_at`（可选）
- `license`（可选）

![image-20260320215210617](readme.assets/image-20260320215210617.png)

## 部署说明

生产模式推荐流程：

```bash
npm run build
NODE_ENV=production npm run dev
```

说明：`server.ts` 在 `NODE_ENV=production` 下会优先托管 `dist` 静态文件，并为 `.html/.js/.css/.json` 显式设置 UTF-8 `Content-Type`。

## 常见问题

### 1) 页面出现中文乱码

- 确保编辑器保存为 UTF-8
- 确保浏览器不是读取旧缓存（强刷页面）
- 生产模式下确认响应头携带 `charset=utf-8`

### 2) 抓取失败或超时

- 网络波动导致 GitHub 页面请求失败
- 后端已内置重试（指数退避）
- 可稍后再次点击“刷新列表”重试

### 3) GitHub API 限流

- 未配置 `GITHUB_TOKEN` 时限制更严格
- 建议在环境变量中配置 Token



