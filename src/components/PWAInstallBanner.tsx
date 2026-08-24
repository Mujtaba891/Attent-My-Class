import React, { useState, useEffect } from 'react';
import { 
  Download, X, Share, PlusSquare, Smartphone, 
  CheckCircle2, ShieldCheck, Zap, Sparkles, ExternalLink 
} from 'lucide-react';

interface PWAInstallBannerProps {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  showIOSModal: boolean;
  onCloseIOSModal: () => void;
  onPromptInstall: () => void;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({
  isInstallable,
  isInstalled,
  isIOS,
  showIOSModal,
  onCloseIOSModal,
  onPromptInstall
}) => {
  const [isBannerDismissed, setIsBannerDismissed] = useState<boolean>(false);

  useEffect(() => {
    const dismissed = sessionStorage.getItem('pwa_banner_dismissed');
    if (dismissed === 'true') {
      setIsBannerDismissed(true);
    }
  }, []);

  const handleDismissBanner = () => {
    setIsBannerDismissed(true);
    sessionStorage.setItem('pwa_banner_dismissed', 'true');
  };

  // If already running as installed standalone app, don't show the banner
  if (isInstalled) return null;

  return (
    <>
      {/* Floating Bottom Quick Install Banner for Web Visitors */}
      {!isBannerDismissed && (isInstallable || isIOS) && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="bg-slate-900/95 backdrop-blur-md border border-emerald-500/30 rounded-2xl p-4 shadow-2xl shadow-emerald-950/40 text-white flex items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 p-1 overflow-hidden shadow-inner">
                <img 
                  src="/icon-192.png" 
                  alt="App Logo" 
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-white truncate">Install Attend My Class</h4>
                  <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded text-[9px] font-extrabold uppercase">
                    PWA
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Fast 1-tap QR scanning & offline access
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                id="pwa-floating-install-btn"
                onClick={onPromptInstall}
                className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold rounded-xl shadow-md hover:shadow-emerald-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install</span>
              </button>
              <button
                onClick={handleDismissBanner}
                className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Dismiss"
                aria-label="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* iOS / Browser Install Instructions Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-white relative">
            <button
              onClick={onCloseIOSModal}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center p-1.5 overflow-hidden">
                <img src="/icon-192.png" alt="Attend My Class" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-bold text-base text-white">Install Attend My Class</h3>
                <p className="text-xs text-slate-400">Progressive Web App</p>
              </div>
            </div>

            <div className="space-y-3.5 my-5 text-xs text-slate-300">
              <div className="flex items-start gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 font-bold text-xs">
                  1
                </div>
                <div className="pt-0.5">
                  <p className="font-semibold text-slate-200">
                    {isIOS ? 'Tap the Share Button' : 'Open Browser Options'}
                  </p>
                  <p className="text-slate-400 text-[11px] mt-0.5 flex items-center gap-1.5">
                    {isIOS ? (
                      <>Tap <Share className="w-3.5 h-3.5 text-blue-400 inline" /> at the bottom or top of Safari.</>
                    ) : (
                      <>Click the install icon or 3-dots menu in your browser.</>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 font-bold text-xs">
                  2
                </div>
                <div className="pt-0.5">
                  <p className="font-semibold text-slate-200">Select "Add to Home Screen"</p>
                  <p className="text-slate-400 text-[11px] mt-0.5 flex items-center gap-1.5">
                    {isIOS ? (
                      <>Scroll down and tap <PlusSquare className="w-3.5 h-3.5 text-emerald-400 inline" /> <strong>Add to Home Screen</strong>.</>
                    ) : (
                      <>Click <strong>Install App</strong> or <strong>Add to Home Screen</strong>.</>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 font-bold text-xs">
                  3
                </div>
                <div className="pt-0.5">
                  <p className="font-semibold text-slate-200">Instant Full-Screen Access</p>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    Launch directly from your home screen with zero browser address bars and fast hardware QR scanner access.
                  </p>
                </div>
              </div>
            </div>

            <button
              id="close-pwa-guide-btn"
              onClick={onCloseIOSModal}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
