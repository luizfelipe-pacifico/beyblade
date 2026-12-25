// Versão surrada (derrota): poeira, manchas e rasgos pintados sobre qualquer roupa, sem outra textura nem outro modelo.
// O desenho sai da posição no corpo em repouso, então acompanha a animação sem escorregar.
import { Vector3 } from 'three';

const PANO = new Set(['jaqueta', 'painel', 'calca', 'legging', 'camiseta', 'manga', 'faixa', 'cachecol', 'cinto', 'luva', 'bone', 'bone_tras', 'testeira']);
const PELE = new Set(['pele', 'pele_sombra', 'palpebra']);
const RESTO = new Set(['tenis', 'sola', 'bico', 'cabelo', 'cabelo_tras']);
const POEIRA = new Vector3(0.2, 0.15, 0.105); // marrom, em luz linear
const CARNE = new Vector3(0.4, 0.2, 0.13);

const RUIDO = `
varying vec3 vCorpo;
uniform float uSurrado;
float acaso(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 u = vec2(0.0, 1.0);
  return mix(mix(mix(acaso(i), acaso(i + u.yxx), f.x), mix(acaso(i + u.xyx), acaso(i + u.yyx), f.x), f.y),
             mix(mix(acaso(i + u.xxy), acaso(i + u.yxy), f.x), mix(acaso(i + u.xyy), acaso(i + u.yyy), f.x), f.y), f.z);
}`;

// `nivel`: { value: 0 a 1 }, o mesmo objeto para todas as peças do personagem.
export function sujar(material, nivel) {
  const pano = PANO.has(material.name);
  const pele = PELE.has(material.name);
  if (!pano && !pele && !RESTO.has(material.name)) return material;
  const forca = pano ? 0.8 : pele ? 0.38 : 0.55;
  material.customProgramCacheKey = () => `surrado-${pano}-${forca}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSurrado: nivel, uPoeira: { value: POEIRA }, uCarne: { value: CARNE } });
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vCorpo;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCorpo = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${RUIDO}\nuniform vec3 uPoeira;\nuniform vec3 uCarne;\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if (uSurrado > 0.001) {
  float mancha = ruido(vCorpo * 9.0) * 0.65 + ruido(vCorpo * 31.0) * 0.35;
  float grao = ruido(vCorpo * 140.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, uPoeira, uSurrado * ${forca.toFixed(2)} * smoothstep(0.42, 0.75, mancha + 0.12 * grao));
  ${pano ? `// Rasgos: riscos finos na diagonal, com a pele no meio e a borda escura do pano desfiado.
  vec3 r = vec3(vCorpo.x + vCorpo.y * 0.8, vCorpo.y - vCorpo.x * 0.8, vCorpo.z) * vec3(62.0, 13.0, 30.0);
  float rasgo = ruido(r) * step(0.56, ruido(vCorpo * 6.0 + 7.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.3, uSurrado * smoothstep(0.7, 0.76, rasgo));
  diffuseColor.rgb = mix(diffuseColor.rgb, uCarne, uSurrado * smoothstep(0.8, 0.84, rasgo));` : ''}
}`);
  };
  return material;
}
