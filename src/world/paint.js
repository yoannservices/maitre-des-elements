/* Style simple : couleurs unies, lumière en deux tons, rendu direct sans passe finale. */
import * as THREE from 'three';
const C = THREE.ShaderChunk;
C.lights_lambert_pars_fragment = C.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
  'float qNL = dot( geometryNormal, directLight.direction ); float dotNL = smoothstep( -0.02, 0.06, qNL ) * 0.58 + smoothstep( 0.5, 0.58, qNL ) * 0.36;');
