async function loadDrawableImage(blob: Blob): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, dx: number, dy: number, dw: number, dh: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function' && blob.type !== 'image/svg+xml') {
    try {
      const bitmap = await createImageBitmap(blob);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, dx, dy, dw, dh) => ctx.drawImage(bitmap, dx, dy, dw, dh),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 128,
        height: img.naturalHeight || 128,
        draw: (ctx, dx, dy, dw, dh) => ctx.drawImage(img, dx, dy, dw, dh),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('无法读取该图片文件，请选择有效的图片格式'));
    };
    img.src = objectUrl;
  });
}

function toHexByte(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0');
}

export async function compressIconToDataUrl(file: File, maxSize = 128): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('请选择图片文件');
  }

  const drawable = await loadDrawableImage(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = maxSize;
    canvas.height = maxSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('浏览器不支持 Canvas 绘图');
    }

    ctx.clearRect(0, 0, maxSize, maxSize);
    const scale = Math.min(maxSize / drawable.width, maxSize / drawable.height);
    const drawW = drawable.width * scale;
    const drawH = drawable.height * scale;
    const dx = (maxSize - drawW) / 2;
    const dy = (maxSize - drawH) / 2;
    drawable.draw(ctx, dx, dy, drawW, drawH);

    const webp = canvas.toDataURL('image/webp', 0.9);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/png');
  } finally {
    drawable.cleanup();
  }
}

export async function analyzeWallpaperBlob(blob: Blob): Promise<{
  dominantColor: string;
  lqipDataUrl: string;
}> {
  const drawable = await loadDrawableImage(blob);
  try {
    const w = 24;
    const h = 16;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { dominantColor: '#0b1020', lqipDataUrl: '' };
    }

    drawable.draw(ctx, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    const count = pixels.length / 4;

    for (let i = 0; i < pixels.length; i += 4) {
      rSum += pixels[i];
      gSum += pixels[i + 1];
      bSum += pixels[i + 2];
    }

    const dominantColor = count > 0
      ? `#${toHexByte(rSum / count)}${toHexByte(gSum / count)}${toHexByte(bSum / count)}`
      : '#0b1020';

    const webp = canvas.toDataURL('image/webp', 0.55);
    const lqipDataUrl = webp.startsWith('data:image/webp')
      ? webp
      : canvas.toDataURL('image/jpeg', 0.55);

    return { dominantColor, lqipDataUrl };
  } finally {
    drawable.cleanup();
  }
}
