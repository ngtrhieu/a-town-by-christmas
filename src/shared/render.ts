// The renderer: plain WebGL2, no libraries.
// Per frame: shadow map -> height map (soft occlusion) -> light field (glow on the snow)
//            -> room, town and snow -> glass ball -> bloom -> screen.
import { STRIDE, type V3, type Mat4x3 } from './mesh.ts';
import type { V2 } from './grid.ts';

// ---------- what is drawn, and with what ----------
export type Mesh = { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number; mid: number[]; reach: number };
export type Item = { mesh: Mesh; m?: Mat4x3 | null; tex?: WebGLTexture; of?: number; who?: object; rails?: boolean }; // `of`: the plot it belongs to
type Mat4 = Float32Array;
export type Camera = { yaw: number; pos: number[]; F: V3; R: V3; U: V3; shift: V2; tan: V2; vp: Mat4; aspect: number };
export type Eye = { yaw: number; pitch: number; dist: number; target?: number[]; shift?: V2; aspect: number };
export type Light = {
  t: number;
  skyT: number[];
  skyB: number[];
  sun: V3;
  sunCol: number[];
  ambS: number[];
  ambG: number[];
  roomT: number[];
  roomB: number[];
  night: number;
};
export type Uniforms = Record<string, number | number[] | Float32Array>;
export type Scene = {
  solid: Item[];
  clear: Item[];
  outside: Item[];
  light: Light;
  time: number;
  snow: number;
  field?: number; // 1 where the ground is green
  moon: number; // 1 where there is one in the sky
  aurora: number;
  hue?: number;
  fade: number;
  hum: Uniforms | null;
};
export type View = { vp: Mat4; list: (Item & { id: number; own: number })[]; alone?: boolean }; // for a survey: `own` is 0, 1, or 2 for the part of it that is near the spot
type Program = { p: WebGLProgram; u: Record<string, { at: WebGLUniformLocation | null; type: number }> };
type Target = {
  w: number;
  h: number;
  fb: WebGLFramebuffer;
  clear: number[];
  mips: boolean;
  tex: WebGLTexture;
  rb?: WebGLRenderbuffer;
};
type Buffers = {
  w: number;
  h: number;
  a: Target;
  b: Target;
  chain: Target[];
  ms: WebGLFramebuffer;
  rbs: WebGLRenderbuffer[];
};
type Tiles = { w: number; h: number; fb: WebGLFramebuffer; rbs: WebGLRenderbuffer[] };
type Dynamic = { vao: WebGLVertexArrayObject; buf: WebGLBuffer; data: Float32Array; n: number; max: number };
type Picture = HTMLCanvasElement | HTMLImageElement | ImageBitmap;

