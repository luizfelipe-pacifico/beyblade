import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh, MeshToonMaterial, ShaderLib } from 'three';
import { anime, TONS, tomDaLuz } from '../src/render/anime.js';
import { olhada, rostoEm } from '../src/content/expressoes.js';
import { contorno } from '../src/render/personagem-3d.js';

test('the anime shade has three flat tones with thin borders, not a gradient (D-101)', () => {
  const tons = Array.from({ length: 1001 }, (_, i) => tomDaLuz(i / 1000));
  const chapados = tons.filter((v) => [TONS.sombra, TONS.meio, TONS.luz].some((t) => Math.abs(v - t) < 1e-9)).length;
  assert.ok(chapados / tons.length > 0.93, `${chapados} of ${tons.length} flat`);
  assert.ok(tons.every((v, i) => !i || v >= tons[i - 1]), 'the light never goes back');
});

test('the resting face smiles to one side and the eyes glance now and then', () => {
  const [, fora, sobe, , , , torto] = rostoEm('neutro', 0, true);
  assert.ok(fora > 0 && sobe > 0 && torto > 0.03, 'a flat line of a mouth looks bored');
  const t = Array.from({ length: 6000 }, (_, i) => olhada(i / 100));
  const olhando = t.filter(Boolean).length / t.length;
  assert.ok(olhando > 0.05 && olhando < 0.25, `${olhando}`);
  assert.ok(Math.max(...t) > 0.9 && Math.min(...t) < -0.9, 'to both sides');
});

const compilar = (material, tipo) => {
  const shader = { uniforms: {}, vertexShader: ShaderLib[tipo].vertexShader, fragmentShader: ShaderLib[tipo].fragmentShader };
  material.onBeforeCompile(shader, null);
  return shader;
};

test('the shirt inside an open jacket stays one flat color, without blots of shadow', () => {
  const pano = (name) => compilar(anime(new MeshToonMaterial({ name }), { value: null }), 'toon').fragmentShader;
  const luzes = (s) => s.slice(s.indexOf('void main() {'));
  assert.ok(luzes(pano('jaqueta')).includes('#include <lights_fragment_begin>'), 'the jacket still takes the shadow');
  const camiseta = luzes(pano('camiseta'));
  assert.ok(!camiseta.includes('#include <lights_fragment_begin>') && !camiseta.includes('getShadow('), 'no projected shadow on the shirt');
  assert.ok(camiseta.includes('mix(normal, olhar'), 'the waves of the cloth do not break the tone');
  const chave = (name) => anime(new MeshToonMaterial({ name }), { value: null }).customProgramCacheKey();
  assert.notEqual(chave('camiseta'), chave('jaqueta'), 'each one needs its own program');
});

test('a shallow fold of the cheek gets no ink line when the mouth opens', () => {
  const casca = (name) => contorno(new Mesh(new BoxGeometry(), new MeshToonMaterial({ name })), { value: 0.001 }).material;
  assert.ok(compilar(casca('pele'), 'basic').vertexShader.includes('atras.z'), 'the outline of the skin sits back in depth');
  assert.ok(!compilar(casca('jaqueta'), 'basic').vertexShader.includes('atras.z'));
  assert.notEqual(casca('pele').customProgramCacheKey(), casca('jaqueta').customProgramCacheKey());
});

test('the soft shade of the muscles shows on the body and never on the face (D-115)', () => {
  // Regression: skin took 10% of the painted shade everywhere, and the muscles of the bare body were invisible.
  const pele = compilar(anime(new MeshToonMaterial({ name: 'pele' }), { value: null }), 'toon').fragmentShader;
  const [, rosto, corpo] = pele.match(/vColor\.rgb, mix\(([\d.]+), ([\d.]+), smoothstep\(uCabeca/) ?? [];
  assert.ok(Number(rosto) <= 0.1, `face ${rosto}`);
  assert.ok(Number(corpo) >= 0.4, `body ${corpo}`);
});

test('the neck under the chin stays in the shade: the rim light left an orange blot below the ear', () => {
  const pele = new MeshToonMaterial();
  pele.name = 'pele';
  const { fragmentShader } = compilar(anime(pele, { value: null }), 'toon');
  const [recorte, sombra] = [fragmentShader.indexOf('outgoingLight += filete'), fragmentShader.lastIndexOf('sobQueixo)')];
  assert.ok(recorte > 0 && sombra > recorte, 'the shade comes after the rim light, or the light undoes it');
});

test('the hair has flat tones and one shine, with no strands drawn along the lock (D-131)', () => {
  // Regression: strands of noise striped each lock like a watermelon.
  const material = new MeshToonMaterial({ name: 'cabelo' });
  const { fragmentShader } = compilar(anime(material, { value: null }), 'toon');
  assert.ok(fragmentShader.includes('float faixa'), 'the shine stays');
  assert.doesNotMatch(fragmentShader, /ruidoFio|FIOS/);
});

test('no light or shadow falls on the eyes: the fringe turned the white and the iris grey (D-131)', () => {
  const codigo = (name) => compilar(anime(new MeshToonMaterial({ name }), { value: null }), 'toon').fragmentShader;
  for (const n of ['olho_branco', 'olho', 'iris_escura', 'iris_luz', 'sobrancelha']) assert.ok(codigo(n).lastIndexOf('outgoingLight = diffuseColor.rgb;') > codigo(n).indexOf('filete'), n);
  assert.ok(!codigo('pele').includes('outgoingLight = diffuseColor.rgb;'));
});

test('the rim light stays off the shaded side: under the thigh it looked like skin through the trousers (D-131)', () => {
  const { fragmentShader } = compilar(anime(new MeshToonMaterial({ name: 'calca' }), { value: null }), 'toon');
  assert.match(fragmentShader, /float filete = smoothstep\(0\.6, 0\.8, claro\)/);
});
