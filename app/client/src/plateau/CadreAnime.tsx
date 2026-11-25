// Cadre à volutes animé en direct (WebGL), repris de docs/da/animations/genie/cadre-anime.html : chaque pixel de
// l'image est déplacé par un champ de « remous » (rotationnel d'une somme de sinus). Les fréquences temporelles sont
// entières : la boucle revient exactement à son point de départ. Bien plus léger qu'une vidéo (seulement l'image).
// Sans WebGL : l'image fixe.
import { useEffect, useRef, useState, type CSSProperties } from 'react';

const VS = `attribute vec2 p; varying vec2 uv;
void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;

const FS = `precision highp float;
varying vec2 uv;
uniform sampler2D img;
uniform float t;        // phase 0..2π
uniform float amp;      // amplitude, en pixels de l'image d'origine
uniform float freq;     // taille des remous
uniform vec2 taille;    // taille de l'image d'origine
vec2 remous(vec2 q){
  vec2 v = vec2(0.);
  vec2 k1 = vec2( 1.0,  0.6)*freq; float c1 = cos(dot(k1,q) + 1.*t + 0.3);
  vec2 k2 = vec2(-0.7,  1.1)*freq; float c2 = cos(dot(k2,q) - 1.*t + 1.7);
  vec2 k3 = vec2( 1.6, -1.3)*freq; float c3 = cos(dot(k3,q) + 2.*t + 4.1);
  vec2 k4 = vec2( 0.4,  2.1)*freq; float c4 = cos(dot(k4,q) - 2.*t + 2.6);
  v += vec2( k1.y, -k1.x) * c1 * 1.0;
  v += vec2( k2.y, -k2.x) * c2 * 0.9;
  v += vec2( k3.y, -k3.x) * c3 * 0.45;
  v += vec2( k4.y, -k4.x) * c4 * 0.4;
  return v / freq;
}
void main(){
  vec2 q = uv * vec2(taille.x/taille.y, 1.);
  vec2 d = remous(q) * amp / taille.y;
  gl_FragColor = texture2D(img, uv + d);
}`;

type Props = {
  src: string;
  /** amplitude (pixels de l'image d'origine, 3035 × 1882), durée d'une boucle (s), taille des remous : réglages de l'outil */
  amp?: number;
  periode?: number;
  remous?: number;
  className?: string;
  style?: CSSProperties;
};

/** Taille de l'image d'origine (docs/da/animations/genie/background.png) : les réglages de l'outil s'y rapportent. */
const ORIGINE = [3035, 1882] as const;

export function CadreAnime({ src, amp = 14, periode = 10, remous = 4, className, style }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sansGl, setSansGl] = useState(false);

  useEffect(() => {
    const cv = canvas.current;
    const gl = cv?.getContext('webgl', { premultipliedAlpha: false, alpha: true });
    if (!cv || !gl) { setSansGl(true); return; }
    const shader = (type: number, code: string) => {
      const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog); gl.useProgram(prog);
    } catch { setSansGl(true); return; }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(U('taille'), ORIGINE[0], ORIGINE[1]);
    gl.uniform1f(U('amp'), amp);
    gl.uniform1f(U('freq'), remous);

    let raf = 0, vivant = true;
    const img = new Image();
    img.onload = () => {
      if (!vivant) return;
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const t0 = performance.now();
      const dessiner = (now: number) => {
        const r = Math.min(window.devicePixelRatio || 1, 2);
        const rect = cv.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width * r)), h = Math.max(1, Math.round(rect.height * r));
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U('t'), (((now - t0) / 1000) * 2 * Math.PI / periode) % (2 * Math.PI));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        raf = requestAnimationFrame(dessiner);
      };
      raf = requestAnimationFrame(dessiner);
    };
    img.src = src;
    return () => { vivant = false; cancelAnimationFrame(raf); };
  }, [src, amp, periode, remous]);

  if (sansGl) return <img className={className} style={style} src={src} alt="" />;
  return <canvas ref={canvas} className={className} style={style} aria-hidden="true" />;
}