export const BALL = { y: 4, r: 10 };
const HALF = 10; // the height map and light field cover this many units each way

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
vec3 sane(vec3 c){ return any(equal(floatBitsToUint(c)&0x7f800000u,uvec3(0x7f800000u))) ? vec3(0.) : c; } // no NaN, no infinity: one bad pixel would spread through the bloom. By its bits, since some phones compile isnan away
`;
const COMMON = `
uniform vec3 uCam, uSun, uSunCol, uAmbS, uAmbG, uSkyT, uSkyB, uRoomT, uRoomB;
uniform float uTime, uNight, uSnow, uAurora, uHue, uField, uMoon;
const vec3 BC = vec3(0., ${BALL.y.toFixed(1)}, 0.); const float BR = ${BALL.r.toFixed(1)};
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
`;

const SKIN_VS = `${HEAD}
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol; layout(location=3) in vec2 aMat;
uniform mat4 uVP, uModel; uniform float uSnow, uTime;
out vec3 vP, vN, vC; flat out float vM; out float vA;
void main(){
  vec3 p = aPos; vM = aMat.x; vA = aMat.y;
  if (vM == 4.) p.y += aMat.y * uSnow;
  if (vM == 8.) { float k = p.y*.55; p.x += sin(uTime*7.+p.y*5.+aPos.z*9.)*k*.16; p.z += cos(uTime*6.1+p.y*6.)*k*.14; p.y *= 1.+.14*sin(uTime*9.+aMat.y*3.+aPos.x*8.); }
  vec4 w = uModel*vec4(p,1.); vP = w.xyz; vN = mat3(uModel)*aNor; vC = aCol;
  gl_Position = uVP*w;
}`;

const TOWN_FS = `${HEAD}${COMMON}
in vec3 vP, vN, vC; flat in float vM; in float vA; out vec4 o;
uniform sampler2DShadow uShadow; uniform sampler2D uHeight, uGlow, uPlaque; uniform mat4 uSunVP; uniform float uFade;
float shade(vec3 p, vec3 n){
  vec4 s = uSunVP*vec4(p+n*.045,1.); vec3 c = s.xyz*.5+.5; if (any(greaterThan(abs(s.xy),vec2(.99)))) return 1.;
  float a = hash(gl_FragCoord.xy)*6.283, sum = 0.; mat2 R = mat2(cos(a),sin(a),-sin(a),cos(a));
  for (int i=0;i<8;i++){ float t=float(i)*2.4, r=sqrt((float(i)+.5)/8.)*1.9/2048.; sum += texture(uShadow, vec3(c.xy+R*vec2(cos(t),sin(t))*r, c.z-.0006)); }
  return sum/8.;
}
float occlusion(vec3 p, vec3 n){
  float occ = 0.; vec2 uv = p.xz/${(HALF * 2).toFixed(1)}+.5;
  for (int i=1;i<6;i++){ float r=.078*exp2(float(i)); float h=textureLod(uHeight, uv+n.xz*r*.75/${(HALF * 2).toFixed(1)}, float(i)).r; occ += clamp((h-p.y)/(r*1.5),0.,1.)*.36; }
  return exp(-occ);
}
vec3 env(vec3 r){ return mix(mix(uRoomB,uSkyB,.5), uSkyT, smoothstep(-.2,.7,r.y)) + uSunCol*.5*pow(max(dot(r,uSun),0.),40.); }
void main(){
  int m = int(vM+.5); vec3 V = normalize(uCam-vP), G = cross(dFdx(vP),dFdy(vP)); vec3 N = dot(vN,vN)>1e-9 ? normalize(vN) : vec3(0.,1.,0.); if (dot(G,V)<0.) G=-G; if (dot(N,G)<0.) N=-N;
  vec3 alb = vC, emit = vec3(0.); float wrap = 0., spec = 0., shine = 30., refl = 0., alpha = 1.;
  if (m==9 || m==12 || m==10 || m==16) {
    float f = pow(max(0.,1.-abs(dot(N,V))),2.);
    if (m==9) { vec3 c = vC*(uAmbS*.8+uNight*1.1) + env(reflect(-V,N))*.3; o = vec4(c*(vA+f*.3), vA*.5+f*.3); }
    else if (m==10) o = vec4(vC*vA*uFade, vA*uFade*.6);
    else if (m==16) o = vec4(0.,0.,0.,vA);
    else o = vec4(vC*vA*vA*uNight*1.5, 0.);
    return;
  }
  if (m==11) { vec4 t = texture(uPlaque, vC.xy); alb = t.rgb*t.rgb; refl=.3; spec=.4; }
  if (m==15) { vec4 t = texture(uPlaque, vC.xy); alb = t.rgb*t.rgb; emit = alb*vec3(1.,.74,.45)*uNight*.34; } // paper on the table, in the light of the town
  if (m==4 && uField>.5 && vA>0.) discard; // no snow lies on anything in the village
  bool snowy = m==4 || m==7;
  if (m==0) { float s = smoothstep(.55,.8,N.y+(noise(vP.xz*7.)-.5)*.35)*smoothstep(.15,.75,uSnow); if (s>.01){ alb=mix(alb,vec3(.93,.95,.98),s); wrap=.3*s; } }
  if (snowy) {
    alb = vec3(.93,.95,.985); wrap = .3;
    if (m==7) { float rk = smoothstep(.80,.60,N.y+(noise(vP.xz*5.)-.5)*.16); float n = fbm(vP.xz*1.3); vec2 e = vec2(.08,0.); N = normalize(N+vec3(n-fbm((vP.xz+e.xy)*1.3),0.,n-fbm((vP.xz+e.yx)*1.3))*3.2); alb *= .95+.07*noise(vP.xz*9.); alb = mix(alb, mix(vec3(.17,.155,.18),vec3(.33,.31,.34),noise(vec2(vP.y*7.,vP.x*3.+vP.z*3.))), rk*.92); }
    if (uField>.5) { // the same ground, in grass: lighter where it is dry, and with earth showing where it is steep
      float d = fbm(vP.xz*.8+4.), e = noise(vP.xz*16.), st = m==7 ? smoothstep(.82,.62,normalize(vN).y+(noise(vP.xz*5.)-.5)*.16) : 0.;
      alb = mix(mix(vec3(.13,.27,.06),vec3(.34,.42,.12),smoothstep(.3,.7,d)), vec3(.19,.35,.09), e*.55);
      alb = mix(alb, mix(vec3(.30,.19,.09),vec3(.20,.24,.10),noise(vec2(vP.y*7.,vP.x*3.+vP.z*3.))), st*.8); wrap = .15;
      if (m==7 && vA>0.) { // where the hill has been cut into: rock in layers, with moss on it
        float l = noise(vec2(vP.y*16.+noise(vP.xz*3.)*2., (vP.x+vP.z)*2.2)), k = noise(vP.xz*6.+vP.y*5.);
        alb = mix(alb, mix(mix(vec3(.16,.13,.10),vec3(.40,.35,.28),l), vec3(.15,.24,.07), smoothstep(.5,.75,k)*.75), vA);
      }
    }
    vec2 g = floor(vP.xz*34.+vP.y*11.); float tw = hash(g); // glitter
    if (tw>.985 && uField<.5) emit += (uSunCol*.5+.12)*pow(max(0.,sin(tw*900.+dot(V,vec3(31.,17.,23.))*6.)),24.)*1.2;
  }
  if (m==5 || m==13) {
    vec2 q = vP.xz; float cr = smoothstep(.05,.0,abs(noise(q*2.6)-.5))*.35 + smoothstep(.02,.0,abs(noise(q.yx*5.+3.)-.5))*.25;
    if (m==13 && vA>.5) { // a river: x along, y across, z how white. Two speeds, blended, so that nothing shears
      float s=vC.x, a=vC.y, w=vC.z, t=uTime;
      float slow=noise(vec2(a*3.2+sin(s*1.3)*.4, s*1.5-t*.95)), quick=noise(vec2(a*8.+slow*1.5, s*3.2-t*2.1)), fine=noise(vec2(a*17., s*6.5-t*3.1));
      float line=smoothstep(.60,.80,quick*.65+slow*.35)*.55 + smoothstep(.70,.88,fine)*.3 + smoothstep(.40,.60,abs(a)+(quick-.5)*.18)*.5;
      float rush=.45*noise(vec2(a*15., s*2.6-t*4.6))+.55*noise(vec2(a*31.+4., s*4.4-t*7.2));
      float foam=mix(clamp(line,0.,1.)*.62, .28+.95*smoothstep(.25,.7,rush), smoothstep(.62,1.,w)); foam=clamp(foam+smoothstep(.1,.55,w)*(1.-smoothstep(.6,1.,w))*smoothstep(.42,.62,quick)*.8,0.,1.);
      alb = mix(mix(vec3(.012,.10,.17),vec3(.04,.26,.36),slow), vec3(.80,.90,.96), foam); emit += alb*uNight*(.05+.16*foam);
      N = normalize(N+vec3(slow-.5,0.,quick-.5)*.5*(1.-w*.6)); refl=mix(.34,.04,foam);
    }
    else if (m==13) { N = normalize(N+vec3(sin(q.x*14.+uTime*1.7),0.,cos(q.y*13.-uTime*1.4))*.09); refl=.45; }
    else { alb = mix(alb,vec3(.95,.98,1.),cr*step(.9,abs(N.y))); refl=.3; emit += vC*vA*(.12+uNight*.85); }
    spec=.9; shine=90.;
  }
  if (m==6) { refl=.45; spec=.8; shine=50.; }
  if (m==2) {
    float on = smoothstep(vA-.04,vA+.04,uNight*1.08); float lum = .78+.22*sin(uTime*(1.+vA*2.)+vA*90.)*sin(uTime*2.3+vA*37.);
    alb = mix(vec3(.10,.15,.2), vC*.4, on); emit += vC*on*1.75*lum; refl=.35*(1.-on); spec=.5*(1.-on);
  }
  if (m==3) {
    float tw = vA<=0. ? 1. : .45+.55*smoothstep(-.3,.6,sin(uTime*2.1+vA*37.7));
    float lit = vA<0. ? mix(.12,.8,uNight) : mix(.3,vA>0.?3.4:2.4,smoothstep(.1,.75,uNight))*tw; emit += vC*lit; alb = vC;
  }
  if (m==8) { emit += vC*(2.2+1.2*uNight); alb=vec3(0.); }
  if (m==14) { emit += vC*uNight*.55*(.7+.3*sin(uTime*3.)); wrap=.3; }

  float inside = step(-.35,vP.y)*step(length(vP-BC),BR+.1);
  float nl = dot(N,uSun), d = max(0.,(nl+wrap)/(1.+wrap));
  float sh = d>0. ? shade(vP,N) : 0.; float ao = mix(.9,occlusion(vP,N),inside);
  vec3 sun = uSunCol*d*sh;
  if (snowy) sun += uSunCol*vec3(.1,.16,.3)*(1.-sh*d)*.28; // light leaking through the snow
  vec3 amb = mix(uAmbG,uAmbS,N.y*.5+.5)*ao;
  vec2 uv = vP.xz/${(HALF * 2).toFixed(1)}+.5; vec2 e = vec2(.012,0.);
  vec3 glow = texture(uGlow,uv).rgb; const vec3 L3 = vec3(.4,.4,.2); glow /= 1.+dot(glow,L3)*.62;
  vec2 grad = vec2(dot(texture(uGlow,uv+e.xy).rgb-texture(uGlow,uv-e.xy).rgb,L3), dot(texture(uGlow,uv+e.yx).rgb-texture(uGlow,uv-e.yx).rgb,L3));
  float face = .62+.38*dot(N, normalize(vec3(grad.x, .22, grad.y)));
  vec3 lamp = glow*face*(1.-smoothstep(.5,3.4,vP.y))*mix(.4,1.,ao)*inside;
  vec3 c = alb*(sun+amb+lamp*(.10+.9*uNight)) + emit;
  vec3 H = normalize(V+uSun); c += uSunCol*spec*pow(max(dot(N,H),0.),shine)*sh;
  if (refl>0.) { float f = refl+(1.-refl)*pow(1.-clamp(dot(N,V),0.,1.),4.)*.6; vec3 r = env(reflect(-V,N)); if (m==6||m==11) r = mix(r, vec3(dot(r,vec3(.34))), .75)+vec3(.05,.03,.01); c = mix(c, r*(m==6||m==11?alb*1.9:vec3(1.)), f*(m==6||m==11?.75:.7)); if (m==5&&N.y>.9) c += glow*.35*uNight; }
  if (uAurora>0. && N.y>.2) c += alb*mix(vec3(.05,.42,.27),vec3(.42,.14,.30),uHue)*uAurora*uNight*N.y*.35*inside*(.7+.3*sin(vP.x*.5+uTime*.6));
  // the water in the globe is very slightly milky
  float far = clamp((dot(vP-BC, normalize(uCam-BC))*-1.+6.)/20.,0.,1.); c = mix(c, mix(uSkyB,uSkyT,.35), far*.22*inside);
  o = vec4(clamp(sane(c),0.,24.), m==3&&vA<-1.5 ? 0. : 1.); // no alpha: this side of the glass
}`;

const FULL_VS = `${HEAD} out vec2 vUv; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const RAYS = `
uniform vec3 uF, uR, uU; uniform vec2 uTan, uShift; uniform float uYaw;
vec3 ray(vec2 uv){ vec2 n=(uv*2.-1.-uShift)*uTan; return normalize(uF+uR*n.x+uU*n.y); }
vec3 unturn(vec3 v){ float c=cos(uYaw), s=sin(uYaw); return vec3(c*v.x-s*v.z, v.y, s*v.x+c*v.z); } // town space -> room space
vec2 ball(vec3 ro, vec3 rd){ vec3 q=ro-BC; float b=dot(q,rd), h=b*b-dot(q,q)+BR*BR; return h<0.?vec2(-1.):vec2(-b-sqrt(h),-b+sqrt(h)); }
`;

