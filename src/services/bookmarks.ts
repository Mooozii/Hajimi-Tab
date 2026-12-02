import type {
  BookmarkClipboardState,
  BookmarkModalRequest,
  BookmarkNode,
} from '../types';
import { hasChromeBookmarks } from '../utils/env';
import { generateId, normalizeUrl } from '../utils/url';

const MOCK_BOOKMARKS_STORAGE_KEY = 'aurora_newtab_mock_bookmarks_v1';
const mockSubscribers = new Set<() => void>();

export const MOCK_BOOKMARK_TREE: BookmarkNode[] = [
  {
    id: '0',
    title: '',
    children: [
      {
        id: '1',
        title: '书签栏',
        parentId: '0',
        index: 0,
        children: [
          {
            id: '101',
            title: '前端开发',
            parentId: '1',
            index: 0,
            children: [
              { id: '1011', title: 'React 官方文档', url: 'https://react.dev', parentId: '101', index: 0 },
              { id: '1012', title: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/', parentId: '101', index: 1 },
              { id: '1013', title: 'Tailwind CSS 文档', url: 'https://tailwindcss.com/docs', parentId: '101', index: 2 },
              { id: '1014', title: 'Vite 构建工具', url: 'https://vite.dev/guide/', parentId: '101', index: 3 },
              { id: '1015', title: 'MDN Web Docs', url: 'https://developer.mozilla.org/zh-CN/', parentId: '101', index: 4 },
              { id: '1016', title: 'Can I Use 浏览器兼容性', url: 'https://caniuse.com', parentId: '101', index: 5 },
              { id: '1017', title: 'Lucide Icons 图标库', url: 'https://lucide.dev/icons/', parentId: '101', index: 6 },
            ],
          },
          {
            id: '102',
            title: 'AI 与效率工具',
            parentId: '1',
            index: 1,
            children: [
              { id: '1021', title: 'ChatGPT', url: 'https://chatgpt.com', parentId: '102', index: 0 },
              { id: '1022', title: 'Claude', url: 'https://claude.ai', parentId: '102', index: 1 },
              { id: '1023', title: 'DeepSeek', url: 'https://chat.deepseek.com', parentId: '102', index: 2 },
              { id: '1024', title: 'Perplexity 搜索', url: 'https://www.perplexity.ai', parentId: '102', index: 3 },
              { id: '1025', title: 'Hugging Face', url: 'https://huggingface.co', parentId: '102', index: 4 },
              { id: '1026', title: 'Notion 笔记', url: 'https://www.notion.so', parentId: '102', index: 5 },
            ],
          },
          {
            id: '103',
            title: '设计与灵感',
            parentId: '1',
            index: 2,
            children: [
              { id: '1031', title: 'Figma', url: 'https://www.figma.com', parentId: '103', index: 0 },
              { id: '1032', title: 'Excalidraw 手绘白板', url: 'https://excalidraw.com', parentId: '103', index: 1 },
              { id: '1033', title: 'Dribbble 灵感社区', url: 'https://dribbble.com', parentId: '103', index: 2 },
              { id: '1034', title: 'Awwwards 网页设计', url: 'https://www.awwwards.com', parentId: '103', index: 3 },
              { id: '1035', title: 'Unsplash 高清摄影', url: 'https://unsplash.com', parentId: '103', index: 4 },
            ],
          },
          {
            id: '104',
            title: '视频与阅读社区',
            parentId: '1',
            index: 3,
            children: [
              { id: '1041', title: 'GitHub Trending', url: 'https://github.com/trending', parentId: '104', index: 0 },
              { id: '1042', title: 'Hacker News', url: 'https://news.ycombinator.com', parentId: '104', index: 1 },
              { id: '1043', title: 'V2EX 技术社区', url: 'https://www.v2ex.com', parentId: '104', index: 2 },
              { id: '1044', title: '少数派 sspai', url: 'https://sspai.com', parentId: '104', index: 3 },
              { id: '1045', title: '哔哩哔哩 (゜-゜)つロ 干杯~', url: 'https://www.bilibili.com', parentId: '104', index: 4 },
            ],
          },
        ],
      },
      {
        id: '2',
        title: '其他书签',
        parentId: '0',
        index: 1,
        children: [
          { id: '201', title: 'Cloudflare Dashboard', url: 'https://dash.cloudflare.com', parentId: '2', index: 0 },
          { id: '202', title: 'Vercel 部署平台', url: 'https://vercel.com', parentId: '2', index: 1 },
          { id: '203', title: 'Regex101 正则测试', url: 'https://regex101.com', parentId: '2', index: 2 },
          { id: '204', title: 'Squoosh 图片压缩', url: 'https://squoosh.app', parentId: '2', index: 3 },
        ],
      },
    ],
  },
];

function cloneTree(nodes: BookmarkNode[]): BookmarkNode[] {
  return nodes.map((node) => ({
    ...node,
    children: node.children ? cloneTree(node.children) : undefined,
  }));
}

function normalizeMockTree(nodes: BookmarkNode[], parentId?: string): BookmarkNode[] {
  return nodes.map((node, index) => {
    const normalized: BookmarkNode = {
      ...node,
      parentId: parentId ?? node.parentId,
      index,
    };
    if (node.children) {
      normalized.children = normalizeMockTree(node.children, node.id);
    }
    return normalized;
  });
}

function readMockTree(): BookmarkNode[] {
  try {
    const raw = window.localStorage.getItem(MOCK_BOOKMARKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return normalizeMockTree(parsed as BookmarkNode[]);
      }
    }
  } catch {
    // Ignore storage read failure and fall back to default mock tree
  }
  return normalizeMockTree(cloneTree(MOCK_BOOKMARK_TREE));
}

