import alimentoGato from './alimento-gato.svg';
import camaPerro from './cama-perro.svg';
import cepilloGato from './cepillo-gato.svg';
import comederoDoble from './comedero-doble.svg';
import correaPerro from './correa-perro.svg';
import embutido from './embutido.svg';
import galletasSalmon from './galletas-salmon.svg';
import gimnasio from './gimnasio.svg';
import huesoCaucho from './hueso-caucho.svg';
import jugueteAntiestres from './juguete-antiestres.svg';
import pelotaLazo from './pelota-lazo.svg';
import platoAcero from './plato-acero.svg';
import plumasGato from './plumas-gato.svg';
import rampa from './rampa.svg';
import rascadorGato from './rascador-gato.svg';
import snacksPerro from './snacks-perro.svg';

export const PRODUCT_IMAGES: Record<string, string> = {
  alimentoRazasGrandes: alimentoGato,
  gimnasioMascotas: gimnasio,
  rascadorDesestresante: rascadorGato,
  camaTerciopelo: camaPerro,
  rampaPerros: rampa,
  camaEspuma: camaPerro,
  platoAcero,
  camaMemoryFoam: camaPerro,
  rascadorGato,
  camaRazaGrande: camaPerro,
  camaAltaDensidad: camaPerro,
  camaRazaPequena: camaPerro,
  huesoCaucho,
  embutidoPerro: embutido,
  comederoDobleGato: comederoDoble,
  jugueteAntiestres,
  pelotaCauchoLazo: pelotaLazo,
  juguetePlumasGato: plumasGato,
  bocadillosMascotas: snacksPerro,
  galletasSalmon,
  alimentoGato,
  snacksPerro,
  correaPerro,
  camaPerro,
  cepilloGato,
};

export function resolveProductImage(imageKey: string): string {
  return PRODUCT_IMAGES[imageKey] ?? alimentoGato;
}
