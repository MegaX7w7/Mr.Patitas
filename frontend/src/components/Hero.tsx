import { VISUAL_CATEGORIES } from '../data/categories';
import { SITE_CONFIG } from '../data/siteConfig';

interface HeroProps {
  totalProducts: number;
  isOfflineDemo: boolean;
}

export function Hero({ totalProducts, isOfflineDemo }: HeroProps) {
  return (
    <section
      id="inicio"
      className="relative overflow-hidden border-b border-stone-200/80 bg-gradient-to-br from-hero-from via-surface-canvas to-hero-to"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-7">
          {isOfflineDemo && (
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-brand-primary" aria-hidden="true" />
              Modo sin conexión
            </div>
          )}

          <h1 className="text-3xl font-extrabold tracking-tight text-brand-secondary sm:text-4xl lg:text-5xl">
            Todo para el cuidado de{' '}
            <span className="text-brand-primary">perros y gatos</span>.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
            Descubre los <strong className="font-semibold text-stone-800">{totalProducts} productos</strong>{' '}
            de <strong className="font-semibold text-stone-800">{SITE_CONFIG.brandName}</strong> en
            alimento, descanso, juguetes y bienestar para tu mascota.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#catalogo"
              className="inline-flex items-center justify-center rounded-xl bg-brand-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
            >
              Ver productos
            </a>
            <a
              href="#categorias"
              className="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-brand-secondary transition hover:border-brand-secondary/40 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary focus-visible:ring-offset-2"
            >
              Explorar categorías
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
                  Nuestra tienda
                </p>
                <p className="mt-1 text-lg font-bold text-brand-secondary">
                  Encuentra lo que tu mascota necesita
                </p>
              </div>
              <span className="rounded-xl bg-hero-to p-2.5 text-brand-secondary" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface-canvas p-3.5">
                <dt className="text-xs font-medium text-stone-500">Productos</dt>
                <dd className="mt-1 text-2xl font-extrabold text-brand-primary">{totalProducts}</dd>
              </div>
              <div className="rounded-2xl bg-surface-canvas p-3.5">
                <dt className="text-xs font-medium text-stone-500">Categorías</dt>
                <dd className="mt-1 text-2xl font-extrabold text-brand-secondary">
                  {VISUAL_CATEGORIES.length}
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-xs leading-relaxed text-stone-600">
              Filtra por categoría, mascota, material o precio para encontrar rápidamente el
              producto ideal.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
