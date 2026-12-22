# 产品手记

中文个人网站，包含公开首页、文章、项目和独立后台。前端使用 Next.js，内容 API 由独立 Node.js 进程提供，数据存放在 SQLite。

## 本机启动

使用 Node.js 22.18 或更高版本。

~~~powershell
npm install
npm run admin:setup
~~~

分别打开两个终端运行

~~~powershell
npm run api
~~~

~~~powershell
npm run dev -- -H 127.0.0.1
~~~