function writeMockTree(tree: BookmarkNode[]): void {
  const normalized = normalizeMockTree(tree);
  try {
    window.localStorage.setItem(MOCK_BOOKMARKS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore quota failure in dev mode
  }
  for (const listener of mockSubscribers) {
    listener();
  }
}

export function isSystemBookmarkRoot(node: BookmarkNode): boolean {
  return node.id === '0' || node.parentId === '0';
}

export function findBookmarkLocation(
  tree: BookmarkNode[],
  id: string,
  parent: BookmarkNode | null = null
): { node: BookmarkNode; parent: BookmarkNode | null; index: number } | null {
  for (let i = 0; i < tree.length; i++) {
    const node = tree[i];
    if (node.id === id) {
      return { node, parent, index: i };
    }
    if (node.children && node.children.length > 0) {
      const found = findBookmarkLocation(node.children, id, node);
      if (found) return found;
    }
  }
  return null;
}

export function isBookmarkDescendant(
  tree: BookmarkNode[],
  ancestorId: string,
  candidateId: string
): boolean {
  if (ancestorId === candidateId) return true;
  const loc = findBookmarkLocation(tree, ancestorId);
  if (!loc?.node.children) return false;

  const stack = [...loc.node.children];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current.id === candidateId) return true;
    if (current.children) {
      stack.push(...current.children);
    }
  }
  return false;
}

export function collectBookmarkUrls(node: BookmarkNode): string[] {
  if (node.url) {
    const normalized = normalizeUrl(node.url);
    return normalized ? [normalized] : [];
  }
  const urls: string[] = [];
  for (const child of node.children ?? []) {
    urls.push(...collectBookmarkUrls(child));
  }
  return urls;
}

export async function fetchBookmarkTree(): Promise<{ nodes: BookmarkNode[]; isMock: boolean }> {
  if (hasChromeBookmarks()) {
    try {
      const tree = await chrome.bookmarks.getTree();
      return { nodes: tree as BookmarkNode[], isMock: false };
    } catch (err) {
      console.error('读取浏览器书签失败:', err);
      return { nodes: [], isMock: false };
    }
  }
  return { nodes: readMockTree(), isMock: true };
}

export function subscribeBookmarksChange(callback: () => void): () => void {
  if (!hasChromeBookmarks()) {
    mockSubscribers.add(callback);
    return () => {
      mockSubscribers.delete(callback);
    };
  }

  const events = [
    chrome.bookmarks.onCreated,
    chrome.bookmarks.onRemoved,
    chrome.bookmarks.onChanged,
    chrome.bookmarks.onMoved,
    chrome.bookmarks.onChildrenReordered,
  ];

  for (const event of events) {
    event?.addListener?.(callback);
  }

  return () => {
    for (const event of events) {
      event?.removeListener?.(callback);
    }
  };
}

