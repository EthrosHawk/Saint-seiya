/**
 * Lightweight asset loading & texture disposal helpers.
 * - Supports drop-in `.webp` assets cleanly alongside `.png`/`.jpg` fallbacks
 *   without breaking existing `.png`/`.jpg` references.
 * - Explicitly clears HTMLImageElement & HTMLCanvasElement backing stores so
 *   mobile browsers reclaim GPU/RAM immediately when swapping fighters/stages.
 */

let cachedWebPSupport: boolean | null = null;
const missingWebPUrls = new Set<string>();

export function supportsWebP(): boolean {
  if (cachedWebPSupport !== null) return cachedWebPSupport;
  if (typeof document === 'undefined') {
    cachedWebPSupport = true;
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ok = canvas.toDataURL('image/webp').startsWith('data:image/webp');
    canvas.width = 0;
    canvas.height = 0;
    cachedWebPSupport = ok;
  } catch {
    cachedWebPSupport = false;
  }
  return cachedWebPSupport;
}

export function releaseImageElement(img: HTMLImageElement | null | undefined): void {
  if (!img) return;
  img.onload = null;
  img.onerror = null;
  try {
    img.src = '';
  } catch {
    // Ignore cleanup errors
  }
}

export function disposeCanvas(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // Ignore canvas teardown errors
  }
}

function loadRawImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        releaseImageElement(img);
        resolve(null);
      }
    };
    img.onerror = () => {
      releaseImageElement(img);
      resolve(null);
    };
    img.src = url;
  });
}

export interface LoadAssetImageOptions {
  /** Optional explicit fallback URL if the primary URL fails. */
  fallbackUrl?: string;
  /**
   * When true and the configured URL is `.png`/`.jpg`/`.jpeg`, attempt a sibling
   * `.webp` file first (cached on 404 so missing WebP files are never re-probed)
   * before falling back seamlessly to the original URL.
   */
  preferWebPSibling?: boolean;
}

const EXT_WEBP_RE = /\.webp(\?.*)?$/i;
const EXT_RASTER_RE = /\.(png|jpe?g)(\?.*)?$/i;

/**
 * Loads an image asset with WebP-first / PNG-fallback resolution:
 * - `.webp` URLs load directly (or fall back to `.png` if missing or WebP unsupported).
 * - `.png`/`.jpg` URLs optionally probe a drop-in `.webp` sibling once and seamlessly
 *   fall back to the original `.png`/`.jpg` reference.
 */
export async function loadAssetImage(
  url: string,
  options?: LoadAssetImageOptions
): Promise<HTMLImageElement | null> {
  if (!url) return null;
  const webpOk = supportsWebP();

  // Case 1: Configured URL is already .webp -> load WebP, fall back to .png (or explicit fallback)
  if (EXT_WEBP_RE.test(url)) {
    const pngFallback = options?.fallbackUrl ?? url.replace(EXT_WEBP_RE, '.png$1');
    if (webpOk && !missingWebPUrls.has(url)) {
      const img = await loadRawImage(url);
      if (img) return img;
      missingWebPUrls.add(url);
    }
    return loadRawImage(pngFallback);
  }

  // Case 2: Configured URL is .png/.jpg -> optionally try drop-in .webp sibling first
  if (options?.preferWebPSibling && webpOk && EXT_RASTER_RE.test(url)) {
    const webpSibling = url.replace(EXT_RASTER_RE, '.webp$2');
    if (!missingWebPUrls.has(webpSibling)) {
      const webpImg = await loadRawImage(webpSibling);
      if (webpImg) return webpImg;
      missingWebPUrls.add(webpSibling);
    }
  }

  const primary = await loadRawImage(url);
  if (primary) return primary;
  if (options?.fallbackUrl && options.fallbackUrl !== url) {
    return loadRawImage(options.fallbackUrl);
  }
  return null;
}
