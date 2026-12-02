export function isChromeExtension(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);
}

export function hasChromeStorage(): boolean {
  return isChromeExtension() && Boolean(chrome.storage?.local);
}

export function hasChromeBookmarks(): boolean {
  return isChromeExtension() && Boolean(chrome.bookmarks?.getTree);
}
