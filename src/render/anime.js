// Sombreado de anime do personagem 3D (D-101): três tons com borda firme, trama do pano só no canto do olhar,
// faixa de brilho no cabelo e luz de recorte pintada na silhueta. Plástico e metal seguem com material físico.
import { DataTexture, LinearFilter, RedFormat, ShaderChunk } from 'three';

// Quanto da luz cada parte recebe: sombra, meio-tom estreito e luz cheia.
export const TONS = { sombra: 0.2, meio: 0.66, luz: 1, vira: 0.5, cheio: 0.6 };
const borda = 0.012; // largura da passagem entre dois tons: sem serrilhado e sem degradê

export function tomDaLuz(x, { sombra, meio, luz, vira, cheio } = TONS) {
  const passo = (a) => { const k = Math.max(0, Math.min(1, (x - a + borda) / (2 * borda))); return k * k * (3 - 2 * k); };
  return sombra + (meio - sombra) * passo(vira) + (luz - meio) * passo(cheio);
}

export function rampa(n = 256) {
  const mapa = new DataTexture(Uint8Array.from({ length: n }, (_, i) => Math.round(255 * tomDaLuz(i / (n - 1)))), n, 1, RedFormat);
  mapa.minFilter = mapa.magFilter = LinearFilter;
  mapa.needsUpdate = true;
  return mapa;
}

const CABELO = new Set(['cabelo', 'cabelo_tras']);
// Pele e cabelo da cabeça tomam a luz de uma forma redonda: cada plano do rosto fazia a própria mancha.
const REDONDO = { pele: 0.85, pele_sombra: 0.85, palpebra: 0.85, cabelo: 0.4, cabelo_tras: 0.4 };

// O olho e a sobrancelha são desenho: cor chapada, sem luz nem sombra. Com elas, a franja e o rosto escureciam o branco e a íris (D-131).
const OLHO = new Set(['olho_branco', 'olho_sombra', 'olho', 'iris_escura', 'iris_luz', 'sobrancelha']);

// Brilho firme de cada pano, para malha, legging e borracha não parecerem o mesmo plástico: [força, abertura].
const BRILHO = { legging: [0.16, 0.93], tenis: [0.2, 0.95], sola: [0.3, 0.96], luva: [0.12, 0.94], bico: [0.3, 0.96], cinto: [0.2, 0.95] };
// A franja projetava manchas soltas embaixo dos olhos: dentro da cabeça a pele não recebe sombra projetada.
const SEM_SOMBRA = ShaderChunk.lights_fragment_begin.replace(/\? (getShadow\(.*\)) : 1\.0;/g, '? mix(1.0, $1, foraDaCabeca) : 1.0;');

// Camiseta dentro da jaqueta aberta: a sombra do cabelo e cada onda do pano viravam manchas e listras. No anime ela é
// chapada: não recebe sombra projetada e a normal se inclina para quem olha.
const CHAPADO = new Set(['camiseta']);
const SEM_PROJETADA = ShaderChunk.lights_fragment_begin.replace(/\? (getShadow\(.*\)) : 1\.0;/g, '? 1.0 : 1.0;');

