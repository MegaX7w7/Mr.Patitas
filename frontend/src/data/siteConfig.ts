import type { NavLinkItem } from '../types/product';

export const SITE_CONFIG = {
  brandName: 'Mr. Patitas',
  tagline: 'Tienda para perros y gatos',
  academicFooterNote:
    'Mr. Patitas — Todo para el cuidado, bienestar y diversión de perros y gatos.',
} as const;

export const NAV_LINKS: NavLinkItem[] = [
  { href: '#inicio', label: 'Inicio' },
  { href: '#categorias', label: 'Categorías' },
  { href: '#catalogo', label: 'Productos' },
];
