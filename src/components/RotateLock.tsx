import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import '../styles/RotateLock.css';

/**
 * Bloqueia a rotação da tela SOMENTE no layout mobile.
 *
 * A condição fica toda no CSS (veja RotateLock.css):
 *   ponteiro touch + paisagem + altura baixa = celular deitado → overlay aparece.
 * Quem está no layout desktop (tela larga, tablet, modo desktop, mouse)
 * não satisfaz a condição e nunca vê o overlay.
 *
 * Rotas /admin ficam fora (o painel segue o padrão do navegador).
 */
export const RotateLock = () => {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdmin) return;
    // Só tenta travar a orientação em dispositivos touch.
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    // Melhor esforço: screen.orientation.lock('portrait') só funciona em tela
    // cheia (Android). Fora disso rejeita → ignoramos em silêncio.
    try {
      const o = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
        unlock?: () => void;
      };
      const p = o?.lock?.('portrait');
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      /* navegador não suporta (iOS/desktop) — o overlay CSS já dá conta */
    }
    return () => {
      try {
        (screen.orientation as ScreenOrientation & { unlock?: () => void })?.unlock?.();
      } catch {
        /* nada a liberar */
      }
    };
  }, [isAdmin]);

  // Fora do site público → não renderiza nada (nem tenta travar).
  if (isAdmin) return null;

  return (
    <div className="rotate-lock" role="alert" aria-label="Gire seu celular na vertical">
      <div className="rotate-lock__box">
        <svg
          className="rotate-lock__icon"
          viewBox="0 0 64 64"
          aria-hidden="true"
        >
          {/* celular na vertical */}
          <rect x="22" y="10" width="20" height="34" rx="3.5" />
          <line x1="28" y1="39" x2="36" y2="39" />
          {/* seta de rotação */}
          <path d="M12 46a20 20 0 0 0 34 12" strokeLinecap="round" />
          <path d="M46 62l1.5-6.5L41 57" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <strong className="rotate-lock__title">Gire seu celular na vertical</strong>
        <span className="rotate-lock__hint">
          Este site foi feito para ser usado na vertical.
        </span>
      </div>
    </div>
  );
};

export default RotateLock;