// `cabeca`: { value: Vector4 } com o centro da cabeça no espaço da câmera e o raio, o mesmo para todas as peças.
export function anime(material, cabeca) {
  const cabelo = CABELO.has(material.name);
  const redondo = REDONDO[material.name] ?? 0;
  const chapado = CHAPADO.has(material.name);
  const brilho = BRILHO[material.name];
  const olho = OLHO.has(material.name);
  const antes = material.onBeforeCompile;
  const chave = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `anime-${olho}-${chapado}-${cabelo}-${redondo}-${brilho}-${chave}`;
  material.onBeforeCompile = (shader, renderer) => {
    antes.call(material, shader, renderer);
    shader.uniforms.uCabeca = cabeca;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec4 uCabeca;\nvoid main() {')
      .replace('#include <lights_fragment_begin>', redondo && !cabelo ? SEM_SOMBRA : chapado ? SEM_PROJETADA : '#include <lights_fragment_begin>')
      // Longe da borda a trama vira cor chapada: o mapa é lido bem mais borrado.
      .replace('#include <map_fragment>', `#ifdef USE_MAP\ndiffuseColor *= texture2D(map, vMapUv, ${cabelo ? '9.0' : redondo ? '8.0' : '6.0'});\n#endif`)
      // A oclusão pintada nos vértices entra pela metade (menos ainda na pele): inteira, sujava os tons chapados.
      // Fora da cabeça a pele mostra mais: é ali que ficam as sombras suaves dos músculos (D-115).
      .replace('#include <color_fragment>', `#ifdef USE_COLOR\ndiffuseColor.rgb *= mix(vec3(1.0), vColor.rgb, ${redondo && !cabelo ? 'mix(0.1, 0.8, smoothstep(uCabeca.w, uCabeca.w * 1.35, length(vViewPosition + uCabeca.xyz)))' : '0.2'});\n#endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 olhar = normalize(vViewPosition);
float beira = 1.0 - clamp(dot(nonPerturbedNormal, olhar), 0.0, 1.0);
normal = normalize(mix(nonPerturbedNormal, normal, mix(${cabelo ? '0.1, 0.3' : '0.0, 0.25'}, beira * beira)));
${chapado ? 'normal = normalize(mix(normal, olhar, 0.55));' : ''}
${redondo ? `vec3 raioCabeca = -vViewPosition - uCabeca.xyz;
float foraDaCabeca = smoothstep(uCabeca.w * 1.0, uCabeca.w * 1.35, length(raioCabeca));
normal = normalize(mix(normal, normalize(raioCabeca), ${redondo.toFixed(2)} * (1.0 - foraDaCabeca)));` : ''}`)
      .replace('#include <opaque_fragment>', `
${cabelo ? `// Mecha lisa, em tons chapados, com um brilho só: os fios riscavam o cabelo como casca de melancia (D-131).
float faixa = dot(nonPerturbedNormal, normalize(olhar + vec3(-0.25, 0.75, 0.0)));
outgoingLight += diffuseColor.rgb * 0.6 * smoothstep(0.955, 0.965, faixa);` : ''}
${brilho ? `outgoingLight += ${brilho[0].toFixed(2)} * smoothstep(${brilho[1]}, ${brilho[1] + 0.008}, dot(nonPerturbedNormal, normalize(olhar + vec3(-0.55, 0.6, 0.3))));` : ''}
${redondo && !cabelo ? '// Sombra de pele do anime: quente e clara, nunca cinza.\noutgoingLight = max(outgoingLight, diffuseColor.rgb * vec3(0.74, 0.55, 0.45));' : ''}
// Só onde já chega luz: na sombra, sob a coxa e entre as pernas, o filete parecia pele aparecendo pela calça.
float claro = dot(outgoingLight, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.001);
float filete = smoothstep(0.6, 0.8, claro) * smoothstep(0.62, 0.7, beira) * smoothstep(-0.2, 0.5, nonPerturbedNormal.y + abs(nonPerturbedNormal.x) * 0.6);
outgoingLight += filete * (diffuseColor.rgb * ${cabelo ? '1.4 + 0.012' : '0.5 + 0.06'}) * (nonPerturbedNormal.x < 0.0 ? vec3(0.75, 0.95, 1.1) : vec3(1.25, 0.95, 0.65));
${redondo && !cabelo ? '// Debaixo do queixo é sempre sombra: a luz passava pela junta do pescoço e deixava uma mancha clara.\nvec3 cima = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);\nvec3 daCabeca = -vViewPosition - uCabeca.xyz;\nfloat desce = -dot(daCabeca, cima) / uCabeca.w;\nfloat longe = length(daCabeca + cima * desce * uCabeca.w) / uCabeca.w;\nfloat sobQueixo = max(smoothstep(0.7, 0.85, desce), smoothstep(0.42, 0.5, desce) * (1.0 - smoothstep(0.4, 0.48, longe))) * (1.0 - smoothstep(1.05, 1.25, desce)) * (1.0 - smoothstep(0.5, 0.6, longe));\noutgoingLight = mix(outgoingLight, min(outgoingLight, diffuseColor.rgb * vec3(0.8, 0.62, 0.52)), sobQueixo);' : ''}
${olho ? 'outgoingLight = diffuseColor.rgb;' : ''}
#include <opaque_fragment>`);
  };
  return material;
}