export async function createBookmarkNode(params: {
  parentId: string;
  index?: number;
  title: string;
  url?: string;
}): Promise<BookmarkNode> {
  if (hasChromeBookmarks()) {
    const created = await chrome.bookmarks.create({
      parentId: params.parentId,
      index: params.index,
      title: params.title,
      url: params.url,
    });
    return created as BookmarkNode;
  }

  const tree = readMockTree();
  const parentLoc = findBookmarkLocation(tree, params.parentId);
  if (!parentLoc || parentLoc.node.url) {
    throw new Error('目标文件夹不存在');
  }

  const targetChildren = parentLoc.node.children ?? (parentLoc.node.children = []);
  const newNode: BookmarkNode = {
    id: generateId('bm'),
    title: params.title,
    url: params.url,
    parentId: params.parentId,
    dateAdded: Date.now(),
    children: params.url ? undefined : [],
  };

  const insertIndex =
    typeof params.index === 'number'
      ? Math.max(0, Math.min(params.index, targetChildren.length))
      : targetChildren.length;
  targetChildren.splice(insertIndex, 0, newNode);
  writeMockTree(tree);
  return { ...newNode, index: insertIndex };
}

export async function updateBookmarkNode(
  id: string,
  changes: { title?: string; url?: string }
): Promise<void> {
  if (hasChromeBookmarks()) {
    await chrome.bookmarks.update(id, changes);
    return;
  }

  const tree = readMockTree();
  const loc = findBookmarkLocation(tree, id);
  if (!loc) {
    throw new Error('未找到该书签');
  }
  if (typeof changes.title === 'string') {
    loc.node.title = changes.title;
  }
  if (loc.node.url && typeof changes.url === 'string') {
    loc.node.url = changes.url;
  }
  writeMockTree(tree);
}

/**
 * Moves a bookmark or folder using pre-removal slot index semantics (matching Chromium BookmarkModel::Move).
 */
export async function moveBookmarkNode(
  id: string,
  destination: { parentId: string; index?: number }
): Promise<void> {
  if (hasChromeBookmarks()) {
    const [existing] = await chrome.bookmarks.get(id);
    if (!existing) return;
    if (isSystemBookmarkRoot(existing as BookmarkNode)) {
      throw new Error('无法移动系统根书签文件夹');
    }
    if (
      existing.parentId === destination.parentId &&
      typeof destination.index === 'number' &&
      typeof existing.index === 'number' &&
      (destination.index === existing.index || destination.index === existing.index + 1)
    ) {
      return;
    }
    await chrome.bookmarks.move(id, destination);
    return;
  }

  const tree = readMockTree();
  const sourceLoc = findBookmarkLocation(tree, id);
  const targetParentLoc = findBookmarkLocation(tree, destination.parentId);
  if (!sourceLoc || !sourceLoc.parent || !targetParentLoc || targetParentLoc.node.url) {
    throw new Error('无法移动到目标位置');
  }
  if (isSystemBookmarkRoot(sourceLoc.node)) {
    throw new Error('无法移动系统根书签文件夹');
  }
  if (isBookmarkDescendant(tree, id, destination.parentId)) {
    throw new Error('不能将文件夹移动到自身或子文件夹中');
  }

  const oldParentId = sourceLoc.parent.id;
  const oldIndex = sourceLoc.index;
  const rawIndex = destination.index;

  if (
    oldParentId === destination.parentId &&
    typeof rawIndex === 'number' &&
    (rawIndex === oldIndex || rawIndex === oldIndex + 1)
  ) {
    return;
  }

  const oldChildren = sourceLoc.parent.children!;
  const [moved] = oldChildren.splice(oldIndex, 1);

  const newChildren =
    targetParentLoc.node.children ?? (targetParentLoc.node.children = []);
  let insertIndex =
    typeof rawIndex === 'number' ? rawIndex : newChildren.length;

  if (oldParentId === destination.parentId && typeof rawIndex === 'number' && oldIndex < rawIndex) {
    insertIndex = rawIndex - 1;
  }

  insertIndex = Math.max(0, Math.min(insertIndex, newChildren.length));
  moved.parentId = destination.parentId;
  newChildren.splice(insertIndex, 0, moved);
  writeMockTree(tree);
}

export async function deleteBookmarkNode(node: BookmarkNode): Promise<void> {
  if (isSystemBookmarkRoot(node)) {
    throw new Error('无法删除系统书签根目录');
  }

  if (hasChromeBookmarks()) {
    if (node.url) {
      await chrome.bookmarks.remove(node.id);
    } else {
      await chrome.bookmarks.removeTree(node.id);
    }
    return;
  }

  const tree = readMockTree();
  const loc = findBookmarkLocation(tree, node.id);
  if (!loc || !loc.parent?.children) {
    return;
  }
  loc.parent.children.splice(loc.index, 1);
  writeMockTree(tree);
}