const ROOM_FS = `${HEAD}${COMMON}${RAYS} in vec2 vUv; out vec4 o;
vec3 room(vec3 rd){
  float t = clamp(rd.y*1.15+.62,0.,1.); vec3 c = mix(uRoomB,uRoomT,t);
  c *= 1.+.10*(fbm(rd.xy*3.)-.5);
  vec2 p = rd.xy/max(.2,-rd.z); // out-of-focus lights somewhere behind the shelf
  const float G=.062; vec2 id=floor(p/G);
  for (int j=-1;j<2;j++) for (int i=-1;i<2;i++){ vec2 c0=id+vec2(i,j); float k=hash(c0+.5); if (k<.42) continue;
    vec2 q=(c0+.5+(vec2(hash(c0+3.1),hash(c0+8.7))-.5)*.9)*G; float r=G*(.16+.34*hash(c0+5.3)), d=length(p-q);
    float disc=smoothstep(r,r*.88,d)*(.55+.45*smoothstep(r*.3,r,d)); float w=hash(c0+7.7);
    vec3 col = w<.5?vec3(1.,.66,.28):w<.72?vec3(1.,.26,.16):w<.88?vec3(.32,.86,.48):vec3(.5,.7,1.);
    c += col*disc*(.035+.30*uNight)*(.6+.4*sin(uTime*(.4+w)+k*60.)); }
  return c;
}
vec3 table(vec3 p, float dist){
  float r=length(p.xz); float z=p.z*.19+40.; float id=floor(z); float gr=fbm(vec2(p.x*.22+id*17.,z*9.));
  vec3 wood = mix(vec3(.30,.135,.062),vec3(.52,.27,.13),gr)*(.82+.3*hash(vec2(id,3.)));
  wood *= .72+.28*smoothstep(0.,.035,abs(fract(z)-.5)*-1.+.5);
  float key=dot(uSunCol,vec3(.33));
  float sh = smoothstep(10.6,17.,length((p.xz-vec2(-uSun.x,0.)*0.)*vec2(1.,1.)));
  vec3 c = wood*(mix(uRoomT,uRoomB,.5)*.9+uSunCol*.26+uAmbS*.1)*mix(.2,1.,sh);
  c += wood*(vec3(1.,.62,.3)*1.1+uSkyB*.4)*uNight*exp(-max(0.,r-11.)*.16)*.8; // the town lights the shelf
  c += mix(uRoomT,vec3(1.,.7,.4)*.4,uNight)*.10*smoothstep(26.,12.,r)*pow(gr,3.);
  return c;
}
void main(){
  vec3 rd=ray(vUv), rr=unturn(rd), ro=unturn(uCam); vec3 c=room(rr);
  float t=(-3.8-ro.y)/rr.y; if (rr.y<0.&&t>0.){ vec3 p=ro+rr*t; float back=smoothstep(-60.,-17.,p.z); c=mix(c,table(p,t),back); }
  vec2 b=ball(uCam,rd);
  if (b.y>0.) { vec3 p=uCam+rd*b.y; if (p.y>-.6) {
    float h=clamp((p.y)/12.,0.,1.); vec3 s=mix(uSkyB,uSkyT,pow(h,.75));
    vec3 q=normalize(p-BC); vec3 qr=unturn(q);
    float haze=fbm(vec2(atan(q.x,q.z)*3.,q.y*4.)+uTime*.01); s*=.93+.16*haze;
    vec2 g=vec2(atan(q.x,q.z)*26.,q.y*30.); float st=hash(floor(g)); vec2 f=fract(g)-.5; // stars
    s+=smoothstep(.93,1.,st)*smoothstep(.16,.0,length(f))*uNight*uNight*(.6+.4*sin(uTime*2.+st*400.))*smoothstep(-.1,.3,q.y)*1.2;
    if (uMoon>.5) { vec3 md=normalize(vec3(.30,.56,-.77)); float mo=dot(qr,md); // the moon
    s+=uNight*(smoothstep(.9925,.9938,mo)*vec3(.80,.77,.66)*(.78+.3*noise(qr.xy*22.))+vec3(.35,.42,.6)*pow(max(mo,0.),40.)*.5); }
    else { float up=smoothstep(-.1,.3,q.y), dark=uNight*uNight*up; // no moon: small stars between the big ones, the Milky Way, and clouds that drift across them
      vec2 g2=vec2(atan(q.x,q.z)*47.+9.,q.y*55.+4.); float s2=hash(floor(g2)), way=dot(q,normalize(vec3(.52,.58,-.63))); way=exp(-way*way*26.);
      s+=smoothstep(.86-.16*way,1.,s2)*smoothstep(.2,.0,length(fract(g2)-.5))*dark*(.65+.35*sin(uTime*1.6+s2*700.))*vec3(.75,.85,1.1);
      s+=way*dark*(.25+.75*fbm(q.xz*5.+q.y*3.))*vec3(.13,.15,.25);
      float cl=smoothstep(.5,.78,fbm(vec2(q.x*2.2+uTime*.035,q.y*6.+q.z*2.2)))*up*uNight; s=mix(s,mix(uSkyB,uAmbS,.4)*.75,cl*.55); }
    vec2 hz=vec2(atan(q.x,q.z)*4.,0.); float hill=.35+fbm(hz)*1.9; s=mix(s,mix(uSkyB,uAmbS,.45)*.86,smoothstep(hill+.12,hill-.12,p.y)*.8);
    if (uAurora>0.) { float a=atan(q.x,q.z); for(int i=0;i<3;i++){ float k=float(i); float y=.12+.13*k+.09*sin(a*2.+uTime*.13+k*2.)+.05*sin(a*5.-uTime*.2+k); float d=q.y-y; float cur=smoothstep(0.,.03,d)*exp(-d*(5.5-k)); float ray_=.55+.45*noise(vec2(a*26.+sin(uTime*.2+k)*3.,uTime*.25+k*9.)); s+=mix(mix(vec3(.10,1.,.55),vec3(1.,.28,.52),uHue),mix(vec3(.55,.25,1.),vec3(.22,.50,1.),uHue),clamp(d*3.2,0.,1.))*cur*ray_*uAurora*(.12+.6*uNight); } }
    c=mix(c,s,.9);
  } }
  o=vec4(c,1.);
}`;

