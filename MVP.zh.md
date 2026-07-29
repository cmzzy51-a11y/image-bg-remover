# Image Background Remover — MVP 产品需求文档

> 版本: v2.1 / 日期: 2026-07-25

---

## 一、产品定位

**一句话描述**：一款在线图片背景移除 + 背景替换工具，注册用户免费使用 3 次，后续按次付费。

**目标用户**：
- 电商卖家——制作白底产品图、透明底素材
- 个人创作者——社交媒体、内容制作
- 设计师——快速获取去底素材

**商业逻辑**：
- Remove.bg API 按调用次数收费，所以产品层面不能无限免费
- 免费 3 次让用户体验价值，后续付费覆盖 API 成本并产生利润
- 按次扣费（单张扣 1 次），用多少买多少，不搞月租绑定

**核心价值主张**：
- 不用下载软件，打开网页就能用
- 图片处理不留存，用完即弃
- 注册免费体验 3 次，满意再付费

---

## 二、MVP 范围界定

### 2.1 核心功能（MVP 必须包含）

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 用户注册 / 登录 | 邮箱 + 密码注册，登录后使用 | P0 |
| 图片上传 | 点击上传或拖拽，支持 JPG / PNG / WebP，最大 50MB | P0 |
| AI 背景移除 | 通过 Cloudflare Function 调用 Remove.bg API 处理 | P0 |
| 背景色替换 | 预设色板 + 自定义取色器，预览实时更新 | P0 |
| 结果预览与下载 | 原图 / 结果对比查看，下载合成后的 PNG | P0 |
| 免费额度管理 | 新用户注册即送 3 次额度，每次使用扣减，前台实时展示剩余次数 | P0 |
| 额度不足拦截 | 额度用完后提示用户购买，不能继续使用去背景功能 | P0 |
| 错误处理 | 文件格式不符 / 超出大小 / API 异常 / 网络错误 / 额度不足 的用户提示 | P0 |

### 2.2 增强功能（MVP 建议包含）

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 购买额度 | 接入 PayPal Checkout，用户购买额外次数（如 $5/10 次、$10/25 次） | P1 |
| 定价页面 | 展示免费额度说明和付费套餐 | P1 |
| 密码重置 | 忘记密码可重置（MVP 可先手工处理） | P1 |

### 2.3 不在 MVP 范围内

- 第三方登录（Google / GitHub 等）
- 历史记录管理
- 批量处理
- 图片编辑（裁剪 / 旋转 / 调色）
- API 开放接口
- 团队 / 企业账号
- 月订阅自动续费制

---

## 三、技术方案

### 3.1 核心理念

```
用户浏览器 ──→ Cloudflare Pages（静态页面）
                  ↓
        Cloudflare Functions（API 层）
    ├── 注册 / 登录（JWT）
    ├── 查询剩余额度
    ├── 扣减额度 → 调用 Remove.bg → 返回结果
    └── PayPal 支付 → 增加额度
                  ↓
          Cloudflare D1（数据库）
    ├── 用户表
    ├── 额度表
    └── 使用记录表
```

**三层分工：**

| 层 | 职责 | 运行位置 |
|----|------|----------|
| 展示层 | 上传图片、展示结果、背景色预览和合成下载 | 用户浏览器 |
| API 层 | 用户认证、额度检查与扣减、调用 Remove.bg、PayPal 支付 | Cloudflare Functions |
| 数据层 | 存储用户账号、剩余额度、使用记录 | Cloudflare D1（SQLite） |

### 3.2 技术选型

| 层 | 选型 | 理由 |
|----|------|------|
| 前端框架 | Next.js (Static Export) | 静态站点部署到 Cloudflare Pages |
| 样式 | Tailwind CSS | 开发效率高 |
| API 层 | Cloudflare Pages Functions | 与静态站点同域名部署，无跨域问题 |
| 数据库 | Cloudflare D1 | Serverless SQLite，按使用付费，免费额度够 MVP |
| 用户认证 | JWT (jsonwebtoken) | 无状态 Token，适合 Function 环境 |
| 密码加密 | bcryptjs | 纯 JS 实现，可在 Workers 中运行 |
| AI 引擎 | Remove.bg API | 业界领先，处理速度 1-3 秒 |
| 图像合成 | Canvas API（客户端） | 零额外成本，色板切换即时响应 |
| 支付 | PayPal Checkout（REST API） | 全球覆盖率广，用户信任度高，纯 API 对接 |
| 部署 | Cloudflare Pages + Functions | 全球 CDN，免费额度够用 |

