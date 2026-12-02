# Aurora Tab — 极简本地新标签页与书签管理器

100% 本地运行、无云端账号、无广告与追踪的 Chrome / Edge 新标签页扩展（Manifest V3）。

## 安全与隐私设计

- **最小权限原则**：`manifest.json` 仅声明 `storage`、`favicon`、`bookmarks` 三个基础权限。
- **零注入、零跨域**：无 `content_scripts`，无 `host_permissions`，无第三方统计脚本或外部图标 API。
- **完全离线可用**：图标缓存通过 Chrome 内置 `/_favicon/` 与纯色首字母兜底；高清自定义壁纸存储在本地 `IndexedDB`；快捷方式、分组与设置存储在 `chrome.storage.local`。
- **零白屏启动**：通过外部 `preload.js` + `preload.css`（符合 MV3 CSP）在首帧渲染前同步恢复主题与背景底色/缩略图。

## 本地开发预览

```bash
npm install
npm run dev
```

普通网页预览模式下会自动回退使用 `localStorage` 与示例书签数据。

## 构建与浏览器加载

```bash
npm run build
```

构建完成后会生成 `dist/` 目录：
1. 打开 Chrome `chrome://extensions` 或 Edge `edge://extensions`
2. 开启右上角 **开发者模式**
3. 点击 **加载已解压的扩展程序**，选择本项目下的 `dist` 文件夹
4. 新建标签页即可使用 Aurora Tab
