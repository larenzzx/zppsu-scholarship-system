import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as htmlToImage from 'html-to-image';
import { toast } from 'sonner';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Info,
  Printer,
  QrCode,
  RefreshCw,
  Wifi,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/axios';
import universitySeal from '@/assets/logo.png';
import { PortalQrPosterCard } from './PortalQrPosterCard';
import {
  buildPortalUrl,
  buildWifiQrPayload,
  generateOfflineQrDataUrl,
  loadSavedWifiPrefs,
  saveWifiPrefs,
  type PortalTargetRoute,
  type WifiSecurityType,
} from '../utils/qrCodeHelpers';

interface DetectedInterface {
  name: string;
  address: string;
  isVirtual: boolean;
  isRecommended: boolean;
}

interface NetworkInfoResponse {
  success?: boolean;
  hostname?: string;
  recommendedIp?: string | null;
  interfaces?: DetectedInterface[];
}

interface PortalQrSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function isLocalhostOrigin(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

export default function PortalQrSheet({ open, onOpenChange }: PortalQrSheetProps) {
  const posterRef = useRef<HTMLDivElement>(null);

  const [interfaces, setInterfaces] = useState<DetectedInterface[]>([]);
  const [isLoadingNet, setIsLoadingNet] = useState(false);
  const [baseOrigin, setBaseOrigin] = useState<string>(() => window.location.origin);
  const [targetPath, setTargetPath] = useState<PortalTargetRoute>('/apply');

  // Wi-Fi QR state: SSID + security persisted in localStorage, password strictly in memory
  const savedWifi = useMemo(() => loadSavedWifiPrefs(), []);
  const [includeWifi, setIncludeWifi] = useState<boolean>(false);
  const [wifiSsid, setWifiSsid] = useState<string>(savedWifi.ssid);
  const [wifiSecurity, setWifiSecurity] = useState<WifiSecurityType>(savedWifi.security);
  const [wifiPassword, setWifiPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showWifiPasswordOnPoster, setShowWifiPasswordOnPoster] = useState<boolean>(false);

  const [portalQrDataUrl, setPortalQrDataUrl] = useState<string>('');
  const [wifiQrDataUrl, setWifiQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const protocol = window.location.protocol;
  const currentPort = window.location.port ? `:${window.location.port}` : '';

  const fetchNetworkInfo = useCallback(
    async (applyRecommended = false) => {
      setIsLoadingNet(true);
      try {
        const res = (await apiClient.get('/system/network-info')) as NetworkInfoResponse;
        if (res?.success) {
          const list = Array.isArray(res.interfaces) ? res.interfaces : [];
          setInterfaces(list);
          if (applyRecommended && res.recommendedIp && isLocalhostOrigin(window.location.hostname)) {
            setBaseOrigin(`${protocol}//${res.recommendedIp}${currentPort}`);
          }
        }
      } catch (err) {
        console.error('Failed to fetch LAN info:', err);
      } finally {
        setIsLoadingNet(false);
      }
    },
    [protocol, currentPort]
  );

  useEffect(() => {
    if (open) {
      fetchNetworkInfo(true);
    }
  }, [open, fetchNetworkInfo]);

  useEffect(() => {
    saveWifiPrefs({ ssid: wifiSsid, security: wifiSecurity });
  }, [wifiSsid, wifiSecurity]);

  const portalUrl = useMemo(() => buildPortalUrl(baseOrigin, targetPath), [baseOrigin, targetPath]);
  const wifiPayload = useMemo(
    () => (includeWifi ? buildWifiQrPayload({ ssid: wifiSsid, password: wifiPassword, security: wifiSecurity }) : ''),
    [includeWifi, wifiSsid, wifiPassword, wifiSecurity]
  );

  useEffect(() => {
    let cancelled = false;
    if (!portalUrl) {
      setPortalQrDataUrl('');
      return;
    }
    generateOfflineQrDataUrl(portalUrl, { size: 520, logoSrc: universitySeal })
      .then((url) => {
        if (!cancelled) setPortalQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPortalQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [portalUrl]);

  useEffect(() => {
    let cancelled = false;
    if (!wifiPayload) {
      setWifiQrDataUrl('');
      return;
    }
    generateOfflineQrDataUrl(wifiPayload, { size: 460 })
      .then((url) => {
        if (!cancelled) setWifiQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setWifiQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [wifiPayload]);

  const handleCopyUrl = async () => {
    if (!portalUrl) return;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopied(true);
      toast.success('Portal URL copied', { description: portalUrl });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy failed', { description: 'Please copy the URL manually from the input field.' });
    }
  };

  const handleDownloadPng = async () => {
    if (!posterRef.current || !portalQrDataUrl) return;
    setIsDownloading(true);
    try {
      const dataUrl = await htmlToImage.toPng(posterRef.current, {
        backgroundColor: '#ffffff',
        pixelRatio: 3,
      });
      const link = document.createElement('a');
      link.download = `ZPPSU_Scholarship_Portal_QR_${targetPath === '/apply' ? 'Apply' : 'Home'}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('QR Poster saved as PNG');
    } catch (err) {
      console.error('QR poster export failed:', err);
      toast.error('Export failed', { description: 'Try using Print A4 Poster → Save as PDF instead.' });
    } finally {
      setIsDownloading(false);
    }
  };

  useEffect(() => {
    return () => {
      document.body.classList.remove('printing-qr-poster');
    };
  }, []);

  const handlePrintPoster = () => {
    const mediaQuery = window.matchMedia?.('print');
    const cleanup = () => {
      document.body.classList.remove('printing-qr-poster');
      window.removeEventListener('afterprint', cleanup);
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
    };
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (!e.matches) cleanup();
    };

    window.addEventListener('afterprint', cleanup);
    mediaQuery?.addEventListener?.('change', handleMediaChange);
    document.body.classList.add('printing-qr-poster');

    // Wait one animation frame so print styles commit cleanly before print preview snapshots DOM
    requestAnimationFrame(() => {
      window.print();
    });
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-xl flex flex-col p-0 gap-0">
          <SheetHeader className="px-6 pt-5 pb-4 border-b border-border bg-card">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <QrCode className="size-5" />
              </div>
              <div>
                <SheetTitle className="font-serif text-lg">Offline Portal &amp; Wi-Fi QR</SheetTitle>
                <SheetDescription className="text-xs">
                  Generate scannable QR codes for applicants on the office Wi-Fi router — works offline.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Live Preview Card */}
            <PortalQrPosterCard
              ref={posterRef}
              portalUrl={portalUrl}
              targetPath={targetPath}
              portalQrDataUrl={portalQrDataUrl}
              includeWifi={includeWifi}
              wifiSsid={wifiSsid}
              wifiPassword={wifiPassword}
              wifiSecurity={wifiSecurity}
              showWifiPasswordOnPoster={showWifiPasswordOnPoster}
              wifiQrDataUrl={wifiQrDataUrl}
            />

            {/* Network Address & Target Controls */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Portal Address (LAN / Domain)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fetchNetworkInfo(true)}
                  disabled={isLoadingNet}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RefreshCw className={`size-3.5 mr-1 ${isLoadingNet ? 'animate-spin' : ''}`} />
                  Refresh IP
                </Button>
              </div>

              {interfaces.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {interfaces.map((iface) => {
                    const candidateOrigin = `${protocol}//${iface.address}${currentPort}`;
                    const isSelected = baseOrigin.trim().replace(/\/+$/, '') === candidateOrigin;
                    return (
                      <button
                        key={`${iface.name}-${iface.address}`}
                        type="button"
                        onClick={() => setBaseOrigin(candidateOrigin)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                          isSelected
                            ? 'border-primary bg-primary text-primary-foreground font-medium'
                            : 'border-border bg-muted/50 text-foreground hover:border-primary/40'
                        }`}
                      >
                        <span>{iface.name}</span>
                        <span className="font-mono text-[11px] opacity-90">{iface.address}</span>
                        {iface.isVirtual && (
                          <Badge variant="outline" className="h-4 px-1 text-[9px] bg-background/60">
                            Virtual
                          </Badge>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex gap-2">
                <Input
                  aria-label="Base Portal URL"
                  value={baseOrigin}
                  onChange={(e) => setBaseOrigin(e.target.value)}
                  placeholder="http://192.168.1.21:5173"
                  className="font-mono text-xs h-9"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyUrl}
                  className="h-9 shrink-0 px-3"
                >
                  {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  <span className="ml-1.5 text-xs">{copied ? 'Copied' : 'Copy'}</span>
                </Button>
              </div>

              {/* Target Route Selector */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs font-medium text-foreground">Destination Page</span>
                <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5">
                  <button
                    type="button"
                    onClick={() => setTargetPath('/apply')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      targetPath === '/apply'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Application Form (/apply)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetPath('/')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      targetPath === '/'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Portal Home (/)
                  </button>
                </div>
              </div>
            </div>

            {/* Optional Office Wi-Fi Join QR */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Wifi className="size-4 text-primary" />
                  <div>
                    <div className="text-xs font-semibold text-foreground">
                      Include Office Wi-Fi QR (Step 1)
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Lets students auto-connect to your offline Wi-Fi router before scanning the form.
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={includeWifi}
                  onChange={(e) => setIncludeWifi(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
              </label>

              {includeWifi && (
                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="qr-wifi-ssid" className="text-xs font-medium text-foreground">
                        Wi-Fi Name (SSID)
                      </label>
                      <Input
                        id="qr-wifi-ssid"
                        value={wifiSsid}
                        onChange={(e) => setWifiSsid(e.target.value)}
                        placeholder="e.g., ZPPSU-Scholarship-Desk"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="qr-wifi-security" className="text-xs font-medium text-foreground">
                        Security Type
                      </label>
                      <select
                        id="qr-wifi-security"
                        value={wifiSecurity}
                        onChange={(e) => setWifiSecurity(e.target.value as WifiSecurityType)}
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      >
                        <option value="WPA">WPA / WPA2 / WPA3</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">Open (No Password)</option>
                      </select>
                    </div>
                  </div>

                  {wifiSecurity !== 'nopass' && (
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <label htmlFor="qr-wifi-password" className="text-xs font-medium text-foreground">
                          Wi-Fi Password <span className="text-[11px] text-muted-foreground font-normal">(kept in memory only)</span>
                        </label>
                        <div className="relative">
                          <Input
                            id="qr-wifi-password"
                            type={showPassword ? 'text' : 'password'}
                            value={wifiPassword}
                            onChange={(e) => setWifiPassword(e.target.value)}
                            placeholder="Enter router password"
                            className="h-9 text-xs pr-9"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                          </button>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showWifiPasswordOnPoster}
                          onChange={(e) => setShowWifiPasswordOnPoster(e.target.checked)}
                          className="h-3.5 w-3.5 rounded border-input accent-primary"
                        />
                        Show Wi-Fi password text on the poster (optional)
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Compact Offline Setup Tip */}
            <div className="rounded-xl border border-border/80 bg-muted/40 p-3 flex items-start gap-2.5 text-[11px] text-muted-foreground leading-relaxed">
              <Info className="size-4 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div>
                  <strong className="text-foreground">Phone says &ldquo;This site can&rsquo;t be reached&rdquo;?</strong>{' '}
                  Select your <strong className="text-foreground">Wi-Fi</strong> IP chip above (not a Virtual adapter),
                  ensure router AP/Client Isolation is OFF, and allow port{' '}
                  <code className="font-mono text-foreground">{window.location.port || '5173'}</code> in Windows
                  Firewall.
                </div>
              </div>
            </div>
          </div>

          <SheetFooter className="px-6 py-4 border-t border-border bg-card flex-row gap-2.5 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadPng}
              disabled={isDownloading || !portalQrDataUrl}
              className="flex-1"
            >
              <Download className="size-4 mr-2" />
              {isDownloading ? 'Saving PNG...' : 'Download PNG'}
            </Button>
            <Button
              type="button"
              onClick={handlePrintPoster}
              disabled={!portalQrDataUrl}
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Printer className="size-4 mr-2" />
              Print A4 Poster
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Dedicated print-only A4 poster portal — completely hidden on screen */}
      {open &&
        portalQrDataUrl &&
        createPortal(
          <div
            aria-hidden="true"
            className="qr-poster-print-portal hidden items-start justify-center bg-white"
          >
            <PortalQrPosterCard
              portalUrl={portalUrl}
              targetPath={targetPath}
              portalQrDataUrl={portalQrDataUrl}
              includeWifi={includeWifi}
              wifiSsid={wifiSsid}
              wifiPassword={wifiPassword}
              wifiSecurity={wifiSecurity}
              showWifiPasswordOnPoster={showWifiPasswordOnPoster}
              wifiQrDataUrl={wifiQrDataUrl}
              isPrintLayout
            />
          </div>,
          document.body
        )}
    </>
  );
}
