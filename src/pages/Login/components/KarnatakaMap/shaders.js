export const VERTEX_SHADER = `
attribute vec3 p; attribute vec4 a; // a: kind, seed, size, extra
uniform mat3 rot; uniform vec4 view; uniform vec3 persp; uniform float t, boot, px, hot, wave; uniform vec3 lo, hi, line, glow, edge, tint;
attribute float zone, dist;
varying vec3 col; varying float al;
void main(){
  vec3 q = rot * p;
  float w = persp.x / (persp.x - q.z);
  gl_Position = vec4(q.xy * view.xy * w + view.zw, 0., 1.);
  float on = smoothstep(0., .25, boot - dist * .42 - a.y * .2);
  float tw = .72 + .28 * sin(t * (.6 + a.y * 1.7) + a.y * 40.);
  float s = a.z;
  float flash = exp(-pow((dist - wave) * 5., 2.)) ;
  if (a.x < .5) {                       // city and village lights
    float me = step(abs(zone - hot), .1);
    col = mix(mix(mix(lo, hi, a.w), tint, me * .5), glow, flash * .7);
    al = on * tw * (.42 + .5 * a.w + me * .22 + flash * .5);
    s *= 1. + flash * .7;
  } else if (a.x < 1.5) {               // state border
    col = edge; al = on * (.5 + flash * .4);
  } else {                              // transmission arc, a.w = position along it
    float h = fract(t * (.16 + .08 * a.y) + a.y * 7.) * 1.5 - .25;
    float d = h - a.w;
    float g = d > 0. ? exp(-d * 9.) : exp(d * 60.);
    col = mix(line, glow, g);
    al = on * (.2 + g * .8); s *= 1. + g * 1.1;
  }
  gl_PointSize = max(1., s * px * w);
}`

export const FRAGMENT_SHADER = `
precision mediump float; varying vec3 col; varying float al;
void main(){ float r = length(gl_PointCoord - .5) * 2.; float k = exp(-r * r * 3.2) * step(r, 1.);
  gl_FragColor = vec4(col * al * k, al * k); }`
