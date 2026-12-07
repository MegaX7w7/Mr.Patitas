import { useState } from 'react';
import { NAV_LINKS, SITE_CONFIG } from '../data/siteConfig';
import type { AuthUserView } from '../types/product';
import { BrandIcon } from './BrandIcon';

interface HeaderProps {
  isOfflineDemo: boolean;
  user: AuthUserView | null;
  cartItemCount: number;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenCart: () => void;
}

export function Header({
  isOfflineDemo,
  user,
  cartItemCount,
  onOpenAuth,
  onSignOut,
  onOpenCart,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-surface-canvas/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <a
          href="#inicio"
          className="flex items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-white shadow-sm"
            aria-hidden="true"
          >
            <BrandIcon className="h-6 w-6" />
          </span>
          <div>
            <span className="block text-lg font-bold tracking-tight text-brand-secondary">
              {SITE_CONFIG.brandName}
            </span>
            <span className="block text-xs font-medium text-stone-500">
              {SITE_CONFIG.tagline}
            </span>
          </div>
        </a>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-200/70 hover:text-brand-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {isOfflineDemo ? (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
              Modo sin conexión
            </span>
          ) : (
            <>
              {user ? (
                <div className="flex items-center gap-2">
                  <span className="max-w-[160px] truncate rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
                    {user.fullName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                  >
                    Cerrar sesión
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="rounded-lg border border-brand-secondary/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-secondary transition hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                >
                  Iniciar sesión
                </button>
              )}

              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`Abrir carrito (${cartItemCount} artículos)`}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
              >
                <span>Carrito</span>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">
                  {cartItemCount}
                </span>
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white p-2 text-stone-700 transition hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary md:hidden"
        >
          {menuOpen ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Navegación móvil"
          className="border-t border-stone-200 bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 hover:text-brand-secondary"
              >
                {link.label}
              </a>
            ))}

            <div className="mt-2 flex flex-col gap-2 border-t border-stone-100 pt-2">
              {isOfflineDemo ? (
                <span className="inline-block w-fit rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
                  Modo sin conexión
                </span>
              ) : (
                <>
                  {user ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-teal-900">
                        {user.fullName || user.email}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onSignOut();
                        }}
                        className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700"
                      >
                        Salir
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAuth();
                      }}
                      className="rounded-lg border border-brand-secondary/30 px-3 py-2 text-left text-xs font-semibold text-brand-secondary"
                    >
                      Iniciar sesión / Registrarse
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenCart();
                    }}
                    className="rounded-lg bg-brand-primary px-3 py-2 text-left text-xs font-semibold text-white"
                  >
                    Abrir carrito ({cartItemCount})
                  </button>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