export async function cloneBookmarkNode(
  source: BookmarkNode,
  targetParentId: string,
  targetIndex?: number
): Promise<void> {
  const created = await createBookmarkNode({
    parentId: targetParentId,
    index: targetIndex,
    title: source.title,
    url: source.url,
  });

  if (!source.url && source.children && source.children.length > 0) {
    for (let i = 0; i < source.children.length; i++) {
      await cloneBookmarkNode(source.children[i], created.id, i);
    }
  }
}

export async function pasteBookmarkFromClipboard(
  tree: BookmarkNode[],
  clipboard: BookmarkClipboardState,
  parentId: string,
  index?: number
): Promise<{ clearedClipboard: boolean }> {
  if (clipboard.mode === 'cut') {
    if (isBookmarkDescendant(tree, clipboard.node.id, parentId)) {
      throw new Error('不能将文件夹剪切到自身或子文件夹中');
    }
    await moveBookmarkNode(clipboard.node.id, { parentId, index });
    return { clearedClipboard: true };
  }

  await cloneBookmarkNode(clipboard.node, parentId, index);
  return { clearedClipboard: false };
}

export async function saveBookmarkFromModal(
  request: BookmarkModalRequest,
  payload: { title: string; url?: string }
): Promise<{ message: string; expandedParentId?: string }> {
  if (request.mode === 'edit-bookmark' || request.mode === 'edit-folder') {
    await updateBookmarkNode(request.node.id, {
      title: payload.title,
      url: payload.url,
    });
    return { message: '修改已保存' };
  }

  await createBookmarkNode({
    parentId: request.parentId,
    index: request.index,
    title: payload.title,
    url: payload.url,
  });
  return {
    message: request.mode === 'add-bookmark' ? '已添加网页书签' : '已添加文件夹',
    expandedParentId: request.parentId,
  };
}

export async function openUrlsInNewTab(urls: string[]): Promise<void> {
  if (urls.length === 0) return;

  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    for (const url of urls) {
      await chrome.tabs.create({ url });
    }
    return;
  }

  for (const url of urls) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export async function openUrlsInNewWindow(urls: string[]): Promise<void> {
  if (urls.length === 0) return;

  if (typeof chrome !== 'undefined' && chrome.windows?.create) {
    await chrome.windows.create({
      url: urls.length === 1 ? urls[0] : urls,
    });
    return;
  }

  window.open(urls[0], '_blank', 'noopener,noreferrer,width=1200,height=820');
}

export async function openUrlInSplitView(url: string): Promise<void> {
  const availW = window.screen?.availWidth || 1440;
  const availH = window.screen?.availHeight || 900;
  const halfW = Math.max(480, Math.floor(availW / 2));
  const left = Math.max(0, Math.floor(availW - halfW));

  if (typeof chrome !== 'undefined' && chrome.windows?.create) {
    await chrome.windows.create({
      url,
      left,
      top: 0,
      width: halfW,
      height: availH,
    });
    return;
  }

  window.open(
    url,
    '_blank',
    `noopener,noreferrer,left=${left},top=0,width=${halfW},height=${availH}`
  );
}

export async function openUrlsInIncognito(
  urls: string[]
): Promise<{ ok: boolean; message?: string }> {
  if (urls.length === 0) {
    return { ok: false, message: '没有可打开的书签链接' };
  }

  if (typeof chrome !== 'undefined' && chrome.windows?.create) {
    try {
      await chrome.windows.create({
        url: urls.length === 1 ? urls[0] : urls,
        incognito: true,
      });
      return { ok: true };
    } catch {
      return {
        ok: false,
        message: '请先在扩展管理页开启“在无痕模式下启用”权限',
      };
    }
  }

  return {
    ok: false,
    message: '普通网页预览模式不支持打开无痕窗口，请在浏览器扩展中使用',
  };
}

export async function openChromeBookmarkManager(): Promise<boolean> {
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    await chrome.tabs.create({ url: 'chrome://bookmarks/' });
    return true;
  }
  return false;
}

export async function openChromeCustomize(): Promise<boolean> {
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    await chrome.tabs.create({ url: 'chrome://settings/appearance' });
    return true;
  }
  return false;
}
