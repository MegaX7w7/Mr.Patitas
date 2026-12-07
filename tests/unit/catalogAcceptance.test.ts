import { describe, expect, it } from 'vitest';
import {
  PRODUCT_IMAGES_BY_SKU,
  resolveProductImage,
} from '../../frontend/src/assets/images';
import { CATALOG_PRODUCTS } from '../../frontend/src/data/catalogProducts';
import { SearchService } from '../../frontend/src/search/SearchService';
import {
  computeCartTotal,
  validateRequestedQuantity,
} from '../../frontend/src/services/cartService';
import { buildServerSearchParams } from '../../frontend/src/services/catalogService';

describe('Catálogo reconciliado con PRODUCTOS.xlsx y pruebas obligatorias de búsqueda', () => {
  const service = new SearchService(CATALOG_PRODUCTS);

  it('valida integridad exacta de los 20 SKU (SKU001–SKU020), categorías, precios y stock', () => {
    expect(CATALOG_PRODUCTS).toHaveLength(20);

    const skus = CATALOG_PRODUCTS.map((p) => p.sku);
    expect(new Set(skus).size).toBe(20);
    expect(skus[0]).toBe('SKU001');
    expect(skus[19]).toBe('SKU020');

    const byCategory = CATALOG_PRODUCTS.reduce<Record<string, number>>((acc, p) => {
      acc[p.category] = (acc[p.category] ?? 0) + 1;
      return acc;
    }, {});

    expect(byCategory).toEqual({
      ALIMENTO: 4,
      BIENESTAR: 5,
      JUGUETES: 5,
      DESCANSO: 6,
    });

    const prices = CATALOG_PRODUCTS.map((p) => p.priceCop);
    expect(Math.min(...prices)).toBe(5000);
    expect(Math.max(...prices)).toBe(175000);

    for (const p of CATALOG_PRODUCTS) {
      expect(Number.isInteger(p.priceCop)).toBe(true);
      expect(p.priceCop).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(p.stock)).toBe(true);
      expect(p.stock).toBeGreaterThanOrEqual(0);
    }

    const bienestarItems = CATALOG_PRODUCTS.filter((p) => p.category === 'BIENESTAR');
    expect(bienestarItems.every((p) => p.categorySource === 'VIENESTAR')).toBe(true);
  });

  it('SKU009 -> lookup directo y exacto por SKU', () => {
    const res = service.search('SKU009');
    expect(res.appliedPolicy).toBe('SKU_DIRECT');
    expect(res.items.map((i) => i.product.sku)).toEqual(['SKU009']);
  });

  it('rascador -> devuelve SKU003 y SKU009 sin perder SKU003 (especie UNSPECIFIED)', () => {
    const res = service.search('rascador');
    const skus = res.items.map((i) => i.product.sku).sort();
    expect(skus).toEqual(['SKU003', 'SKU009']);
  });

  it('fique -> devuelve SKU002, SKU003 y SKU009', () => {
    const res = service.search('fique');
    const skus = res.items.map((i) => i.product.sku).sort();
    expect(skus).toEqual(['SKU002', 'SKU003', 'SKU009']);
  });

  it('memory foam -> devuelve SKU008', () => {
    const res = service.search('memory foam');
    expect(res.items.map((i) => i.product.sku)).toEqual(['SKU008']);
  });

  it('perros pequeños (AND) y perros raza pequeña (AND/OR) reflejan fielmente el texto de PRODUCTOS.xlsx', () => {
    const smallDogsAnd = service.search('perros pequeños', { queryTokenPolicy: 'AND' });
    expect(smallDogsAnd.items.map((i) => i.product.sku).sort()).toEqual(['SKU005', 'SKU012']);

    const razaPequenaAnd = service.search('perros raza pequeña', { queryTokenPolicy: 'AND' });
    expect(razaPequenaAnd.items.map((i) => i.product.sku)).toEqual(['SKU012']);

    const razaPequenaOr = service.search('perros raza pequeña', { queryTokenPolicy: 'OR' });
    const orSkus = razaPequenaOr.items.map((i) => i.product.sku);
    expect(orSkus[0]).toBe('SKU012');
    expect(orSkus).toContain('SKU005');
  });

  it('antirrasguños -> devuelve SKU008, SKU010 (fuente ENTIRRASGUÑOS) y SKU011', () => {
    const res = service.search('antirrasguños');
    const skus = res.items.map((i) => i.product.sku).sort();
    expect(skus).toEqual(['SKU008', 'SKU010', 'SKU011']);
  });

  it('acero inoxidable -> AND devuelve SKU007; OR devuelve SKU007 arriba y SKU015 (solo acero)', () => {
    const andRes = service.search('acero inoxidable', { queryTokenPolicy: 'AND' });
    expect(andRes.items.map((i) => i.product.sku)).toEqual(['SKU007']);

    const orRes = service.search('acero inoxidable', { queryTokenPolicy: 'OR' });
    expect(orRes.items.map((i) => i.product.sku)).toEqual(['SKU007', 'SKU015']);
  });

  it('gatos -> solo devuelve productos cuya descripción menciona gatos (excluye UNSPECIFIED)', () => {
    const res = service.search('gatos');
    const skus = res.items.map((i) => i.product.sku).sort();
    expect(skus).toEqual([
      'SKU004',
      'SKU006',
      'SKU009',
      'SKU011',
      'SKU015',
      'SKU018',
      'SKU019',
      'SKU020',
    ]);
    expect(skus).not.toContain('SKU002');
    expect(skus).not.toContain('SKU003');
  });

  it('caucho -> devuelve SKU013, SKU016 y SKU017 (fuente CUCHO)', () => {
    const res = service.search('caucho');
    const skus = res.items.map((i) => i.product.sku).sort();
    expect(skus).toEqual(['SKU013', 'SKU016', 'SKU017']);
  });

  it('materiales y atributos verificados de PRODUCTOS.xlsx: 500 g, 14 cm, MDF, guata, super nylon, probióticos', () => {
    expect(service.search('500 g').items.map((i) => i.product.sku)).toEqual(['SKU014']);
    expect(service.search('14 cm').items.map((i) => i.product.sku)).toEqual(['SKU007']);
    expect(service.search('MDF').items.map((i) => i.product.sku)).toEqual(['SKU009']);
    expect(service.search('guata').items.map((i) => i.product.sku).sort()).toEqual([
      'SKU002',
      'SKU004',
      'SKU011',
      'SKU012',
    ]);
    expect(service.search('super nylon').items.map((i) => i.product.sku)).toEqual(['SKU012']);
    expect(service.search('probióticos').items.map((i) => i.product.sku)).toEqual(['SKU019']);
  });

  it('filtro categoría DESCANSO -> devuelve SKU004, SKU006, SKU008, SKU010, SKU011 y SKU012', () => {
    const res = service.search('', { categories: ['DESCANSO'] });
    const skus = res.items.map((i) => i.product.sku).sort();
    expect(skus).toEqual(['SKU004', 'SKU006', 'SKU008', 'SKU010', 'SKU011', 'SKU012']);
  });

  it('combinación de rango de precio COP y disponibilidad', () => {
    const res = service.search('', {
      categories: ['DESCANSO'],
      minPriceCop: 100000,
      maxPriceCop: 160000,
      inStockOnly: true,
    });
    const skus = res.items.map((i) => i.product.sku).sort();
    expect(skus).toEqual(['SKU008', 'SKU010', 'SKU011']);
  });

  it('buildServerSearchParams coincide exactamente con el contrato RPC public.search_products_server', () => {
    const params = buildServerSearchParams(
      ' acero inoxidable ',
      {
        categories: ['BIENESTAR'],
        species: ['DOG'],
        minPriceCop: 10000,
        maxPriceCop: 80000,
        inStockOnly: true,
      },
      { page: 2, pageSize: 24 },
    );

    expect(params).toEqual({
      p_query: 'acero inoxidable',
      p_category: 'BIENESTAR',
      p_species: 'DOG',
      p_min_price: 10000,
      p_max_price: 80000,
      p_in_stock_only: true,
      p_limit: 24,
      p_offset: 24,
    });
  });

  it('validación de cantidades, stock y cálculo de total del carrito (RN03–RN06)', () => {
    expect(validateRequestedQuantity(0, 10)).not.toBeNull();
    expect(validateRequestedQuantity(-2, 10)).not.toBeNull();
    expect(validateRequestedQuantity(1.5, 10)).not.toBeNull();
    expect(validateRequestedQuantity(15, 10)).not.toBeNull();
    expect(validateRequestedQuantity(3, 10)).toBeNull();

    const p1 = CATALOG_PRODUCTS[0];
    const p20 = CATALOG_PRODUCTS[19];
    const total = computeCartTotal([
      { id: 'c1', productId: p1.id, quantity: 2, product: p1, subtotalCop: 49000 },
      { id: 'c2', productId: p20.id, quantity: 3, product: p20, subtotalCop: 15000 },
    ]);
    expect(total).toBe(64000);
  });

  it('asocia exactamente 1 imagen única por SKU (SKU001–SKU020) y marca los 4 casos ilustrativos', () => {
    const skuKeys = Object.keys(PRODUCT_IMAGES_BY_SKU).sort();
    expect(skuKeys).toHaveLength(20);

    const resolvedAssets = new Set<string>();
    const illustrativeSkus: string[] = [];

    for (const product of CATALOG_PRODUCTS) {
      const bySku = PRODUCT_IMAGES_BY_SKU[product.sku];
      expect(bySku).toBeTruthy();
      expect(resolveProductImage(product.imageKey, product.sku)).toBe(bySku);
      expect(resolveProductImage(product.imageKey)).toBe(bySku);
      resolvedAssets.add(bySku);
      if (product.imageIsIllustrative) {
        illustrativeSkus.push(product.sku);
      }
    }

    expect(resolvedAssets.size).toBe(20);
    expect(illustrativeSkus.sort()).toEqual(['SKU007', 'SKU008', 'SKU019', 'SKU020']);
  });
});
