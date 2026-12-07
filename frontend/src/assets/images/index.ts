import alimentoGato from './alimento-gato.svg';
import sku001Img from './products/SKU001_alimento_alto_proteina_razas_grandes.png';
import sku002Img from './products/SKU002_gimnasio_dos_niveles_mascotas.png';
import sku003Img from './products/SKU003_rascador_desestresante_pino_fique.png';
import sku004Img from './products/SKU004_cama_perros_gatos_terciopelo.png';
import sku005Img from './products/SKU005_rampa_perros_pequenos_cuatro_alturas.png';
import sku006Img from './products/SKU006_cama_perros_gatos_espuma.png';
import sku007Img from './products/SKU007_plato_acero_inoxidable_antideslizante.png';
import sku008Img from './products/SKU008_cama_memory_foam_antirasgunos.png';
import sku009Img from './products/SKU009_rascador_gatos_fique_carton.png';
import sku010Img from './products/SKU010_cama_perro_raza_grande.png';
import sku011Img from './products/SKU011_cama_perros_gatos_guata_alta_densidad.png';
import sku012Img from './products/SKU012_cama_perro_raza_pequena.png';
import sku013Img from './products/SKU013_hueso_caucho_perros.png';
import sku014Img from './products/SKU014_embutido_perros_500g.png';
import sku015Img from './products/SKU015_comedor_gatos_dos_puestos.png';
import sku016Img from './products/SKU016_juguete_caucho_masaje_encias.png';
import sku017Img from './products/SKU017_pelota_caucho_lazo_perros.png';
import sku018Img from './products/SKU018_juguete_gatos_plumas_naturales.png';
import sku019Img from './products/SKU019_bocadillos_perros_gatos_probioticos.png';
import sku020Img from './products/SKU020_galletas_salmon_cuidado_dental.png';

export const PRODUCT_IMAGES_BY_SKU: Record<string, string> = {
  SKU001: sku001Img,
  SKU002: sku002Img,
  SKU003: sku003Img,
  SKU004: sku004Img,
  SKU005: sku005Img,
  SKU006: sku006Img,
  SKU007: sku007Img,
  SKU008: sku008Img,
  SKU009: sku009Img,
  SKU010: sku010Img,
  SKU011: sku011Img,
  SKU012: sku012Img,
  SKU013: sku013Img,
  SKU014: sku014Img,
  SKU015: sku015Img,
  SKU016: sku016Img,
  SKU017: sku017Img,
  SKU018: sku018Img,
  SKU019: sku019Img,
  SKU020: sku020Img,
};

export const PRODUCT_IMAGES: Record<string, string> = {
  alimentoRazasGrandes: PRODUCT_IMAGES_BY_SKU.SKU001,
  gimnasioMascotas: PRODUCT_IMAGES_BY_SKU.SKU002,
  rascadorDesestresante: PRODUCT_IMAGES_BY_SKU.SKU003,
  camaTerciopelo: PRODUCT_IMAGES_BY_SKU.SKU004,
  rampaPerros: PRODUCT_IMAGES_BY_SKU.SKU005,
  camaEspuma: PRODUCT_IMAGES_BY_SKU.SKU006,
  platoAcero: PRODUCT_IMAGES_BY_SKU.SKU007,
  camaMemoryFoam: PRODUCT_IMAGES_BY_SKU.SKU008,
  rascadorGato: PRODUCT_IMAGES_BY_SKU.SKU009,
  camaRazaGrande: PRODUCT_IMAGES_BY_SKU.SKU010,
  camaAltaDensidad: PRODUCT_IMAGES_BY_SKU.SKU011,
  camaRazaPequena: PRODUCT_IMAGES_BY_SKU.SKU012,
  huesoCaucho: PRODUCT_IMAGES_BY_SKU.SKU013,
  embutidoPerro: PRODUCT_IMAGES_BY_SKU.SKU014,
  comederoDobleGato: PRODUCT_IMAGES_BY_SKU.SKU015,
  jugueteAntiestres: PRODUCT_IMAGES_BY_SKU.SKU016,
  pelotaCauchoLazo: PRODUCT_IMAGES_BY_SKU.SKU017,
  juguetePlumasGato: PRODUCT_IMAGES_BY_SKU.SKU018,
  bocadillosMascotas: PRODUCT_IMAGES_BY_SKU.SKU019,
  galletasSalmon: PRODUCT_IMAGES_BY_SKU.SKU020,
  alimentoGato,
};

export function resolveProductImage(imageKey: string, sku?: string): string {
  const normalizedSku = sku?.trim().toUpperCase();
  if (normalizedSku && PRODUCT_IMAGES_BY_SKU[normalizedSku]) {
    return PRODUCT_IMAGES_BY_SKU[normalizedSku];
  }
  return PRODUCT_IMAGES[imageKey] ?? alimentoGato;
}
