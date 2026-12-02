import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ACTIVE_CUSTOM_WALLPAPER_ID,
  deleteCustomWallpaper,
  getLatestCustomWallpaper,
  saveCustomWallpaper,
} from '../services/wallpaperDb';

export interface CustomWallpaperMeta {
  id: string;
  name: string;
  sizeBytes: number;
  dominantColor: string;
  lqipDataUrl: string;
}

export function useCustomWallpaper(customId?: string) {
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(null);
  const [customWallpaperMeta, setCustomWallpaperMeta] = useState<CustomWallpaperMeta | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  const replaceObjectUrl = useCallback((nextUrl: string | null) => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    objectUrlRef.current = nextUrl;
    setCustomWallpaperUrl(nextUrl);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const record = await getLatestCustomWallpaper();
      if (cancelled) return;
      if (!record) {
        replaceObjectUrl(null);
        setCustomWallpaperMeta(null);
        return;
      }
      const nextUrl = URL.createObjectURL(record.blob);
      replaceObjectUrl(nextUrl);
      setCustomWallpaperMeta({
        id: record.id,
        name: record.name,
        sizeBytes: record.blob.size,
        dominantColor: record.dominantColor,
        lqipDataUrl: record.lqipDataUrl,
      });
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [customId, replaceObjectUrl]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const uploadWallpaper = useCallback(
    async (file: File): Promise<CustomWallpaperMeta> => {
      setIsUploading(true);
      try {
        const record = await saveCustomWallpaper(file);
        const nextUrl = URL.createObjectURL(record.blob);
        replaceObjectUrl(nextUrl);
        const meta: CustomWallpaperMeta = {
          id: record.id,
          name: record.name,
          sizeBytes: record.blob.size,
          dominantColor: record.dominantColor,
          lqipDataUrl: record.lqipDataUrl,
        };
        setCustomWallpaperMeta(meta);
        return meta;
      } finally {
        setIsUploading(false);
      }
    },
    [replaceObjectUrl]
  );

  const removeWallpaper = useCallback(async () => {
    await deleteCustomWallpaper(ACTIVE_CUSTOM_WALLPAPER_ID);
    replaceObjectUrl(null);
    setCustomWallpaperMeta(null);
  }, [replaceObjectUrl]);

  return {
    customWallpaperUrl,
    customWallpaperMeta,
    isUploading,
    uploadWallpaper,
    removeWallpaper,
  };
}
