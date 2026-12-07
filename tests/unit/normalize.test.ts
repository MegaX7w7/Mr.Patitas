import { describe, expect, it } from 'vitest';
import {
  looksLikeSku,
  normalizeSku,
  normalizeText,
  normalizeToken,
  tokenize,
} from '../../frontend/src/search/normalize';

describe('normalize — normalización en español, ñ y SKU', () => {
  it('elimina tildes pero preserva explícitamente la letra ñ', () => {
    expect(normalizeText('Antirrasguños para perros de raza pequeña')).toBe(
      'antirrasguños para perros de raza pequeña',
    );
    expect(normalizeText('Salmón y proteína — ¡Anti-estrés!')).toBe(
      'salmon y proteina anti estres',
    );
  });

  it('corrige errores ortográficos controlados como VIENESTAR y formas sin ñ', () => {
    expect(normalizeToken('VIENESTAR')).toBe('bienestar');
    expect(normalizeToken('antirrasgunos')).toBe('antirrasguños');
    expect(normalizeToken('pequena')).toBe('pequeña');
  });

  it('normaliza y detecta SKUs preservando ceros a la izquierda', () => {
    expect(normalizeSku(' sku-009 ')).toBe('SKU009');
    expect(looksLikeSku('sku001')).toBe(true);
    expect(looksLikeSku('SKU020')).toBe(true);
    expect(looksLikeSku('rascador')).toBe(false);
  });

  it('tokeniza eliminando stopwords y conservando unidades como 500 g', () => {
    expect(tokenize('Embutido para perros de 500 g')).toEqual([
      'embutido',
      'perros',
      '500g',
      '500',
    ]);
    expect(tokenize('Cama de espuma y piel de durazno')).toEqual([
      'cama',
      'espuma',
      'piel',
      'durazno',
    ]);
  });
});
