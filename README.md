# Graduate OS

Graduate OS 是一个面向研究生阶段的科研过程资产管理系统，用来统一管理计划、文献、笔记、课题、实验记录、文件资产、成果与求职材料。

项目的核心思路是：把数据库、笔记、文献、材料等个人数据集中保存在本地项目根目录中，代码和程序单独管理，后续可以通过完整备份或迁移根目录来转移个人数据。

## 功能概览

- 总览空间：展示今日待办、倒计时、课题进度、知识更新、科研记录、成果求职和备份状态。
- 计划管理：支持计划、待办任务、倒计时管理，待办截止时间可精确到分钟。
- 学术知识空间：支持文献、笔记、问题池、灵感池管理，文献可从 EndNote/BibTeX 信息导入。
- 科研项目空间：按课题组织课题概览、论文进度、实验记录、周报和问题记录。
- 资产文件空间：支持未分类资产箱、文件导入、拖拽导入、归档和索引管理。
- 成果求职空间：支持成果库、简历素材和求职看板管理。
- 设置与同步：支持项目根目录设置、完整备份与恢复、主题切换等。
- 顶部快捷功能：支持全局搜索、快速记录、统一新建入口和数据库重新载入。

<img width="2075" height="1265" alt="总览空间" src="https://github.com/user-attachments/assets/4975fc0b-9400-41cf-abd2-a1c7c730a37a" />


## 技术栈

- Electron
- React
- TypeScript
- Vite
- Zustand
- Tailwind CSS
- better-sqlite3

## 本地运行

安装依赖：

```powershell
npm install
```

启动开发环境：

```powershell
npm run dev
```

类型检查：

```powershell
npx tsc -p tsconfig.json
```

构建：

```powershell
npm run build
```

## 数据目录说明

程序运行后会在设置中心读取或设置项目根目录，例如：

```text
D:\GraduateOS-data
```

建议把以下个人数据统一保存在项目根目录中：

- SQLite 数据库
- Markdown 笔记
- 文献原文和翻译文件
- 简历素材、成果附件、实验附件
- 未分类资产箱和归档文件
- 完整备份包

代码仓库只管理程序源码和规划文档，不建议把个人数据库、文献全文、日志和构建产物提交到 GitHub。

## Git 忽略策略

仓库已忽略常见本地文件：

- `node_modules/`
- `dist/`
- `dist-electron/`
- `log/`
- `*.log`
- `*.db`
- `*.sqlite`
- `*.sqlite3`
- `*.tsbuildinfo`

因此每次构建生成的 `dist-electron/main.js` 不会被上传，它只是 Electron 主进程的编译产物。

## 目录结构

```text
electron/          Electron 主进程与 preload
src/               前端源码
src/features/      各业务空间页面
src/stores/        Zustand 状态管理
src/lib/           数据库、迁移、文件和启动逻辑
src/themes/        主题配置
docs/              开发计划与过程文档
规划文档/          PRD、设计文档和静态预览
scripts/           构建辅助脚本
```

## 当前状态

项目已经具备主要桌面端功能，当前重点是继续完善各空间的细节交互、数据可靠性、备份恢复体验和后续智能整理能力。

## 许可

本项目目前为个人学习与研究生阶段科研管理用途，暂未设置开源许可证。
