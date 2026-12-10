# SightReading 2.0 — 认谱练习器（本地版）

一个纯本地运行的视奏 / 认谱练习应用：教师端负责出题编排，学生端负责闯关练习，**所有数据都保存在你自己的浏览器里，不需要任何服务器、账号或网络服务。**

## 特性

- **4 个练习模块**：单音（Notes）、记号（Symbols）、乐理 / 音程（Theory）、音型 / 和弦（Patterns）
- **MusicXML 解析**：上传 `.musicxml` 自动抽取四个维度的题目
- **智能难度**：按音域、临时记号、记号生僻度自动评级 L1–L10
- **自动关卡**：按类型与难度把题目分组成关卡
- **自定义关卡**：手动挑题编排
- **主线闯关**：教师编排关卡路线，学生顺序解锁（可一键关闭顺序限制）
- **自由练习**：音程矩阵、和弦、和声进行、听音、随机单音等专项模式
- **本地数据库**：题库、关卡、进度、做题记录、反馈全部存在浏览器本地数据库（IndexedDB）中
- **零基础音乐知识**：首页、闯关页、每个练习页都有「i」图标，点开用大白话解释视奏、五线谱、音名、音程、和弦、表情记号等概念，并给一条可执行的练习路线
- **无任何访问限制**：不需要注册、不需要登录、不存在试玩关卡数量上限，所有关卡与功能直接可用

## 技术栈

- React 19 + TypeScript + Vite 8
- VexFlow 5（五线谱渲染）
- Tone.js（音频）
- Zustand + persist（轻量状态持久化）
- IndexedDB（本地数据库，存题库快照与做题记录）
- React Router 7
- Lucide React（图标）

## 环境要求

- **Node.js 20.19+ 或 22.12+**（Vite 8 要求）
- 使用 nvm：`nvm use 22`
- 使用 mise：`mise use node@22`

## 快速开始

```bash
npm install     # 首次安装依赖
npm run dev     # 启动开发服务器，默认 http://localhost:5173
```

Windows 下也可以直接双击根目录的 `启动认谱练习器V2.bat`。

浏览器打开后：

- 学生端：<http://localhost:5173/client>
- 教师端：<http://localhost:5173/cms>

根目录还有两个快捷方式（需要开发服务器已在运行）：

- `一键打开练习器(学生端).html`
- `一键打开管理后台(教师端).html`

**不需要 `cp .env.example .env`，没有任何环境变量要配。** 项目已不再读取任何 `VITE_*` 变量。

## 使用说明

### 教师端 `/cms`

直接打开即可，没有登录、没有权限校验。

1. **文件解析器**：上传 MusicXML 批量抽题
2. **手动出题器**：逐题录入
3. **题库管理**：改难度、删除题目
4. **关卡编排**：把题目编成自由练习关卡
5. **主线编排**：编排闯关路线、调整顺序、设置通关标准（正确率阈值）、写学习指导（支持 Markdown 与贴图）
6. **学生统计**：本地做题数据统计
7. **反馈管理**：查看本机提交的反馈

侧边栏的 **「💾 保存到本地」** 是一个明确的手动存档点；平时所有编辑已经随 zustand persist 自动写入浏览器本地数据库。

#### 批量出题模板

`templates/symbols-batch.txt` 提供了记号类批量录入样例，格式为每行 `符号|答案`：

```
pp|极弱 (pianissimo)
rit.|渐慢 (ritardando)
D.C.|从头反复 (Da Capo)
```

复制内容粘贴到 CMS 的「批量添加」文本框即可。

### 学生端 `/client`

1. 打开后自动读取本地题库
2. 选择「主线闯关」或「自由练习」
3. 主线关卡默认按顺序解锁；通过后自动解锁下一关
4. 想跳过顺序限制，就在闯关地图顶部勾选 **「解锁全部关卡」**，立刻所有关卡都能直接挑战（开关会被记住）
5. 顶部头像进入「排行榜 / 做题记录」

**没有任何限制**：不存在「未注册只能玩前 3 关」的逻辑，也不会要求登录。

### 零基础音乐知识（「i」图标）

完全没学过乐理也能上手。凡是看到圆圈里的 **「i」** 图标，点开就是一篇大白话说明：

