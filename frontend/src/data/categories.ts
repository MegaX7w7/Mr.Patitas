import type { VisualCategory } from '../types/product';

export const VISUAL_CATEGORIES: VisualCategory[] = [
  {
    name: 'ALIMENTO',
    label: 'Alimento',
    description: 'Alimentos altos en proteína, embutidos, bocadillos y galletas.',
    icon: 'bowl',
    accentClass: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  {
    name: 'BIENESTAR',
    label: 'Bienestar',
    description: 'Gimnasios, rampas, platos antideslizantes, rascadores y comederos.',
    icon: 'wellness',
    accentClass: 'bg-teal-100 text-teal-900 border-teal-200',
  },
  {
    name: 'JUGUETES',
    label: 'Juguetes',
    description: 'Rascadores, huesos, pelotas en caucho y juguetes interactivos.',
    icon: 'toy',
    accentClass: 'bg-orange-100 text-orange-900 border-orange-200',
  },
  {
    name: 'DESCANSO',
    label: 'Descanso',
    description: 'Camas en terciopelo, espuma, memory foam y telas antirrasguños.',
    icon: 'bed',
    accentClass: 'bg-stone-200 text-stone-900 border-stone-300',
  },
];
