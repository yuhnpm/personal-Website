# 产品手记

中文个人网站，包含公开首页、文章、项目和独立后台。前端使用 Next.js，内容 API 由独立 Node.js 进程提供，数据存放在 SQLite。

## 本机启动

使用 Node.js 22.18 或更高版本。

~~~powershell
npm install
npm run admin:setup
~~~

首次运行会创建账号 `admin`，随机密码写入 `data/initial-admin.txt`。请在后台登录后修改密码，并删除该凭据文件。初始化会同时导入原有示例文章和项目。需要空站时运行 `npm run admin:setup -- --no-seed`。

分别打开两个终端运行

~~~powershell
npm run api
~~~

~~~powershell
npm run dev -- -H 127.0.0.1
~~~

前台位于 http://127.0.0.1:3000 ，后台位于 http://127.0.0.1:3000/admin 。内容 API 默认监听 127.0.0.1:4000。旧的 /manage 地址会跳转到后台。

## 后台使用

- 登录后上传 MD、DOCX、PDF、XLSX、XLS、TXT，服务端解析文件，支持分类、标签、摘要和草稿状态。
- 内容可编辑、替换、发布、转为草稿或删除。只有已发布内容能通过公开接口访问。
- 账号安全页可以修改密码。修改后所有现有会话失效，需要重新登录。
- 在后台“联系方式”页维护邮箱、微信、电话和个人链接。保存后显示在公开页面底部，留空项会隐藏。
- 旧版内容曾保存在浏览器 IndexedDB 中。登录后，在原来的浏览器和原站点地址打开后台，使用“导入旧版浏览器内容”将文件复制到数据库。重复导入会跳过已存在的标识，原浏览器数据不会被删除。

单文件上限 20 MB。PDF 最多 300 页，扫描版 PDF 可阅读，暂不提供 OCR。Excel 最多 30 个工作表，每表展示前 5000 行、100 列。Word 主要保留正文、标题、表格和可支持的图片。

## 前后端边界

| 部分 | 位置 | 职责 |
| --- | --- | --- |
| 公开前端 | `app/` | 首页、文章、项目、搜索与阅读 |
| 后台前端 | `app/admin/` | 登录、内容管理、账号安全 |
| 内容 API | `server/index.mjs` | 身份验证、上传、发布、查询和下载 |
| 文件解析 | `server/parse-worker.mjs` | 在独立工作线程解析和清理文档内容 |
| 数据访问 | `server/database.mjs` | 参数化查询及事务 |
| 数据库结构 | `server/schema.sql` | 表、索引及外键 |

浏览器通过 Next.js 的 `/api/*` 代理访问内容服务。Next.js 服务端也通过 `CONTENT_API_URL` 读取公开数据。API 每次写入都会校验登录状态与请求来源。

## 数据库设计

| 表 | 主要字段与用途 |
| --- | --- |
| `admins` | 账号、带盐的密码哈希、创建与更新时间 |
| `sessions` | 会话令牌哈希、管理员外键、过期时间 |
| `documents` | 内容标识、文章或项目类型、发布状态、标题、分类、摘要、解析结果、搜索正文 |
| `document_files` | 内容外键及原始文件二进制 |
| `tags` | 标签名称 |
| `document_tags` | 内容与标签的多对多关系、标签顺序 |
| `settings` | 初始化标记 |
| `site_contact` | 网站底部公开联系方式 |

默认文件为 `data/portfolio.sqlite`。数据库启用外键和 WAL，内容、文件及标签写入使用事务。运行下面的命令可生成一致性备份，备份包含账号哈希和文档，请妥善保管。

~~~powershell
npm run db:backup
~~~

如果忘记密码，可在有服务器访问权限的终端运行 `npm run admin:reset`，随机新密码会写入 `data/admin-reset-时间戳.txt`。登录修改密码后删除该文件。设置 `ADMIN_USERNAME` 可创建其他管理员或指定重置对象。需要自定密码时可通过 `ADMIN_PASSWORD` 环境变量提供。

## 配置与部署

复制 `.env.example` 为 `.env.local`，按环境调整

| 变量 | 用途 |
| --- | --- |
| `CONTENT_API_URL` | Next.js 访问内容 API 的地址 |
| `API_HOST`、`API_PORT` | 内容服务监听地址和端口 |
| `DATABASE_PATH` | SQLite 文件位置，生产环境应使用持久化磁盘 |
| `FRONTEND_ORIGINS` | 允许写请求的前端完整来源，多个来源用逗号分隔 |
| `COOKIE_SECURE` | HTTPS 部署时设置为 `true` |

生产部署先配置环境变量并初始化账号，再运行 `npm run build`、`npm run api` 和 `npm run start`。构建与运行 Next.js 时应使用一致的 `CONTENT_API_URL`，代理目标在构建时写入路由配置。对外仅开放 HTTPS 前端，将内容 API 放在受保护的内网。不要提交 `.env.local`、`data/` 或凭据文件。SQLite 适用于单个内容服务实例，扩容为多实例前需调整数据库方案。

登录使用带盐的 scrypt 密码哈希、HttpOnly 和 SameSite 会话 Cookie及会话过期。密码须非空，登录失败次数不限制。建议使用较长的独立密码。生产环境必须启用 HTTPS 和 Secure Cookie。后台账号权限为管理员，拥有内容读写与删除权限。

## 验证

~~~powershell
npm run lint
npm run build
npm run test:api
~~~

接口测试使用临时数据库，覆盖六种文件格式、身份验证、请求来源、草稿、替换、删除和密码修改。

本机前后端运行时，可执行 `npm run test:ui` 验证浏览器登录、草稿发布、公开项目、删除和退出。测试需要 Chrome，可通过 `CHROME_PATH` 指定路径。它会创建并清理一个带随机名称的测试内容。默认使用初始化凭据文件，密码已修改时通过 `TEST_ADMIN_USERNAME` 和 `TEST_ADMIN_PASSWORD` 提供账号。