const GLASS_FS = `${HEAD}${COMMON}${RAYS} in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform vec3 uHum, uHumX, uHumY, uHumAt; // how strong, how far, when; and the plane it spreads in
// Sound cannot be seen, but it can bend what is behind it, like the air over a fire. Gives a shift of the picture, and a trace of light.
vec3 hum(vec3 rd){
  if (uHum.x<=0.) return vec3(0.);
  vec3 n=cross(uHumX,uHumY); float t=dot(uHumAt-uCam,n)/dot(rd,n); if (t<=0.) return vec3(0.);
  vec3 q=uCam+rd*t-uHumAt; vec2 l=vec2(dot(q,uHumX),dot(q,uHumY)), e=sign(l)*max(abs(l)-vec2(.76,.96),0.); float d=length(e); if (d<=.001||d>uHum.y) return vec3(0.);
  float a=smoothstep(.0,.42,d)*pow(1.-d/uHum.y,1.3)*uHum.x, w=sin(d*7.5-uHum.z*4.2+(noise(l*1.6+uHum.z*.4)-.5)*1.8);
  vec2 g=e/d*w*a; vec3 v=uHumX*g.x+uHumY*g.y; return vec3(vec2(dot(v,uR),dot(v,uU))/uTan*.5/(t*dot(rd,uF))*.1, w*a);
}

float pane(vec2 p, vec2 c, vec2 s){ vec2 d=abs(p-c)-s; return smoothstep(.02,-.02,max(d.x,d.y)); }
void main(){
  vec3 rd=ray(vUv); vec2 b=ball(uCam,rd); vec3 air=hum(rd); vec2 at=vUv+air.xy; vec4 bare=texture(uTex,at); vec3 c=bare.rgb;
  if (b.x>0.) { vec3 p=uCam+rd*b.x; if (p.y>.02) {
    vec3 n=(p-BC)/BR; vec2 s=vec2(dot(n,uR),dot(n,uU)); float rim=clamp(length(s),0.,1.); vec3 v=-rd; float ndv=clamp(dot(n,v),0.,1.);
    float bend=pow(rim,12.)*.034; vec2 dir=-s*vec2(uTan.y/uTan.x,1.)*bend/uTan.y*.9; // refraction gathers at the edge
    float edge=smoothstep(.0,.10,ndv);
    c=vec3(texture(uTex,at+dir*.96).r,texture(uTex,at+dir).g,texture(uTex,at+dir*1.04).b);
    float fr=pow(1.-ndv,3.2);
    vec3 r=unturn(reflect(rd,n));
    vec3 e=mix(uRoomB,uRoomT,r.y*.5+.5)*1.15+vec3(1.,.72,.42)*.18*uNight*smoothstep(.6,1.,noise(r.xy*6.));
    c=mix(c,e,fr*.55*edge);
    c+=mix(uSkyB,vec3(1.),.4)*pow(1.-ndv,7.)*.32*edge;
    vec3 nr=unturn(n); vec2 w=vec2(nr.x+nr.y*.10,nr.y-nr.x*nr.x*.25); // a window, somewhere behind you
    float win=pane(w,vec2(-.60,.50),vec2(.066,.085))+pane(w,vec2(-.445,.50),vec2(.066,.085))+pane(w,vec2(-.60,.305),vec2(.066,.085))+pane(w,vec2(-.445,.305),vec2(.066,.085));
    c+=win*mix(vec3(1.),uSkyB,.35)*mix(.30,.085,uNight)*(.6+.8*nr.y);
    float low=smoothstep(.93,.99,length(vec2(nr.x+.0,nr.y)))*smoothstep(.2,.9,nr.x)*smoothstep(.35,-.3,nr.y); c+=low*mix(uRoomT,vec3(1.,.75,.5),uNight)*.35*edge;
    c=mix(bare.rgb,c,clamp(bare.a,0.,1.)); // whatever floats in front is not seen through it
  } }
  o=vec4(sane(c*(1.+air.z*.09)),1.);
}`;

