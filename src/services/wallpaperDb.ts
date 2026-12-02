import { analyzeWallpaperBlob } from '../utils/image';

const DB_NAME = 'aurora_newtab_db';
const DB_VERSION = 1;
const STORE_NAME = 'wallpapers';
export const ACTIVE_CUSTOM_WALLPAPER_ID = 'active-custom';

export interface StoredWallpaper {
  id: string;
  name: string;
  blob: Blob;
  mimeType: string;
  dominantColor: string;
  lqipDataUrl: string;
  createdAt: number;
}

function openWallpaperDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('当前环境不支持 IndexedDB'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('无法打开壁纸数据库'));
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openWallpaperDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        const req = executor(store);

        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB 操作失败'));
        tx.oncomplete = () => db.close();
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('IndexedDB 事务失败'));
        };
      })
  );
}

export async function saveCustomWallpaper(file: File): Promise<StoredWallpaper> {
  if (!file.type.startsWith('image/')) {
    throw new Error('请选择有效的图片文件作为壁纸');
  }

  const { dominantColor, lqipDataUrl } = await analyzeWallpaperBlob(file);
  const record: StoredWallpaper = {
    id: ACTIVE_CUSTOM_WALLPAPER_ID,
    name: file.name || '本地壁纸',
    blob: file,
    mimeType: file.type,
    dominantColor,
    lqipDataUrl,
    createdAt: Date.now(),
  };

  await runTransaction('readwrite', (store) => store.put(record));
  return record;
}

export async function getCustomWallpaper(id = ACTIVE_CUSTOM_WALLPAPER_ID): Promise<StoredWallpaper | null> {
  try {
    const result = await runTransaction<StoredWallpaper | undefined>('readonly', (store) =>
      store.get(id)
    );
    return result ?? null;
  } catch {
    return null;
  }
}

export async function getLatestCustomWallpaper(): Promise<StoredWallpaper | null> {
  const active = await getCustomWallpaper(ACTIVE_CUSTOM_WALLPAPER_ID);
  if (active) return active;

  try {
    const all = await runTransaction<StoredWallpaper[]>('readonly', (store) => store.getAll());
    if (!all || all.length === 0) return null;
    all.sort((a, b) => b.createdAt - a.createdAt);
    return all[0];
  } catch {
    return null;
  }
}

export async function deleteCustomWallpaper(id = ACTIVE_CUSTOM_WALLPAPER_ID): Promise<void> {
  await runTransaction('readwrite', (store) => store.delete(id));
}

export async function clearAllWallpapers(): Promise<void> {
  try {
    await runTransaction('readwrite', (store) => store.clear());
  } catch {
    // Ignore if DB does not exist yet
  }
}