| 位置 | 说明内容 |
| --- | --- |
| 首页「零基础先看」 | 视奏是什么、五线谱怎么看、怎么答题、练习路线 |
| 闯关地图标题下 | 零基础练习路线 |
| 自由练习每张卡片右上角 | 对应模块的知识（五线谱 / 音程 / 和弦 / 记号和声进行 / 旋律回放） |
| 各练习页头部 | 当前模块的知识（单音、音程、和弦、和声进行、旋律回放） |
| 闯关答题页头部 | 按当前题目类型自动切换 |

词条内容集中在 `src/core/theory/musicGlossary.ts`，新增或改写说明只改这一个文件即可；界面组件是 `src/components/MusicInfo.tsx`（`<MusicInfo topic="interval" />`，加 `label` 属性可变成带文字的胶囊按钮）。

### 学习指导中的图片

教师端可通过按钮、粘贴或拖拽插入图片。本地版会把图片读成 data URL 直接内嵌到关卡数据里（单张上限 1.5 MB），不依赖任何图床或对象存储。

## 数据存储

**所有数据都在浏览器本地数据库 IndexedDB 里**：`sightreading-local-db`（对象仓库 `practice_records` 存做题记录、`kv` 存状态与快照）。localStorage 只用于兼容旧版本数据的自动迁移。

| 内容 | 位置 |
| --- | --- |
| 题库、自定义关卡、主线关卡、闯关进度、解锁开关 | 本地数据库 `kv` → 键 `sight-reading-v2-store` |
| 做题记录 | IndexedDB `practice_records` 仓库（最多保留 5000 条） |
| 显式存档快照 | 本地数据库 `kv` → 键 `sight-reading-stage-data` |
| 反馈 | 本地数据库 `kv` → 键 `feedback_local` |
| 学习指导图片 | 内嵌在关卡数据中（data URL） |

首次打开且本地无数据时，会从 `public/stages-local-test.json` 载入一份内置种子题库（10 道单音 + 15 道记号）。

从旧版本升级时，localStorage 里的题库与做题记录会在第一次打开时自动迁移进 IndexedDB，无需手动操作。

**注意**：数据只属于当前浏览器。清除站点数据、换浏览器或换设备都会丢失。想备份/迁移，请在教师端点「保存到本地」后，用浏览器开发者工具的 Application → IndexedDB 导出。

## 构建

```bash
npm run build     # 产物输出到 ./dist
npm run preview   # 本地预览构建产物（vite preview）
npm run lint      # ESLint
npm run test      # Vitest
```

`dist` 是纯静态资源，用任何静态服务器（`npx serve dist`、nginx、IIS 等）托管即可。项目自带 `public/_redirects`（SPA 回退到 `index.html`），使用支持该文件格式的托管平台时无需额外配置。

## 项目结构

```
src/
├── core/
│   ├── auth/            # 本地单用户身份（AuthProvider，无网络调用）
│   ├── db/              # 本地数据库 IndexedDB（做题记录 + 键值快照）
│   ├── engine/          # MusicXML 解析与四维抽题
│   ├── chords/          # 和弦题库与判定
│   ├── progression/     # 和声进行
│   ├── playback/        # 听音播放与节奏
│   ├── theory/          # 乐理 / 音程，以及零基础知识词条（musicGlossary.ts）
│   ├── store/           # Zustand 状态管理（含本地做题记录）
│   └── storage/         # LocalStorageProvider（IndexedDB 后端）+ useRemoteSync
├── components/          # 通用组件（键盘、指导编辑器、反馈抽屉、知识说明 MusicInfo 等）
├── hooks/               # MIDI、排行榜、切片统计、本地数据库 hydration 等
├── pages/
│   ├── client/          # 学生端
│   └── cms/             # 教师端
└── main.tsx

public/
├── stages-local-test.json   # 内置种子题库
└── audio/piano/*.mp3        # 钢琴音色

templates/
└── symbols-batch.txt        # 记号批量录入模板
```

## 与云端版本的关系

本仓库是原云端版本的本地化分支，已移除：

- Cloudflare Pages Functions（`functions/`）与 `wrangler.toml`
- Supabase 认证、`profiles` / `allowlist` / `quizzes` / `stages` 等表与同步逻辑
- 注册白名单校验、「匿名用户仅可体验前 3 关」限制
- 登录 / 注册 / 找回密码页面与管理员权限门禁

如果你想改回多端共享，`src/core/storage/types.ts` 里的 `StorageProvider` 接口保持不变，实现一个新的 provider 并在 `src/core/storage/index.ts` 里替换即可。