const POINT_VS = `${HEAD}
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aCol; uniform mat4 uVP; uniform float uScale; out vec4 vC;
void main(){ gl_Position=uVP*vec4(aPos.xyz,1.); gl_PointSize=clamp(aPos.w*uScale/gl_Position.w,1.,256.); vC=aCol; }`;
const POINT_FS = `${HEAD} in vec4 vC; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,d); if(a<=0.)discard; o=vC*a; }`;
const GLOW_FS = `${HEAD} in vec4 vC; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float f=1.-d*d; o=vec4(vC.rgb*f*f/(1.+d*d*7.),1.); }`;
const DEPTH_FS = `${HEAD} in vec3 vP; flat in float vM; out vec4 o; void main(){ if(vM==9.||vM==10.||vM==12.)discard; o=vec4(vP.y,0.,0.,1.); }`;
const MASK_FS = `${HEAD} in vec3 vP; flat in float vM; out vec4 o; uniform float uId, uOwn, uAlone; uniform vec3 uSpot; void main(){ if(vM==9.||vM==10.||vM==12.)discard; float own = uOwn>1.5 ? step(distance(vP.xz,uSpot.xy),uSpot.z) : uOwn; if(uAlone>.5&&own<.5)discard; o=vec4(uId/255.,own,0.,1.); }`;
const DOWN_FS = `${HEAD} in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform float uFirst;
vec3 s(vec2 d){ vec3 c=texture(uTex,vUv+d*uPx).rgb; if(uFirst>0.){ c=sane(c); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.,1.9,l)*min(1.,7./max(l,.001)); } return c; }
void main(){ o=vec4((s(vec2(0))*4.+s(vec2(-1))+s(vec2(1))+s(vec2(1,-1))+s(vec2(-1,1)))/8.,1.); }`;
const UP_FS = `${HEAD} in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 c=vec3(0.); for(int i=-1;i<2;i++)for(int j=-1;j<2;j++) c+=texture(uTex,vUv+vec2(i,j)*uPx).rgb*float((2-abs(i))*(2-abs(j))); o=vec4(c/16.,1.); }`;
const SCREEN_FS = `${HEAD} in vec2 vUv; out vec4 o; uniform sampler2D uTex, uBloom; uniform float uTime, uVig;
vec3 film(vec3 x){ x*=.92; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec3 c=texture(uTex,vUv).rgb+texture(uBloom,vUv).rgb*.42; vec2 q=vUv-.5; c*=1.-dot(q,q)*uVig;
  c=film(c); c=pow(c,vec3(1./2.2)); float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(g-.5)*.018,1.); }`;

// ---------- matrices ----------
const mat = {
  mul(a: ArrayLike<number>, b: ArrayLike<number>) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
    return o;
  },
  view(R: V3, U: V3, F: V3, e: number[]) {
    const d = (v: V3) => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
    return [R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, d(R), d(U), -d(F), 1];
  },
  ortho(w: number, h: number, n: number, f: number) {
    return [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  },
};
const norm = (v: number[]) => {
  const l = Math.hypot(...v);
  return v.map((x) => x / l) as V3;
};
const crs = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const four = (m: Mat4x3) =>
  new Float32Array([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, m[9], m[10], m[11], 1]);

