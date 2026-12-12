# Toolion 工具集（开源版）

> 88 个纯浏览器端在线工具，全部本地处理、零后端、零构建步骤。克隆仓库、打开目录即可使用。

在线版（含更多服务端工具）：<https://www.toolion.cn>

## 特点

- 本地处理：文件、文本、图片都在浏览器内完成，不上传、无服务器
- 免构建：纯静态 HTML / JS / CSS，放到任意静态托管或内网即可运行
- 中英双语界面
- MIT 协议，可自由二次开发

## 本地运行

```bash
git clone https://github.com/zanezhen/toolion-tools.git
cd toolion-tools
npm start                 # http://localhost:5173
# 或
python3 -m http.server 5173
```

打开 <http://localhost:5173/> 查看工具索引。请用 HTTP 方式访问（部分工具依赖 fetch 读取本地资源，file:// 下会被浏览器拦截）。

## 目录结构

```
assets/        公共运行时（主题、i18n 词典、音效、图标）
tools/<工具>/  每个工具一个自包含目录
index.html     工具索引导航页
```

## 收录范围

本开源版只包含**纯前端、无后端依赖**的工具；短链、RSS 聚合、协作笔记、批量图片处理（服务端队列）、订阅支付等依赖服务器的功能不在本仓库内，其在线版见官网。

## 许可

MIT © 2026 Toolion，详见 [LICENSE](LICENSE)。
