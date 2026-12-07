import type { ProductSpecies } from '../types/product';

export function formatCop(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  const formatted = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$ ${formatted} COP`;
}

export function formatSpeciesLabel(species: ProductSpecies): string {
  switch (species) {
    case 'DOG':
      return 'Perro';
    case 'CAT':
      return 'Gato';
    case 'BOTH':
      return 'Perros y gatos';
    case 'UNSPECIFIED':
      return 'Sin especificar';
  }
}

export function getSpeciesBadgeClass(species: ProductSpecies): string {
  switch (species) {
    case 'DOG':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    case 'CAT':
      return 'bg-teal-100 text-teal-900 border-teal-200';
    case 'BOTH':
      return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    case 'UNSPECIFIED':
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}