export const FOV = Math.tan(((24 / 2) * Math.PI) / 180);

// yaw turns the globe, pitch tips the eye; shift slides the picture across the screen
export function camera({ yaw, pitch, dist, target = [0, 4.9, 0], shift = [0, 0], aspect }: Eye): Camera {
  const cp = Math.cos(pitch),
    F: V3 = [-Math.sin(yaw) * cp, -Math.sin(pitch), -Math.cos(yaw) * cp];
  const pos = target.map((t, i) => t - F[i] * dist),
    R = norm(crs(F, [0, 1, 0])),
    U = crs(R, F);
  const n = Math.max(0.5, dist - 40),
    f = dist + 60;
  const P = [
    1 / (FOV * aspect),
    0,
    0,
    0,
    0,
    1 / FOV,
    0,
    0,
    -shift[0],
    -shift[1],
    -(f + n) / (f - n),
    -1,
    0,
    0,
    (-2 * f * n) / (f - n),
    0,
  ];
  return { yaw, pos, F, R, U, shift, tan: [FOV * aspect, FOV], vp: mat.mul(P, mat.view(R, U, F, pos)), aspect };
}
export const rayOf = (cam: Camera, nx: number, ny: number) =>
  norm(
    [0, 1, 2].map(
      (i) => cam.F[i] + cam.R[i] * (nx - cam.shift[0]) * cam.tan[0] + cam.U[i] * (ny - cam.shift[1]) * cam.tan[1],
    ),
  );

