import QRCode from 'qrcode';

export type PortalTargetRoute = '/apply' | '/';
export type WifiSecurityType = 'WPA' | 'WEP' | 'nopass';

export interface WifiQrConfig {
  ssid: string;
  password: string;
  security: WifiSecurityType;
}

const WIFI_PREFS_STORAGE_KEY = 'zppsu-admin-wifi-qr-prefs';

export interface SavedWifiPrefs {
  ssid: string;
  security: WifiSecurityType;
}

/**
 * Persists ONLY non-sensitive Wi-Fi metadata (SSID & security type).
 * Passwords are intentionally kept in React state (in-memory only) and never written to storage.
 */
export function loadSavedWifiPrefs(): SavedWifiPrefs {
  try {
    const raw = localStorage.getItem(WIFI_PREFS_STORAGE_KEY);
    if (!raw) return { ssid: '', security: 'WPA' };
    const parsed = JSON.parse(raw);
    const security: WifiSecurityType =
      parsed.security === 'WEP' || parsed.security === 'nopass' ? parsed.security : 'WPA';
    return {
      ssid: typeof parsed.ssid === 'string' ? parsed.ssid : '',
      security,
    };
  } catch {
    return { ssid: '', security: 'WPA' };
  }
}

export function saveWifiPrefs(prefs: SavedWifiPrefs): void {
  try {
    localStorage.setItem(
      WIFI_PREFS_STORAGE_KEY,
      JSON.stringify({ ssid: prefs.ssid.trim(), security: prefs.security })
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function buildPortalUrl(baseOrigin: string, targetPath: PortalTargetRoute): string {
  const raw = baseOrigin.trim();
  if (!raw) return '';
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  const cleanOrigin = withProtocol.replace(/\/+$/, '');
  return targetPath === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${targetPath}`;
}

function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export function buildWifiQrPayload({ ssid, password, security }: WifiQrConfig): string {
  const cleanSsid = ssid.trim();
  if (!cleanSsid) return '';
  const escapedSsid = escapeWifiField(cleanSsid);
  if (security === 'nopass') {
    return `WIFI:T:nopass;S:${escapedSsid};;`;
  }
  const escapedPass = escapeWifiField(password);
  return `WIFI:T:${security};S:${escapedSsid};P:${escapedPass};;`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Renders a 100% offline QR code to a PNG Data URL using Error Correction Level 'H' (30% recovery)
 * and optionally composites the ZPPSU seal cleanly inside a crisp white badge at the center.
 */
export async function generateOfflineQrDataUrl(
  payload: string,
  options: {
    size?: number;
    logoSrc?: string;
    darkColor?: string;
  } = {}
): Promise<string> {
  const { size = 480, logoSrc, darkColor = '#1a050a' } = options;
  if (!payload.trim()) return '';

  const canvas = document.createElement('canvas');
  await QRCode.toCanvas(canvas, payload, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: darkColor,
      light: '#ffffff',
    },
  });

  if (logoSrc) {
    try {
      const ctx = canvas.getContext('2d');
      const logoImg = await loadImage(logoSrc);
      if (ctx) {
        const center = size / 2;
        const badgeRadius = Math.round(size * 0.115);
        const logoDrawSize = Math.round(size * 0.19);

        // Crisp circular white halo so QR quiet contrast stays clean around the ZPPSU seal
        ctx.save();
        ctx.beginPath();
        ctx.arc(center, center, badgeRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = Math.max(2, Math.round(size * 0.005));
        ctx.strokeStyle = '#6b1025';
        ctx.stroke();

        ctx.drawImage(
          logoImg,
          center - logoDrawSize / 2,
          center - logoDrawSize / 2,
          logoDrawSize,
          logoDrawSize
        );
        ctx.restore();
      }
    } catch {
      // Fall back gracefully to pure QR code if logo image fails to draw
    }
  }

  return canvas.toDataURL('image/png');
}
