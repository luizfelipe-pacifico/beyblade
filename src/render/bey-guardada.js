// Bey guardada de quem não tem bolsa no braço (D-103): os clipes a levam junto do osso da bolsa até a outra
// mão buscá-la. Sem a bolsa desenhada ela ficaria solta no braço, então some enquanto está lá.
import { Vector3 } from 'three';

const PERTO = 0.09; // metros entre a bey e a tampa enquanto está guardada
const a = new Vector3();
const b = new Vector3();

export function semBolsa(modelo) {
  let bolsa = false;
  modelo.traverse((o) => { if (o.isMesh && [o.material].flat().some((m) => m.name === 'estojo')) bolsa = true; });
  return !bolsa;
}

export function guardarBey(modelo) {
  const bey = modelo.getObjectByName('bey');
  const tampa = modelo.getObjectByName('estojo_tampa');
  if (!bey || !tampa) return;
  const guardada = bey.getWorldPosition(a).distanceTo(tampa.getWorldPosition(b)) < PERTO;
  bey.scale.setScalar(guardada ? 1e-4 : 1);
}