export class Renderer {
  declare gl: WebGL2RenderingContext;
  declare canvas: HTMLCanvasElement;
  declare hdr: boolean;
  declare now: Program;
  declare mask?: Program;
  declare tiles?: Tiles;
  declare town: Program;
  declare depth: Program;
  declare room: Program;
  declare glass: Program;
  declare point: Program;
  declare glow: Program;
  declare down: Program;
  declare up: Program;
  declare screen: Program;
  declare empty: WebGLVertexArrayObject;
  declare shadow: Target;
  declare height: Target;
  declare light: Target;
  declare points: Dynamic;
  declare lamps: Dynamic;
  declare plaque: WebGLTexture;
  declare sizes: Map<string, Buffers>;
  declare identity: Float32Array;
  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This browser has no WebGL2.');
    this.gl = gl;
    this.canvas = canvas;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    const link = (v: string, f: string) => this.program(v, f);
    this.town = link(SKIN_VS, TOWN_FS);
    this.depth = link(SKIN_VS, DEPTH_FS);
    this.room = link(FULL_VS, ROOM_FS);
    this.glass = link(FULL_VS, GLASS_FS);
    this.point = link(POINT_VS, POINT_FS);
    this.glow = link(POINT_VS, GLOW_FS);
    this.down = link(FULL_VS, DOWN_FS);
    this.up = link(FULL_VS, UP_FS);
    this.screen = link(FULL_VS, SCREEN_FS);
    this.empty = gl.createVertexArray();
    this.shadow = this.target(2048, 2048, { depthTex: true });
    this.height = this.target(256, 256, { mips: true, depth: true, clear: [-1, 0, 0, 1] });
    this.light = this.target(192, 192, {});
    this.points = this.dynamic(9000);
    this.lamps = this.dynamic(600);
    this.plaque = gl.createTexture();
    this.sizes = new Map();
    this.identity = four([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
  }

  program(vs: string, fs: string): Program {
    const gl = this.gl,
      p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(
          gl.getShaderInfoLog(s) +
            src
              .split('\n')
              .map((l, i) => `${i + 1}: ${l}`)
              .slice(0, 60)
              .join('\n')
              .slice(0, 1500),
        );
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)!);
    const u: Program['u'] = {},
      n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i)!;
      u[a.name] = { at: gl.getUniformLocation(p, a.name), type: a.type };
    }
    return { p, u };
  }
  use(prog: Program, values: Uniforms) {
    const gl = this.gl;
    gl.useProgram(prog.p);
    this.now = prog;
    this.set(values);
  }
  set(values: Uniforms) {
    const gl = this.gl;
    for (const k in values) {
      const u = this.now.u[k];
      if (!u) continue;
      const v = values[k] as number & Float32Array; // as the shader has it
      if (u.type === gl.FLOAT) gl.uniform1f(u.at, v);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, v);
      else if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.at, false, v);
      else gl.uniform1i(u.at, v);
    }
  }
  bind(unit: number, tex: WebGLTexture) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  }

  target(
    w: number,
    h: number,
    {
      depthTex = false,
      depth = false,
      mips = false,
      clear = [0, 0, 0, 1],
    }: { depthTex?: boolean; depth?: boolean; mips?: boolean; clear?: number[] },
  ) {
    const gl = this.gl,
      t = { w, h, fb: gl.createFramebuffer(), clear, mips } as Target;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    const make = (int: number, fmt: number, type: number, filter: number) => {
      const x = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return x;
    };
    if (depthTex) {
      t.tex = make(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t.tex, 0);
      gl.drawBuffers([gl.NONE]);
    } else {
      t.tex = this.hdr
        ? make(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR)
        : make(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
      if (depth) {
        t.rb = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, t.rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.rb);
      }
    }
    return t;
  }
  // Screen-sized buffers, kept for the size in use and rebuilt when it changes.
  buffers(w: number, h: number, slot: string) {
    const old = this.sizes.get(slot);
    if (old && old.w === w && old.h === h) return old;
    const gl = this.gl;
    if (old) {
      [old.a, old.b, ...old.chain].forEach((t) => {
        gl.deleteFramebuffer(t.fb);
        gl.deleteTexture(t.tex);
      });
      gl.deleteFramebuffer(old.ms);
      old.rbs.forEach((r) => gl.deleteRenderbuffer(r));
    }
    const s: Buffers = {
      w,
      h,
      a: this.target(w, h, {}),
      b: this.target(w, h, {}),
      chain: [],
      ms: gl.createFramebuffer(),
      rbs: [],
    };
    for (let i = 1; i < 7; i++) s.chain.push(this.target(Math.max(2, w >> i), Math.max(2, h >> i), {}));
    const fmt = this.hdr ? gl.RGBA16F : gl.RGBA8,
      most = Math.max(0, ...gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES)),
      n = Math.min(4, most);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.ms);
    for (const [f, at] of [
      [fmt, gl.COLOR_ATTACHMENT0],
      [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ]) {
      const r = gl.createRenderbuffer();
      s.rbs.push(r);
      gl.bindRenderbuffer(gl.RENDERBUFFER, r);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r);
    }
    this.sizes.set(slot, s);
    return s;
  }

  mesh(data: Float32Array<ArrayBuffer>): Mesh {
    const gl = this.gl,
      vao = gl.createVertexArray(),
      buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [
      [0, 3, 0],
      [1, 3, 12],
      [2, 3, 24],
      [3, 2, 36],
    ].forEach(([i, n, o]) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, o);
    });
    gl.bindVertexArray(null);
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < data.length; i += STRIDE)
      for (let k = 0; k < 3; k++) {
        const v = data[i + k];
        if (v < lo[k]) lo[k] = v;
        if (v > hi[k]) hi[k] = v;
      }
    return {
      vao,
      buf,
      n: data.length / STRIDE,
      mid: lo.map((v, k) => (v + hi[k]) / 2),
      reach: Math.hypot(...hi.map((v, k) => (v - lo[k]) / 2)) + 0.3,
    }; // a ball around it, with room for flames and settled snow
  }
  free(m?: Mesh | null) {
    if (m) {
      this.gl.deleteBuffer(m.buf);
      this.gl.deleteVertexArray(m.vao);
    }
  }
  dynamic(max: number): Dynamic {
    const gl = this.gl,
      data = new Float32Array(max * 8),
      vao = gl.createVertexArray(),
      buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    }
    gl.bindVertexArray(null);
    return { vao, buf, data, n: 0, max };
  }
  setPlaque(cv: Picture) {
    this.paint(this.plaque, cv);
  }
  paint(tex: WebGLTexture | null, cv: Picture) {
    const gl = this.gl;
    tex ??= gl.createTexture();
    this.bind(7, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const far = gl.getExtension('EXT_texture_filter_anisotropic');
    if (far) gl.texParameterf(gl.TEXTURE_2D, far.TEXTURE_MAX_ANISOTROPY_EXT, 8); // things lying flat stay legible
    return tex;
  }

  begin(t: WebGLFramebuffer | null, w: number, h: number) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t);
    gl.viewport(0, 0, w, h);
  }
  full() {
    const gl = this.gl;
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  items(list: Item[]) {
    const gl = this.gl,
      u = this.now.u.uModel.at;
    for (const it of list) {
      if (it.tex) this.bind(7, it.tex);
      gl.uniformMatrix4fv(u, false, it.m ? four(it.m) : this.identity);
      gl.bindVertexArray(it.mesh.vao);
      gl.drawArrays(gl.TRIANGLES, 0, it.mesh.n);
    }
  }
  // Leave out what cannot be in the picture, which in a close one is most of the town; and, given `back`, what is further away than that.
  within<T extends Item>(list: T[], cam: Camera, back = Infinity) {
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      tx = cam.tan[0] * (1 + Math.abs(cam.shift[0])),
      ty = cam.tan[1] * (1 + Math.abs(cam.shift[1])),
      sx = Math.hypot(1, tx),
      sy = Math.hypot(1, ty);
    return list.filter(({ mesh: { mid: c, reach }, m = null }) => {
      if (!c) return true;
      const p = m ? [0, 1, 2].map((k) => m[k] * c[0] + m[3 + k] * c[1] + m[6 + k] * c[2] + m[9 + k]) : c,
        r =
          reach *
          (m ? Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[3], m[4], m[5]), Math.hypot(m[6], m[7], m[8])) : 1);
      const d = p.map((v, k) => v - cam.pos[k]),
        z = dot(d, cam.F);
      return (
        z > -r && z - r < back && Math.abs(dot(d, cam.R)) - z * tx < r * sx && Math.abs(dot(d, cam.U)) - z * ty < r * sy
      );
    });
  }
  // Very small pictures of who is where, side by side and read back in one go: red is the plot, green the thing being looked for.
  survey(views: View[], w: number, h: number, spot: number[], time: number) {
    const gl = this.gl,
      cols = Math.min(views.length, 12),
      rows = Math.ceil(views.length / 12),
      tw = cols * w,
      th = rows * h;
    this.mask ??= this.program(SKIN_VS, MASK_FS);
    let t = this.tiles;
    if (!t || t.w < tw || t.h < th) {
      if (t) {
        gl.deleteFramebuffer(t.fb);
        t.rbs.forEach((r) => gl.deleteRenderbuffer(r));
      }
      t = this.tiles = { w: Math.max(tw, t?.w ?? 0), h: Math.max(th, t?.h ?? 0), fb: gl.createFramebuffer(), rbs: [] };
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
      for (const [f, at] of [
        [gl.RGBA8, gl.COLOR_ATTACHMENT0],
        [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
      ]) {
        const r = gl.createRenderbuffer();
        t.rbs.push(r);
        gl.bindRenderbuffer(gl.RENDERBUFFER, r);
        gl.renderbufferStorage(gl.RENDERBUFFER, f, t.w, t.h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r);
      }
    }
    this.begin(t.fb, t.w, t.h);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.use(this.mask, { uSpot: spot, uTime: time, uSnow: 1 });
    const u = this.now.u;
    views.forEach((v, i) => {
      gl.viewport((i % 12) * w, Math.floor(i / 12) * h, w, h);
      this.set({ uVP: v.vp, uAlone: v.alone ? 1 : 0 });
      for (const it of v.list) {
        gl.uniform1f(u.uId.at, it.id);
        gl.uniform1f(u.uOwn.at, it.own);
        gl.uniformMatrix4fv(u.uModel.at, false, it.m ? four(it.m) : this.identity);
        gl.bindVertexArray(it.mesh.vao);
        gl.drawArrays(gl.TRIANGLES, 0, it.mesh.n);
      }
    });
    const all = new Uint8Array(tw * th * 4);
    gl.readPixels(0, 0, tw, th, gl.RGBA, gl.UNSIGNED_BYTE, all);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return views.map((_, i) => {
      const d = new Uint8Array(w * h * 4),
        x = (i % 12) * w,
        y = Math.floor(i / 12) * h;
      for (let r = 0; r < h; r++) d.set(all.subarray(((y + r) * tw + x) * 4, ((y + r) * tw + x + w) * 4), r * w * 4);
      return d;
    });
  }
  upload(d: Dynamic) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, d.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.data, 0, d.n * 8);
  }

  // scene: { solid, clear, outside, light: palette, time, snow, aurora, fade, extra lamps and points already in the buffers }
  draw(
    scene: Scene,
    cam: Camera,
    {
      w = this.canvas.width,
      h = this.canvas.height,
      slot = 'main',
      vignette = 0.75,
      glass = true,
    }: { w?: number; h?: number; slot?: string; vignette?: number; glass?: boolean } = {},
  ) {
    const gl = this.gl,
      S = this.buffers(w, h, slot),
      L = scene.light;
    const yaw = cam.yaw,
      turn = ([x, y, z]: V3): V3 => [Math.cos(yaw) * x + Math.sin(yaw) * z, y, -Math.sin(yaw) * x + Math.cos(yaw) * z];
    const sun = norm(turn(L.sun)),
      sF = sun.map((v) => -v) as V3,
      sR = norm(crs(sF, [0, 1, 0])),
      sU = crs(sR, sF);
    const sunVP = mat.mul(
      mat.ortho(10.4, 10.4, 1, 50),
      mat.view(sR, sU, sF, [sun[0] * 24, sun[1] * 24 + 2, sun[2] * 24]),
    );
    const base: Uniforms = {
      uCam: cam.pos,
      uSun: sun,
      uSunCol: L.sunCol,
      uAmbS: L.ambS,
      uAmbG: L.ambG,
      uSkyT: L.skyT,
      uSkyB: L.skyB,
      uRoomT: L.roomT,
      uRoomB: L.roomB,
      uTime: scene.time,
      uNight: L.night,
      uSnow: scene.snow,
      uField: scene.field ?? 0,
      uMoon: scene.moon,
      uAurora: scene.aurora,
      uHue: scene.hue ?? 0,
    };
    const rays: Uniforms = { uF: cam.F, uR: cam.R, uU: cam.U, uTan: cam.tan, uShift: cam.shift, uYaw: yaw };

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    this.begin(this.shadow.fb, 2048, 2048);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    this.use(this.depth, { ...base, uVP: sunVP });
    this.items(scene.solid);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    const down = mat.mul(mat.ortho(HALF, -HALF, 0, 30), mat.view([1, 0, 0], [0, 0, -1], [0, -1, 0], [0, 20, 0]));
    this.begin(this.height.fb, 256, 256);
    gl.clearColor(-1, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.use(this.depth, { ...base, uVP: down });
    this.items(scene.solid);
    this.bind(0, this.height.tex);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.begin(this.light.fb, 192, 192);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.upload(this.lamps);
    this.use(this.glow, { uVP: down, uScale: 192 / (HALF * 2) });
    gl.bindVertexArray(this.lamps.vao);
    gl.drawArrays(gl.POINTS, 0, this.lamps.n);

    this.begin(S.ms, w, h);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.depthMask(false);
    this.use(this.room, { ...base, ...rays });
    this.full();
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    this.bind(1, this.shadow.tex);
    this.bind(2, this.height.tex);
    this.bind(3, this.light.tex);
    this.bind(7, this.plaque);
    this.use(this.town, {
      ...base,
      uVP: cam.vp,
      uSunVP: sunVP,
      uShadow: 1,
      uHeight: 2,
      uGlow: 3,
      uPlaque: 7,
      uFade: scene.fade,
    });
    this.items(slot === 'shot' ? this.within(scene.solid, cam) : scene.solid);
    this.items(scene.outside);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.items(scene.clear);
    this.upload(this.points);
    this.use(this.point, { uVP: cam.vp, uScale: h / (2 * FOV) });
    gl.bindVertexArray(this.points.vao);
    gl.drawArrays(gl.POINTS, 0, this.points.n);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.ms);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.a.fb);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);

    let from = S.a;
    if (glass) {
      this.begin(S.b.fb, w, h);
      this.bind(0, S.a.tex);
      this.use(this.glass, { ...base, ...rays, uTex: 0, uHum: [0, 0, 0], ...scene.hum });
      this.full();
      from = S.b;
    }
    const sharp = from;
    S.chain.forEach((t, i) => {
      this.begin(t.fb, t.w, t.h);
      this.bind(0, from.tex);
      this.use(this.down, { uTex: 0, uPx: [1 / from.w, 1 / from.h], uFirst: i ? 0 : 1 });
      this.full();
      from = t;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = S.chain.length - 1; i > 0; i--) {
      const t = S.chain[i - 1],
        s = S.chain[i];
      this.begin(t.fb, t.w, t.h);
      this.bind(0, s.tex);
      this.use(this.up, { uTex: 0, uPx: [1 / s.w, 1 / s.h] });
      this.full();
    }
    gl.disable(gl.BLEND);
    this.begin(null, w, h);
    this.bind(0, sharp.tex);
    this.bind(4, S.chain[0].tex);
    this.use(this.screen, { uTex: 0, uBloom: 4, uTime: scene.time, uVig: vignette });
    this.full();
    gl.bindVertexArray(null);
  }
}