### 3.3 数据库设计（D1）

**users 表** — 用户账号

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
```

**credits 表** — 额度余额

```sql
CREATE TABLE credits (
  user_id TEXT PRIMARY KEY,
  balance INTEGER NOT NULL DEFAULT 0,
  total_purchased INTEGER NOT NULL DEFAULT 0,
  total_used INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**usage_log 表** — 每次使用的记录

```sql
CREATE TABLE usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,          -- 'free' 或 'purchased'
  image_size INTEGER,
  duration_ms INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**orders 表** — 支付订单记录

```sql
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  paypal_order_id TEXT UNIQUE NOT NULL,
  package_name TEXT NOT NULL,
  amount REAL NOT NULL,
  credits INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',  -- 'pending' / 'completed'
  created_at INTEGER NOT NULL,
  completed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 3.4 API 接口列表

| 方法 | 路径 | 说明 | 是否需要登录 |
|------|------|------|-------------|
| POST | /api/auth/register | 注册（邮箱 + 密码，注册即送 3 次额度） | 否 |
| POST | /api/auth/login | 登录，返回 JWT | 否 |
| GET | /api/user/credits | 查询当前剩余额度 | 是 |
| POST | /api/remove | 扣减 1 次额度 → 调用 Remove.bg → 返回透明 PNG | 是 |
| POST | /api/payment/create-order | 创建 PayPal 订单，返回 orderID | 是 |
| POST | /api/payment/capture-order | PayPal 用户确认支付后，后端捕获并增加额度 | 是 |

### 3.5 核心数据流

**去背景流程（带额度检查）：**

```
1. 用户上传图片 → 预览原图
2. 前端发 POST /api/remove（附带 JWT Token，图片作为 FormData）
3. Cloudflare Function：
   a. 验证 JWT → 解析 user_id
   b. 查询 credits 表 → 检查 balance > 0
   c. 若额度不足 → 返回 402 Payment Required
   d. 扣减 balance（UPDATE credits SET balance = balance - 1）
   e. 写入 usage_log
   f. 调用 Remove.bg API → 获取透明 PNG
   g. 返回透明 PNG 给前端
4. 前端收到结果 → 展示棋盘格预览
5. 用户选择背景色 → CSS 实时渲染预览
6. 点击下载 → Canvas 合成 → 下载 PNG
```

**购买额度流程（PayPal）：**

```
1. 用户在定价页选择套餐 → 点击 "Buy Now"
2. 前端调 POST /api/payment/create-order（附带 JWT，传套餐标识）
3. Cloudflare Function：
   a. 验证 JWT → 解析 user_id
   b. 调用 PayPal REST API 创建订单 → 获取 PayPal Order ID
   c. 写入 orders 表（status = pending）
   d. 返回 PayPal Order ID 给前端
4. 前端用 PayPal JS SDK 弹出 PayPal 支付弹窗
5. 用户在 PayPal 弹窗中完成支付
6. PayPal 弹窗关闭 → 前端调 POST /api/payment/capture-order
7. Cloudflare Function：
   a. 调用 PayPal REST API 捕获该订单（确认收款）
   b. 更新 orders 表（status = completed）
   c. 增加 credits.balance
   d. 返回成功
8. 前端刷新额度显示
```

### 3.6 额度与定价策略

| 套餐 | 次数 | 价格 | 单价 |
|------|------|------|------|
| 免费体验 | 3 次 | $0 | - |
| 尝鲜包 | 10 次 | $5 | $0.50/次 |
| 经济包 | 25 次 | $10 | $0.40/次 |
| 畅用包 | 60 次 | $20 | $0.33/次 |

注：价格仅为示例，可根据 Remove.bg API 实际成本和目标利润率调整。

---

## 四、用户流程

### 4.1 用户生命周期

```
未登录用户 → 浏览首页（看到功能介绍）
    → 点击 "开始使用" → 注册 / 登录页面
    → 注册成功 → 自动登录 → 获得 3 次免费额度
    → 使用工具 → 每次扣 1 次
    → 额度耗尽 → 提示购买 → 选择套餐 → PayPal 支付
    → 额度到账 → 继续使用
```

### 4.2 主流程（登录后）

```
首页 → 工具栏 → 拖拽/点击上传图片 → 预览原图
    → 点击 "Remove Background"
    → 检查额度（balance > 0，前端实时显示）
    → 显示处理进度 → 处理完成
    → 对比查看原图与结果
    → (可选) 选择背景色，预览实时更新
    → 下载结果 PNG（透明或带背景色）
    → 剩余额度减 1
    → 点击 "Process Another Image" 重新开始
```

### 4.3 页面结构

```
┌─────────────────────────────────────┐
│   Header（Logo | 剩余额度 | 用户菜单） │
├─────────────────────────────────────┤
│                                     │
│           Tool Main Area             │
│   上传 → 预览 → 处理 → 结果 + 色板    │
│                                     │
│   [额度不足时显示购买入口]             │
├─────────────────────────────────────┤
│          How It Works / FAQ          │
├─────────────────────────────────────┤
│              Footer                  │
└─────────────────────────────────────┘
```

### 4.4 额外页面

| 页面 | 说明 |
|------|------|
| /pricing | 定价页，展示免费 + 付费套餐，点击购买用 PayPal 弹窗支付 |
| /login | 登录页 |
| /register | 注册页 |

---

## 五、UI 设计要点

### 5.1 导航栏（Header）

- 左侧：Logo + 产品名
- 右侧：未登录显示 "Login" / "Sign Up" 按钮；登录后显示剩余额度徽章 + 用户下拉菜单

### 5.2 工具区域（登录后主页面）

- 与之前版本一致，上传 → 预览 → 处理 → 对比 → 色板 → 下载
- 在 "Remove Background" 按钮旁或上方显示剩余额度

### 5.3 额度不足提示

- 当用户余额为 0 时，上传区显示提示："You have used all your free credits. Please purchase more to continue."
- 提供 "View Pricing" 按钮跳转到定价页

### 5.4 注册 / 登录

- 简洁表单：邮箱 + 密码 + 确认密码（注册）
- 注册成功后自动登录并跳转到工具页
- 登录成功跳转到工具页

### 5.5 定价页

- 三个套餐卡片（10 次 / 25 次 / 60 次）
- 免费 3 次作为独立的行或注释说明
- 每个卡片有 "Buy with PayPal" 按钮
- 点击后加载 PayPal 按钮，用户直接在页面上弹窗支付

---

## 六、非功能需求

| 维度 | 指标 |
|------|------|
| 首屏加载 | LCP < 2s（纯静态页面） |
| API 处理耗时 | 通常 1-3s（Remove.bg API） |
| 登录状态保持 | JWT 有效期设为 7 天 |
| 密码安全 | bcryptjs 加密存储 |
| API 超时 | 30s |
| 浏览器兼容 | Chrome / Firefox / Safari / Edge 最新版 |
| SEO | 首页结构化数据 + 定价页基础 SEO |
| 部署 | Cloudflare Pages + Functions + D1 |

---

## 七、里程碑与验收标准

### v0.1 MVP

- [ ] 用户可以注册（邮箱 + 密码）和登录
- [ ] 新注册用户自动获得 3 次免费额度
- [ ] 未登录用户不能使用去背景功能
- [ ] 用户可以拖拽 / 点击上传图片
- [ ] 每次去背景调用前检查额度，余额不足时提示购买
- [ ] 处理完成后扣减 1 次额度
- [ ] 前端实时显示剩余额度
- [ ] 处理后展示原图 / 结果对比（透明区域棋盘格）
- [ ] 色板提供 10 种预设颜色 + 自定义取色器
- [ ] 选择背景色后预览实时更新
- [ ] 下载时根据当前背景色合成后输出 PNG
- [ ] 不合法的文件有明确错误提示
- [ ] API / 网络异常时有用户可理解的错误提示
- [ ] 定价页面展示各套餐（免费说明 + 3 个付费选项）
- [ ] 购买流程走通：点击购买 → PayPal 弹窗支付 → 额度到账
- [ ] 页面响应式适配移动端
- [ ] 首页 SEO 基础（title / description / structured data）

### 后续方向（MVP 之后）

- 更高分辨率输出（Remove.bg full size）
- 历史使用记录查看
- 图片缩放 / 裁剪
- 更多图片格式支持
- 多语言

