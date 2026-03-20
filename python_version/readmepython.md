# GitHub Trending Python Collector

一个基于 Python 的 GitHub Trending 数据采集工具。  
它通过浏览器自动化抓取 Trending 列表，再通过 GitHub 官方 API 对仓库信息进行增强，最终输出结构化 JSON 数据，便于后续可视化、分析或二次开发。

## 项目亮点

- 支持按语言采集（如 Python、JavaScript 等）
- 浏览器自动化抓取，适应动态页面
- 异步并发请求 GitHub API，提高采集效率
- 自动输出标准 JSON，便于数据处理
- 支持通过环境变量配置 GitHub Token，减少限流影响

## 技术栈

- Python 3.9+
- DrissionPage
- httpx
- python-dotenv
- asyncio

---

### Python 版本项目目录结构

- **python_version/collector.py**: 核心逻辑文件。
  - **DrissionPage**: 负责模拟浏览器打开 GitHub Trending 页面，处理 JS 动态加载，提取基础仓库列表。
  - **httpx**: 负责异步并发调用 GitHub 官方 REST API，拉取 Star、Fork、License 等深度数据。
- **python_version/requirements.txt**: 依赖清单（包含 drissionpage, httpx, python-dotenv）。
- **python_version/README.md**: 专门针对 Python 版本的快速开始指南和技术架构说明。

---

## 操作流程

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 配置环境变量（可选但推荐）

在 python_version 目录新建 .env 文件：

```env
GITHUB_TOKEN=你的GitHubToken
```

说明：
- 未配置 Token 也可运行，但更容易触发 GitHub API 速率限制
- 建议使用具备基础读取权限的个人 Token

### 3. 运行采集

采集 Python Trending：

```bash
python collector.py python
```

![image-20260320225941962](readmepython.assets/image-20260320225941962.png)

采集 JavaScript Trending：

```bash
python collector.py javascript
```

不传参数（采集综合 Trending）：

```bash
python collector.py
```

## 输出说明

脚本默认输出到：

- [python_version/data/github_trending_python.json](python_version/data/github_trending_python.json)

![image-20260320230005908](readmepython.assets/image-20260320230005908.png)

每条仓库记录通常包含以下字段：

- repo_path: 仓库路径（owner/repo）
- name: 仓库名
- author: 作者或组织名
- description: 仓库描述
- language: 主语言
- url: GitHub 仓库链接
- stars: Star 数
- forks: Fork 数
- watchers: Watch 数
- open_issues: Issue 数
- last_update: 最近更新时间（UTC）
- created_at: 创建时间（UTC）
- license: 许可证名称

## 工作流程

1. 打开 GitHub Trending 页面（可带语言参数）  
2. 解析趋势仓库列表的基础信息  
3. 并发请求 GitHub API 获取更完整统计信息  
4. 合并结果并写入本地 JSON 文件

## 常见问题

### 1) 触发 403 限流

- 现象：日志出现 403 或请求失败
- 解决：
	- 配置 GITHUB_TOKEN
	- 降低请求频率（可在代码中调整并发）
	- 稍后重试

### 2) 浏览器抓取失败

- 现象：无法正确加载 Trending 页面或解析元素失败
- 解决：
	- 确认网络可访问 GitHub
	- 升级依赖版本
	- 检查本机浏览器环境与 DrissionPage 兼容性

### 3) 输出文件为空

- 检查目标页面是否正常打开
- 检查页面结构是否发生变化导致选择器失效
- 检查运行日志中的异常信息

## 开发建议

- 增加命令行参数：周期（日/周/月）、排序规则、输出路径
- 增加重试机制与错误分类日志
- 增加单元测试与数据校验
- 增加数据库写入（MySQL / PostgreSQL）
- 增加定时任务（Windows 计划任务 / GitHub Actions）

## 免责声明

本项目仅用于学习与技术研究。  
请遵守 GitHub 服务条款及相关法律法规，合理控制抓取频率，避免对目标服务造成不必要负担。
