<p align="center">
  <img src="assets/icon.png" width="80" height="80" alt="Hajimi Tab Logo">
</p>

<h1 align="center">Hajimi Tab 便携轻量书签管理器</h1>

<p align="center">
  轻量、便携、100% 本地运行的 Chrome / Edge 新标签页与书签管理器（Manifest V3）<br>
  <em>An ultra-lightweight, portable, 100% local Chrome / Edge New Tab & Bookmark Manager (Manifest V3)</em>
</p>

<p align="center">
  <a href="#中文介绍">中文说明</a> · <a href="#english">English</a>
</p>

---

<a id="中文介绍"></a>

## 中文说明

> [!NOTE]
> **声明**：本项目为个人**自用**，**报 Bug 和要求添加功能均随缘更新**，不保证维护频率与响应时间，感谢理解。

### 产品简介：主打极致轻量与绿色便携

**Hajimi Tab 便携轻量书签管理器** 是一款参考 Infinity New Tab Pro 交互习惯打造的本地新标签页扩展——**彻底砍掉云端账号、广告弹窗、数据追踪与一切冗余权限**，只保留干净高效的启动页与书签管理体验。

- **极致轻量，秒开无闪烁**
  - 成品扩展包仅约 **156 KB**，零后台常驻进程（无 Background Service Worker），打开新标签页几乎不占额外内存。
  - 采用符合 MV3 CSP 的首帧底色与缩略图预加载机制，新建标签页瞬间**零白屏闪烁**。
- **绿色便携，换机即走**
  - 无需注册或登录任何账号，**100% 数据存放在本地**（配置与图标在 `chrome.storage.local`，高清壁纸在 `IndexedDB`），完全断网也能正常使用。
  - 设置面板内置**一键导出 / 导入 JSON 配置**，重装浏览器或更换电脑时，下载扩展并导入配置文件即可几秒还原全部桌面布局。
- **克制安全，权限透明**
  - `manifest.json` 严格只申请 `storage`、`favicon`、`bookmarks` 三个基础权限。
  - **无** `content_scripts`，**无** `host_permissions`，**无**任何第三方统计或外部图标 API 请求，网站图标优先调用浏览器内置 `/_favicon/` 本地缓存，缺失时自动降级为柔和纯色首字母图标。
- **顺手的日常功能**
  - **毛玻璃视觉**：深色 / 浅色 / 跟随系统三种主题，内置 8 套渐变壁纸，支持上传本地高清图片作为壁纸并实时调节模糊度与暗度遮罩。
  - **聚合搜索框**：内置 Google、Bing、GitHub、Bilibili、百度、DuckDuckGo、知乎等引擎快速切换与自定义增删，随时按 `/` 键秒速聚焦搜索。
  - **多分组拖拽桌面**：底部极简分组栏（支持 `1-9` 快捷键切换），图标支持拖拽排序、右键编辑/跨组移动/删除，以及图标尺寸、圆角、间距与列数自由调节。
  - **右侧书签抽屉**：实时同步浏览器完整书签树，支持毫秒级模糊搜索与一键固定到桌面；支持**自由拖拽调整网站与文件夹位置**，并提供与 Chrome 原生一致的书签右键菜单（新标签页/新窗口/拆分视图/无痕窗口打开、修改、剪切、复制、粘贴、删除、添加网页/文件夹等）。

### 效果预览

**深色极光主界面（Dark Mode）**

![深色极光主界面](assets/preview-dark.png)

**浅色瓷韵主界面（Light Mode）**

![浅色瓷韵主界面](assets/preview-light.png)

**右侧书签抽屉（树形拖拽 · 模糊搜索 · 一键固定）**

![右侧书签抽屉](assets/preview-bookmarks.png)

### 快速安装（推荐直接下载成品包）

1. 前往本仓库右侧 [**Releases**](../../releases) 页面，下载最新版本的 **`hajimi-tab-v1.0.0.zip`**（无需下载 `Source code`）。
2. 将压缩包解压到一个固定文件夹（之后不要删除该文件夹）。
3. 打开 Chrome `chrome://extensions` 或 Edge `edge://extensions`，开启右上角 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择刚才解压出来的文件夹即可使用。

