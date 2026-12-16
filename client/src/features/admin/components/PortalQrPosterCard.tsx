import { forwardRef } from 'react';
import { Wifi, QrCode, Smartphone } from 'lucide-react';
import universitySeal from '@/assets/logo.png';
import type { PortalTargetRoute, WifiSecurityType } from '../utils/qrCodeHelpers';

export interface PortalQrPosterCardProps {
  portalUrl: string;
  targetPath: PortalTargetRoute;
  portalQrDataUrl: string;
  includeWifi: boolean;
  wifiSsid: string;
  wifiPassword: string;
  wifiSecurity: WifiSecurityType;
  showWifiPasswordOnPoster: boolean;
  wifiQrDataUrl: string;
  isPrintLayout?: boolean;
}

export const PortalQrPosterCard = forwardRef<HTMLDivElement, PortalQrPosterCardProps>(
  function PortalQrPosterCard(
    {
      portalUrl,
      targetPath,
      portalQrDataUrl,
      includeWifi,
      wifiSsid,
      wifiPassword,
      wifiSecurity,
      showWifiPasswordOnPoster,
      wifiQrDataUrl,
      isPrintLayout = false,
    },
    ref
  ) {
    const hasActiveWifi = includeWifi && Boolean(wifiSsid.trim()) && Boolean(wifiQrDataUrl);
    const headline =
      targetPath === '/apply'
        ? 'Scan to Apply for ZPPSU Scholarship'
        : 'Scan to Access ZPPSU Scholarship Portal';
    const subline =
      targetPath === '/apply'
        ? 'Opens the online Scholarship Application Form directly on your phone.'
        : 'Apply for scholarships or track your application status on your phone.';

    return (
      <div
        ref={ref}
        className={`bg-white text-neutral-900 border border-neutral-300 rounded-2xl overflow-hidden break-inside-avoid ${
          isPrintLayout ? 'w-full max-w-[186mm] mx-auto shadow-none border-neutral-400' : 'w-full shadow-sm'
        }`}
      >
        {/* Institutional Maroon Banner */}
        <div className="bg-[#6b1025] text-white px-5 py-4 flex items-center gap-3.5">
          <div className="bg-white rounded-full p-1 shrink-0 shadow-xs">
            <img
              src={universitySeal}
              alt="ZPPSU Seal"
              className={isPrintLayout ? 'h-14 w-14 object-contain' : 'h-10 w-10 object-contain'}
            />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/80 font-medium">
              Zamboanga Peninsula Polytechnic State University
            </p>
            <h2
              className={`font-serif font-bold text-white leading-tight mt-0.5 ${
                isPrintLayout ? 'text-2xl' : 'text-base'
              }`}
            >
              {headline}
            </h2>
            <p className="text-[11px] text-white/85 mt-0.5">{subline}</p>
          </div>
        </div>

        {/* QR Code Grid */}
        <div className={isPrintLayout ? 'p-6' : 'p-4 sm:p-5'}>
          {hasActiveWifi ? (
            <div
              className={`grid gap-4 items-stretch ${
                isPrintLayout ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {/* Step 1: Join Office Wi-Fi */}
              <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 flex flex-col items-center text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6b1025]/10 text-[#6b1025] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider mb-2">
                  <Wifi className="h-3.5 w-3.5" />
                  Step 1 · Join Office Wi-Fi
                </span>
                <p className="text-xs text-neutral-600 mb-3">
                  Scan with your phone camera to connect automatically.
                </p>
                <div className="bg-white p-2.5 rounded-xl border border-neutral-200 shadow-2xs">
                  <img
                    src={wifiQrDataUrl}
                    alt="Office Wi-Fi QR Code"
                    className={isPrintLayout ? 'w-52 h-52 object-contain' : 'w-40 h-40 object-contain'}
                  />
                </div>
                <div className="mt-3 w-full rounded-lg bg-white border border-neutral-200 px-3 py-2 text-left text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500">Network:</span>
                    <span className="font-mono font-semibold text-neutral-900 truncate">{wifiSsid.trim()}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-neutral-500">Security:</span>
                    <span className="font-medium text-neutral-800">
                      {wifiSecurity === 'nopass' ? 'Open (No Password)' : wifiSecurity}
                    </span>
                  </div>
                  {showWifiPasswordOnPoster && wifiSecurity !== 'nopass' && wifiPassword && (
                    <div className="flex items-center justify-between gap-2 mt-0.5 pt-1 border-t border-neutral-100">
                      <span className="text-neutral-500">Password:</span>
                      <span className="font-mono font-semibold text-neutral-900 break-all">{wifiPassword}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Open Scholarship Portal */}
              <div className="rounded-xl border-2 border-[#6b1025]/25 bg-white p-4 flex flex-col items-center text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6b1025] text-white px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider mb-2">
                  <QrCode className="h-3.5 w-3.5" />
                  Step 2 · Open Portal
                </span>
                <p className="text-xs text-neutral-600 mb-3">
                  Once connected to Wi-Fi, scan this code to open the form.
                </p>
                <div className="bg-white p-2.5 rounded-xl border border-neutral-200 shadow-2xs">
                  {portalQrDataUrl ? (
                    <img
                      src={portalQrDataUrl}
                      alt="ZPPSU Scholarship Portal QR Code"
                      className={isPrintLayout ? 'w-52 h-52 object-contain' : 'w-40 h-40 object-contain'}
                    />
                  ) : (
                    <div className="w-40 h-40 flex items-center justify-center text-xs text-neutral-400">
                      Generating QR...
                    </div>
                  )}
                </div>
                <div className="mt-3 w-full rounded-lg bg-neutral-50 border border-neutral-200 px-3 py-2 text-center">
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500">
                    Or type in your browser
                  </div>
                  <div className="font-mono text-xs font-bold text-[#6b1025] break-all mt-0.5">
                    {portalUrl || '—'}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="bg-white p-3 rounded-2xl border-2 border-[#6b1025]/20 shadow-xs">
                {portalQrDataUrl ? (
                  <img
                    src={portalQrDataUrl}
                    alt="ZPPSU Scholarship Portal QR Code"
                    className={isPrintLayout ? 'w-72 h-72 object-contain' : 'w-52 h-52 object-contain'}
                  />
                ) : (
                  <div className="w-52 h-52 flex items-center justify-center text-xs text-neutral-400">
                    Generating QR...
                  </div>
                )}
              </div>

              <div className="mt-4 w-full max-w-md rounded-xl bg-neutral-50 border border-neutral-200 px-4 py-2.5">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500">
                  Manual Browser Address
                </p>
                <p
                  className={`font-mono font-bold text-[#6b1025] break-all mt-0.5 ${
                    isPrintLayout ? 'text-base' : 'text-sm'
                  }`}
                >
                  {portalUrl || '—'}
                </p>
              </div>
            </div>
          )}

          {/* Bottom Guidance Strip */}
          <div className="mt-4 pt-3 border-t border-neutral-200 flex items-center justify-center gap-2 text-[11px] text-neutral-600 text-center">
            <Smartphone className="h-3.5 w-3.5 text-[#6b1025] shrink-0" />
            <span>
              Connect to the ZPPSU Scholarship Office Wi-Fi router — works locally even without mobile data.
            </span>
          </div>
        </div>
      </div>
    );
  }
);
