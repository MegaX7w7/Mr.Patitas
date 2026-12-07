const ENYE_SENTINEL = '\u0001';

export const SPANISH_STOPWORDS = new Set<string>([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'un',
  'una',
  'unos',
  'unas',
  'para',
  'por',
  'con',
  'en',
  'y',
  'o',
  'a',
  'al',
  'su',
  'sus',
]);

const CONTROLLED_TYPO_MAP: Record<string, string> = {
  vienestar: 'bienestar',
  protein: 'proteina',
  antideslisalante: 'antideslizante',
  entirrasguños: 'antirrasguños',
  entirrasgunos: 'antirrasguños',
  antirrasgunos: 'antirrasguños',
  cucho: 'caucho',
  parap: 'para',
  pequena: 'pequeña',
  pequeno: 'pequeño',
  pequenos: 'pequeños',
  pequenas: 'pequeñas',
};

export function normalizeText(input: string): string {
  if (!input) return '';

  const lower = input.toLowerCase().replace(/ñ/g, ENYE_SENTINEL);
  const withoutDiacritics = lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const restoredEnye = withoutDiacritics.replace(new RegExp(ENYE_SENTINEL, 'g'), 'ñ');

  return restoredEnye
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizeSku(input: string): string {
  return input.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function looksLikeSku(input: string): boolean {
  return /^SKU\d{3,}$/.test(normalizeSku(input));
}

export function normalizeToken(token: string): string {
  const clean = normalizeText(token);
  return CONTROLLED_TYPO_MAP[clean] ?? clean;
}

export function expandDomainAliases(token: string): string[] {
  const aliases = new Set<string>([token]);

  if (token === 'perro' || token === 'perros') {
    aliases.add('perro');
    aliases.add('perros');
  } else if (token === 'gato' || token === 'gatos') {
    aliases.add('gato');
    aliases.add('gatos');
  } else if (token === 'pequeña' || token === 'pequeño' || token === 'pequeños' || token === 'pequeñas') {
    aliases.add('pequeña');
    aliases.add('pequeño');
    aliases.add('pequeños');
  } else if (token === 'grande' || token === 'grandes') {
    aliases.add('grande');
    aliases.add('grandes');
  } else if (token === 'juguete' || token === 'juguetes') {
    aliases.add('juguete');
    aliases.add('juguetes');
  } else if (token === 'cama' || token === 'camas') {
    aliases.add('cama');
    aliases.add('camas');
  } else if (token === 'rascador' || token === 'rascadores') {
    aliases.add('rascador');
    aliases.add('rascadores');
  } else if (token === 'galleta' || token === 'galletas') {
    aliases.add('galleta');
    aliases.add('galletas');
  } else if (token === 'bocadillo' || token === 'bocadillos') {
    aliases.add('bocadillo');
    aliases.add('bocadillos');
  } else if (token === 'alimento' || token === 'alimentos') {
    aliases.add('alimento');
    aliases.add('alimentos');
  } else if (token === 'gym' || token === 'gimnasio') {
    aliases.add('gym');
    aliases.add('gimnasio');
  } else if (token === 'comedor' || token === 'comedero') {
    aliases.add('comedor');
    aliases.add('comedero');
  } else if (token === 'vienestar') {
    aliases.add('bienestar');
  }

  return Array.from(aliases);
}

export function tokenize(input: string, options?: { removeStopwords?: boolean }): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];

  const rawParts = normalized.split(' ');
  const tokens: string[] = [];
  const removeStopwords = options?.removeStopwords ?? true;

  for (let i = 0; i < rawParts.length; i += 1) {
    const part = normalizeToken(rawParts[i]);
    if (!part) continue;

    const nextPart = i + 1 < rawParts.length ? normalizeToken(rawParts[i + 1]) : '';
    const isNumberUnitPair = /^\d+$/.test(part) && /^(g|gr|kg|cm|mm|ml|l)$/.test(nextPart);

    if (isNumberUnitPair) {
      tokens.push(`${part}${nextPart}`);
      tokens.push(part);
      continue;
    }

    const isPrecededByNumber =
      i > 0 && /^\d+$/.test(rawParts[i - 1]) && /^(g|gr|kg|cm|mm|ml|l)$/.test(part);
    if (isPrecededByNumber) {
      continue;
    }

    if (removeStopwords && SPANISH_STOPWORDS.has(part)) {
      continue;
    }

    if (part.length === 1 && !/^\d$/.test(part)) {
      continue;
    }

    tokens.push(part);
  }

  if (tokens.length === 0 && rawParts.length > 0) {
    return rawParts.map(normalizeToken).filter(Boolean);
  }

  return Array.from(new Set(tokens));
}