> 提示：如果想隐藏 Chrome 底部自带的「由扩展程序自定义 / 自定义 Chrome」页脚栏，直接**右键点击底部那条页脚栏 → 选择「在新标签页上隐藏页脚」**即可，之后可通过右上角的「自定义 Chrome」按钮快速打开浏览器外观设置。

<details>
<summary>开发者本地编译说明</summary>

```bash
npm install
npm run dev    # 普通浏览器本地预览（自动回退 localStorage 与示例书签）
npm run build  # 编译生成 dist/ 目录
```

</details>

---

<a id="english"></a>

## English

> [!NOTE]
> **Disclaimer**: This project is built primarily for **personal use**. Bug reports and feature requests are updated **on a whim / best-effort basis** with no guaranteed response or release schedule.

### About: Built for Portability & Minimal Footprint

**Hajimi Tab** is a local-first Chrome / Edge New Tab extension & portable bookmark manager inspired by the clean workflow of Infinity New Tab Pro—stripped of cloud accounts, ads, telemetry, and unnecessary permissions.

- **Ultra-Lightweight & Instant Startup**
  - The packaged extension is only **~156 KB** with zero background service workers, keeping memory usage minimal.
  - Uses an MV3 CSP-compliant synchronous boot preload (`preload.js` + `preload.css`) so new tabs open instantly with **zero white-screen flash**.
- **Portable & 100% Offline-Ready**
  - No sign-up, no cloud sync, no network dependency—works completely offline. Shortcuts and layout settings live in `chrome.storage.local`, while HD custom wallpapers are stored in local `IndexedDB`.
  - One-click **Export / Import JSON** lets you carry your entire setup to a new PC or browser profile in seconds.
- **Strict Privacy & Minimal MV3 Permissions**
  - `manifest.json` requests **only** `storage`, `favicon`, and `bookmarks`.
  - **No** `content_scripts`, **no** `host_permissions`, **no** analytics, and **no** external favicon APIs—favicons are resolved locally via Chrome's built-in `/_favicon/` endpoint with crisp color-monogram fallbacks.
- **Thoughtful Everyday Features**
  - **Glassmorphism Themes**: Dark, Light, and System themes, 8 built-in CSS mesh wallpapers plus local image upload with live blur and dim overlay sliders.
  - **Unified Search Bar**: Quick engine switching (Google, Bing, GitHub, Bilibili, Baidu, DuckDuckGo, Zhihu, or custom `%s` templates) and instant `/` hotkey focus.
  - **Drag-and-Drop Icon Grid & Groups**: Reorderable shortcut grid, customizable icon size/radius/gap/columns, group dock (`1-9` hotkeys), and right-click management.
  - **Right-Side Bookmarks Drawer**: Live browser bookmark tree with instant fuzzy search, one-click pin to New Tab, drag-and-drop reordering across folders, and a Chrome-native right-click menu (Open in Tab / Window / Split View / Incognito, Edit, Cut, Copy, Paste, Delete, Add Page / Folder).

### Screenshots

| Dark Mode | Light Mode |
| :---: | :---: |
| ![Dark Mode](assets/preview-dark.png) | ![Light Mode](assets/preview-light.png) |

| Right-Side Bookmarks Drawer |
| :---: |
| ![Bookmarks Drawer](assets/preview-bookmarks.png) |

### Installation (Pre-built Release)

1. Go to [**Releases**](../../releases) and download **`hajimi-tab-v1.0.0.zip`** (no need to download `Source code`).
2. Extract the ZIP archive into a permanent folder on your computer.
3. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
4. Click **Load unpacked** and select the extracted folder.

> Tip: To hide Chrome's native bottom *"Customize Chrome"* extension footer bar, right-click that bottom footer bar and choose **"Hide footer on New Tab page"**. You can still jump to Chrome Appearance settings anytime via the **"自定义 Chrome"** button in the top-right bar.

<details>
<summary>Build from Source</summary>

```bash
npm install
npm run dev    # Local browser preview using localStorage & sample bookmarks
npm run build  # Outputs production extension into dist/
```

</details>
