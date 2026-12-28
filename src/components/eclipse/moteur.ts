/**
 * Moteur de l'interrupteur « éclipse » : une lune qui roule devant un soleil.
 *
 * Repris de la page « Bouton éclipse », qui occupait tout l'écran : le creux
 * de l'interrupteur y était taillé dans le fond de page. Ici le canvas ne
 * couvre que l'interrupteur et une marge autour, et il est transparent : hors
 * du creux, on voit la page, et seules les étincelles et les étoiles
 * débordent dans la marge, en s'effaçant vers ses bords.
 *
 * Le mouvement est celui d'Athar Finance (frontend/src/ui/eclipse/moteur.ts) ; les couleurs sont
 * celles de Taleem, et les étoiles ont huit branches.
 *
 * Repère : celui de la page d'origine, 1024 x 768 unités, y vers le bas.
 */
const SX = 694.6, SY = 379, MX0 = 351.4, TR = 343.2, RS = 126.9, RM = 134, PR = 152.5, CX = 522.9;
const ROLL = TR / RM;
const N = 1900;

/** Taille du creux en unités du repère. */
const LARGEUR_MONDE = TR + 2 * PR;
const HAUTEUR_MONDE = 2 * PR;

/** Hauteur et marge (en px CSS) d'un interrupteur de `largeur` px. La marge
 *  laisse aux étincelles et aux étoiles un peu de place autour du creux. */
export function geometrie(largeur: number) {
  return {
    hauteur: Math.round((largeur * HAUTEUR_MONDE) / LARGEUR_MONDE),
    marge: Math.round(largeur * 0.22),
  };
}

type Vec = number[];
type Palier<T> = [number, T];

const hex = (h: string): Vec => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255);
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
function cran<T>(st: Palier<T>[], x: number) {
  let i = 1;
  while (i < st.length - 1 && x > st[i][0]) i++;
  const a = st[i - 1], b = st[i];
  return { a: a[1], b: b[1], k: cl((x - a[0]) / (b[0] - a[0])) };
}
const rampV = (st: Palier<Vec>[], x: number): Vec => { const { a, b, k } = cran(st, x); return a.map((v, j) => v + (b[j] - v) * k); };
const rampS = (st: Palier<number>[], x: number): number => { const { a, b, k } = cran(st, x); return a + (b - a) * k; };
const teintes = (l: [number, string][]): Palier<Vec>[] => l.map(([a, h]) => [a, hex(h)]);

/* ---------- couleurs et courbes ---------- */
// Le manuscrit de Taleem : du papier ivoire au pétrole pour le creux, l'or pour le soleil. La dernière
// teinte est proche de --sunken la nuit (src/index.css) : le creux reste visible.
const LEFT = teintes([[0, '#dfe6e3'], [.2, '#c2d0ce'], [.35, '#9fb8b8'], [.5, '#6f979a'], [.65, '#3c6d73'], [.78, '#1f4a51'], [.9, '#173036'], [1, '#1c2f34']]);
const RIGHT = teintes([[0, '#fbf3dc'], [.2, '#efe4cf'], [.35, '#e0cfcb'], [.5, '#c8adc4'], [.65, '#a582a8'], [.78, '#74507c'], [.9, '#3c3349'], [1, '#1d3136']]);
const RIGHT2 = teintes([[0, '#fbf3dc'], [.16, '#f5e6c0'], [.28, '#ecd7bd'], [.39, '#dcc0bd'], [.48, '#caaec2'], [.54, '#b998ba'], [.62, '#a583ab'], [.69, '#8f6c98'], [.765, '#745380'], [.87, '#523c61'], [.92, '#3b3149'], [.98, '#22303a'], [1, '#1d3136']]);
const SUNC = teintes([[0, '#fbdf92'], [.39, '#f9d984'], [.54, '#f5d06c'], [.69, '#efc353'], [.765, '#e8b645'], [.88, '#d0953a'], [.92, '#b67c35'], [1, '#94602f']]);
const SUNE = teintes([[0, '#e9b741'], [.39, '#e8b43e'], [.54, '#e4ad3a'], [.69, '#dea336'], [.765, '#d59833'], [.88, '#b97d30'], [.92, '#a1682d'], [1, '#83522a']]);
const DARK: Palier<number>[] = [[0, 0], [.33, .03], [.425, .1], [.51, .2], [.59, .35], [.69, .43], [.74, .5], [.81, .58], [.87, .65], [.91, .72], [.947, .78], [.965, .9], [.985, 1], [1, 1]];

/* ---------- cratères : x, y, rayon sur le disque, face claire puis face sombre ---------- */
const A = [[588, 312, 29], [550, 331, 13], [562, 352, 9], [571, 242, 9], [285, 425, 19], [360, 445, 13], [430, 438, 8], [229, 393, 9], [219, 430, 8], [229, 449, 9], [384, 274, 8], [408, 362, 8], [358, 507, 8], [317, 544, 8], [343, 581, 20], [451, 551, 8], [420, 640, 31], [350, 656, 17], [323, 634, 8], [350, 622, 7], [551, 460, 9], [610, 508, 10], [600, 525, 8], [652, 418, 13], [680, 296, 8], [645, 603, 11], [200, 267, 9], [240, 255, 6], [165, 433, 11], [171, 444, 9], [335, 216, 6], [475, 154, 7], [533, 172, 8]];
const B = [[572, 462, 15], [481, 552, 14], [465, 519, 7], [305, 606, 10], [372, 683, 11], [405, 675, 10], [478, 690, 18], [497, 723, 9], [690, 530, 9], [695, 590, 24], [487, 216, 13], [500, 202, 8], [528, 263, 6], [497, 460, 7], [635, 207, 24], [570, 708, 6], [330, 300, 7], [420, 380, 6]];
const TA = [[.3, -.62, .3, 1], [-.12, -.33, .3, .8], [.27, .12, .22, 1], [.16, .36, .26, 1], [.2, .72, .36, 1], [-.55, -.62, .2, .7], [-.62, .45, .25, .5]];
const TB = [[-.12, .02, .42, .9], [.5, -.05, .36, 1], [.35, .6, .3, .6], [-.5, -.35, .25, .5]];
const TM = [[-.37, -.17, .34, 1.1], [.45, .55, .36, 1], [-.1, -.72, .24, .8], [-.62, .4, .2, .8]];
const obj = (x: number, y: number, a: number) => {
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  return [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)];
};
const cr: number[] = [], mr: number[][] = [];
A.forEach(([x, y, r]) => cr.push(...obj((x - 439) / 297, (y - 415) / 297, 0), r / 297));
B.forEach(([x, y, r]) => cr.push(...obj((x - 505) / 335, (y - 466) / 335, ROLL), r / 335));
TA.forEach(([x, y, r, k]) => mr.push([...obj(x, y, 0), r, k]));
TB.forEach(([x, y, r, k]) => mr.push([...obj(x, y, ROLL), r, k]));
TM.forEach(([x, y, r, k]) => mr.push([...obj(x, y, .51 * ROLL), r, k]));
const NC = cr.length / 4, NM = mr.length;
const MERS = mr.flatMap((m) => m.slice(0, 4)), MERS_K = mr.map((m) => m[4]);

/* ---------- shaders ---------- */
const H = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform vec3 uView;uniform float uD,uP,uT;uniform vec2 uM;
const vec2 S=vec2(${SX},${SY}.);const float RS=${RS},RM=${RM}.;
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
`;
/* Ce qui déborde du creux s'efface en s'éloignant de lui, en halo arrondi,
 * bien avant le bord du canvas : sinon les étincelles dessinent un rectangle.
 * `uEdge` : la marge, en unités du repère. */
const BORD = `uniform float uEdge;
float bord(){vec2 f=gl_FragCoord.xy;vec2 q=vec2(f.x,uRes.y-f.y)/uView.z+uView.xy;
  vec2 c=q-vec2(${CX},${SY}.);float sd=length(vec2(max(abs(c.x)-${(TR / 2).toFixed(1)},0.),c.y))-${PR};
  return ss(uEdge,uEdge*.1,sd);}
`;
const VQ = H + 'in vec2 a;out vec2 q;void main(){gl_Position=vec4(a,0,1);q=(vec2(a.x,-a.y)*.5+.5)*uRes/uView.z+uView.xy;}';
const NOISE = `
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
const FS = H + NOISE + `in vec2 q;out vec4 o;
uniform vec3 uL,uR,uC,uE;uniform float uCor,uFl,uIn;
void main(){
  vec2 v=q-S;float D=length(v);vec2 dir=v/max(D,.001);
  vec2 m=uM-S;float ml=length(m);vec2 mh=ml>.5?m/ml:vec2(-1,0);
  float hh=abs(dir.x*m.y-dir.y*m.x),s=dot(dir,m);
  float w=ss(RM*1.45,RM*.35,hh)*ss(0.,60.,s)*ss(s-60.,s+190.,D);
  float near=ss(.4,.86,uP)*ss(.04,.3,uD);
  float vis=mix(1.-.95*w,ss(-1.1,1.,dot(dir,-mh)),near);
  float f=min(exp(-(D-300.)/330.),mix(1.,1.42,max(uIn*ss(.1,.6,uD),.4*ss(.2,.6,uD))))*vis;
  vec3 col=mix(uL,uR,f);
  float day=1.-uD;
  col+=(vec3(.04,.052,.045)*exp(-max(D-RS,0.)/75.)+vec3(0.,.012,.006)*exp(-max(D-RS-60.,0.)/160.))*day*vis;

  /* creux du bouton */
  vec2 c=q-vec2(${CX},S.y);float bx=max(abs(c.x)-${(TR / 2).toFixed(1)},0.)*sign(c.x);
  vec2 g=vec2(bx,c.y);float gl=length(g);float sd=gl-${PR};vec2 gn=g/max(gl,.001);
  float aa=.75/uView.z;float in_=ss(aa,-aa,sd);
  float up=dot(gn,normalize(vec2(-.62,-.78)));
  float dep=-sd;
  float wall=ss(-2.,6.,dep)*ss(32.,8.,dep);
  float wallB=ss(26.,10.,dep);
  float dark=ss(.84,1.,uD);
  float lee=ss(-.25,.85,up);
  vec3 fl=col*mix(1.,.86,dark);
  fl*=1.-wall*lee*mix(mix(vec3(.33,.33,.34),vec3(.13,.17,.30),ss(420.,170.,D)),vec3(.28),ss(0.,.5,uD));
  fl*=1.-.05*ss(70.,0.,dep)*lee;
  float lum=max(-up,0.);
  fl+=wallB*ss(.1,.9,lum)*mix(uR,uL,.3)*mix(.07,.16,ss(.1,.6,uD))*(1.-.55*dark);
  float face=max(dot(gn,dir),0.)*ss(330.,130.,D);
  fl+=wallB*face*uC*uR*.17*(.25+.75*ss(0.,.5,uD)+2.2*uIn*ss(.45,.75,uD))*(1.-ss(.97,1.,uD))*vis;
  col=mix(col,fl,in_);
  col+=ss(2.2,0.,abs(sd-.6))*(.03+.05*lum)*mix(uL,uR,.5)*(1.-.6*dark);

  /* contact de la lune */
  float md=length(q-uM-vec2(1.,5.))-RM;
  col*=1.-mix(.2,.34,ss(.0,.4,uD))*exp(-max(md,0.)/15.)*(1.-.8*dark);
  col*=1.-.10*exp(-max(length(q-uM-vec2(6.,12.))-RM,0.)/36.)*(1.-dark);

  /* soleil */
  float r=D/RS;float sa=ss(aa,-aa,D-RS);
  col*=1.-.05*exp(-abs(D-RS-3.)/3.)*(1.-sa);
  vec3 sun=mix(uC,uE,pow(min(r,1.),5.5)*.92);
  sun*=1.-.05*ss(.975,1.,r);
  col=mix(col,sun,sa);

  /* couronne */
  if(uCor>.001){
    vec2 mv=q-uM;float rd=max(length(mv)-RM,0.);float an=atan(mv.y,mv.x);
    vec3 pa=vec3(cos(an),sin(an),0.);
    float ray=.55+.9*pow(fbm(pa*2.3+vec3(0,0,uT*.05)),1.5)+.5*pow(ns(pa*13.+vec3(3.,1.,uT*.12)),3.);
    float k=uCor;
    float cor=exp(-rd/2.6)*.50*min(k*1.7,1.)+exp(-rd/11.)*.56*k+exp(-rd/36.)*.34*ray*k*k+exp(-rd/95.)*.05*ray*k;
    col=1.-(1.-col)*(1.-clamp(cor*vec3(.95,.925,.89),0.,1.));
  }
  /* hors du creux, la page : rien n'est peint */
  float keep=ss(aa,-aa,sd-1.4);
  float dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  o=vec4((col+(dz-.5)/255.)*keep,keep);
}`;
const FM = H + NOISE + BORD + `in vec2 q;out vec4 o;
uniform vec3 uL,uR,uC;uniform float uEs,uFl,uCor;uniform vec4 uCr[${NC}];uniform vec4 uMr[${NM}];uniform float uMk[${NM}];
void main(){
  vec2 v=(q-uM)/RM;float r=length(v);float aa=.9/(uView.z*RM);
  float a=ss(1.+aa,1.-aa,r);vec3 col=vec3(0);
  if(a>0.){
    vec2 vv=r>.999?v/r*.999:v;
    vec3 n=vec3(vv,sqrt(1.-dot(vv,vv)));
    float an=uP*${ROLL.toFixed(4)},ca=cos(an),sa=sin(an);
    vec3 b=vec3(n.x*ca-n.z*sa,n.y,n.x*sa+n.z*ca);
    vec3 wob=vec3(fbm(b*2.6),fbm(b*2.6+11.),fbm(b*2.6+23.))-.47;
    float mare=0.;for(int i=0;i<${NM};i++){float t=length(b+wob*.55-uMr[i].xyz)/uMr[i].w;mare=max(mare,uMk[i]*ss(1.55,.35,t));}
    float cloud=fbm(b*3.2+4.);
    float alb=.90-.21*min(mare,1.)-.24*(cloud-.45)+.07*(fbm(b*9.)-.47);
    vec3 bn=b;float ao=0.;
    for(int i=0;i<${NC};i++){
      vec3 e=b-uCr[i].xyz;float t=length(e)/uCr[i].w;
      if(t<1.7){vec3 tg=normalize(e-b*dot(e,b)+1e-5);
        float sl=ss(.15,.75,t)*ss(1.02,.8,t)*.62-ss(.98,1.12,t)*ss(1.65,1.15,t)*.2;
        bn-=tg*sl*.75;ao+=ss(1.,.3,t)*.05;}
    }
    float g0=fbm(b*7.);
    bn-=.05*vec3(fbm(b*7.+vec3(.05,0,0))-g0,fbm(b*7.+vec3(0,.05,0))-g0,fbm(b*7.+vec3(0,0,.05))-g0)/.05*.35;
    bn=normalize(bn);
    vec3 N=vec3(bn.x*ca+bn.z*sa,bn.y,-bn.x*sa+bn.z*ca);
    alb-=ao;
    float am=dot(N,normalize(vec3(-.28,-.72,.62)));
    float amb=.69+.31*am;amb*=mix(.72,1.,ss(0.,.45,n.z));
    float dim=mix(1.,.74,ss(.12,.45,uD))*(1.-.92*ss(.70,.985,uD));
    vec3 base=mix(uL,vec3(dot(uL,vec3(.33))),.12);
    col=base*alb*amb*dim*1.06;
    vec2 ts=S-uM;float dist=max(length(ts),1.);
    float k=.36*pow(${TR}/max(dist,40.),2.2);
    vec3 l=normalize(vec3(ts/dist,-k));
    float dl=dot(N,l);
    float lit=ss(-.12,.85,dl)*ss(4.,60.,dist);
    float str=mix(1.,.92,ss(0.,.6,uD))*(1.-.75*ss(.86,1.,uD));
    col+=lit*uC*(alb*1.05-.10)*str*mix(.42,1.25,ss(0.,.8,dl))*mix(.72,1.15,ss(.1,.6,uD));
    float es=clamp(dot(N,normalize(vec3(-.55,-.5,.68))),0.,1.);
    col+=uEs*vec3(.098,.106,.125)*(alb*1.25-.12)*pow(es,1.15);
    col+=uCor*.16*pow(clamp(r,0.,1.),26.)*vec3(.95,.93,.9);
    col=min(col,1.);
  }
  /* anneau de diamant */
  vec2 td=S-uM;vec2 th=length(td)>.5?normalize(td):vec2(1,0);
  vec2 fp=q-(uM+th*(RM-2.));float fd=length(fp);
  vec3 fx=uFl*(vec3(1.,.97,.9)*exp(-fd*fd/70.)*1.3+vec3(1.,.86,.66)*exp(-fd/17.)*.75+vec3(1.,.72,.52)*exp(-fd/75.)*.24
     +vec3(1.,.9,.75)*exp(-abs(fp.y)/1.6)*exp(-abs(fp.x)/34.)*.5);
  o=vec4(col*a+fx*bord(),a);
}`;
/* étincelles : position calculée, la traîne relie la position d'il y a 65 ms */
const VP = H + `in vec2 a;in vec4 i0;in vec4 i1;out vec2 e;out vec4 k;
uniform vec4 uO;uniform vec4 uI;
vec2 outp(float t,out float r){
  float th1=i0.x,fr=sqrt((i0.y-150.)/830.);
  float lobe=.5+.5*cos(3.*th1-2.75+.45*sin(th1*2.+1.));lobe=lobe*lobe*(3.-2.*lobe);
  float tt=max(t-(1.-lobe)*.12-i0.z*.09,0.);
  float x=min(tt/2.75,1.);
  float te=2.75*(1.-pow(1.-x,1.7))/1.7;
  float R=215.*(1.-exp(-tt/.085))+310.*te+190.*te*te;
  r=108.+R*fr*mix(mix(.70,1.,lobe),1.,ss(.10,.55,x));
  float th=th1+5.2*(x-pow(x,2.7)/2.7);
  return S+r*vec2(cos(th),-sin(th));
}
vec2 inp(float u,out float r){
  float th1=i0.x+2.4,r1=i0.y*(.90+.10*cos(3.*i0.x-1.2));
  float x=clamp(u*(1.02+.22*i0.z)-.03*i0.w,0.,1.);
  float E=pow(x,2.15);r=mix(r1,96.,E);
  float th=th1+x*2.1+x*x*x*.5;
  return S+r*vec2(cos(th),-sin(th));
}
vec3 rp(float x,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 f){x=clamp(x,0.,1.)*5.;
  return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):x<4.?mix(d,e,x-3.):mix(e,f,x-4.);}
void main(){
  bool inn=i1.w>.5;float r,r0;vec2 h,t;vec3 col;float al;float wd=1.;
  float jt=i1.x-.5;
  if(!inn){
    h=outp(uO.x,r);t=outp(max(uO.x-.062,0.),r0);
    float x=uO.x/2.75;
    col=rp(x*1.22+jt*mix(.2,.62,ss(.2,.4,x)),vec3(1.,.95,.72),vec3(.98,.80,.34),vec3(.95,.62,.36),vec3(.80,.50,.82),vec3(.34,.76,.80),vec3(.74,.94,.94));
    al=ss(100.,132.,r)*mix(1.05,.95,ss(.1,.5,x));
    float life=.66+.36*i1.y;al*=1.-ss(life-.2,life,x);
    al*=uO.y;
  }else{
    h=inp(uI.x,r);t=inp(uI.y,r0);
    float x=uI.x;float nr=ss(560.,130.,r);
    vec3 dk=rp(x*1.55+jt*.38+nr*.42*ss(.1,.5,x),vec3(.74,.94,.94),vec3(.34,.76,.80),vec3(.72,.48,.78),vec3(.92,.60,.58),vec3(.98,.74,.36),vec3(.98,.82,.38));
    vec3 lt=rp(nr*.62+x*.32-.10+jt*.42,vec3(.47,.26,.49),vec3(.06,.36,.40),vec3(.14,.50,.54),vec3(.72,.46,.12),vec3(.85,.60,.14),vec3(.93,.74,.28));
    col=mix(dk,lt,ss(.50,.26,uD));
    al=ss(100.,134.,r)*ss(.0,.05,x-.03*i1.y)*uI.z*mix(.8,.92,ss(.5,.3,uD));
    if(i1.z>mix(.8,.5,ss(.5,.25,uD)))al=0.;al*=1.15;
  }
  vec2 d=h-t;float L=length(d);vec2 u=L>.01?d/L:vec2(1,0);vec2 nn=vec2(-u.y,u.x);
  float W=(1.5+1.1*i1.y)*wd;
  float len=max(L,W);
  vec2 q=h+u*(W-(1.-a.x)*(len+2.*W))+nn*a.y*(W+1.);
  e=vec2(a.x,a.y);
  float br=.55+.75*i1.z;
  k=vec4(col,al*br);
  vec2 s=(q-uView.xy)*uView.z/uRes*2.-1.;gl_Position=vec4(s.x,-s.y,0,1);
}`;
const FP = H + BORD + `in vec2 e;in vec4 k;out vec4 o;
void main(){float w=mix(.12,1.,pow(e.x,.8));float a=ss(w,w*.35,abs(e.y))*pow(e.x,1.25)*ss(1.,.955,e.x);
  a*=k.a;float solid=ss(.75,.3,uD);
  a=min(a,1.6);float aa=min(a,1.);o=vec4(k.rgb*mix(a,aa,solid),aa*mix(.25,1.,solid))*bord();}`;
const VS = H + `in vec2 a;in vec4 i0;in vec4 i1;out vec2 e;out vec4 k;out float z;uniform float uSt;
void main(){float R=i0.z;float tw=.78+.22*sin(uT*(1.1+2.3*i1.w)+i1.w*40.);
  z=R;e=a;k=vec4(i1.rgb,i0.w*tw*ss(i1.w*.55,i1.w*.55+.45,uSt));
  vec2 q=i0.xy+a*R;vec2 s=(q-uView.xy)*uView.z/uRes*2.-1.;gl_Position=vec4(s.x,-s.y,0,1);}`;
const FT = H + BORD + `in vec2 e;in vec4 k;in float z;out vec4 o;
void main(){vec2 p=e*z;float d=length(p);
  float a=exp(-d*d/1.5);
  if(z>8.){a+=.13*exp(-d/5.5);a+=ss(22.,30.,z)*.42*(exp(-abs(p.y)/.55)*exp(-abs(p.x)/5.)+exp(-abs(p.x)/.55)*exp(-abs(p.y)/5.));
    /* les diagonales : une étoile à huit branches, comme sur les zelliges */
    vec2 g=vec2(p.x+p.y,p.x-p.y)*.7071;a+=ss(16.,26.,z)*.34*(exp(-abs(g.y)/.55)*exp(-abs(g.x)/3.6)+exp(-abs(g.x)/.55)*exp(-abs(g.y)/3.6));a*=ss(1.,.6,length(e));}
  o=vec4(k.rgb*a*k.a*bord(),0);}`;

type Programme = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export type Eclipse = {
  /** Suit un changement venu d'ailleurs (Paramètres, autre onglet, appareil),
   *  sans le renvoyer par `onBascule`. */
  suivre(sombre: boolean): void;
  detruire(): void;
};

export type OptionsEclipse = {
  canvas: HTMLCanvasElement;
  bouton: HTMLButtonElement;
  largeur: number;
  sombre: boolean;
  /** Appelé quand la lune franchit le milieu, lâchée : c'est là que la page
   *  change de thème, pendant que l'éclipse se fait. */
  onBascule(sombre: boolean): void;
};

/** Démarre l'interrupteur. `null` sans WebGL 2 : à l'appelant d'afficher un
 *  interrupteur simple. */
export function demarrerEclipse(o: OptionsEclipse): Eclipse | null {
  const { canvas: cv, bouton: btn } = o;
  const contexte = cv.getContext?.('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!contexte) return null;
  const gl: WebGL2RenderingContext = contexte;

  let sd = 7;
  const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };

  const prog = (v: string, f: string): Programme => {
    const p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const x = gl.createShader(t)!;
      gl.shaderSource(x, s); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x) ?? 'shader');
      gl.attachShader(p, x);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'i0'); gl.bindAttribLocation(p, 2, 'i1');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'programme');
    const u: Programme['u'] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i)!.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  };
  let P1: Programme, P2: Programme, P3: Programme, P4: Programme;
  let V1: WebGLVertexArrayObject, V3o: WebGLVertexArrayObject, V3i: WebGLVertexArrayObject, V4: WebGLVertexArrayObject, nStar = 0;
  const vao = (quad: number[], inst?: number[]) => {
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(quad), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    if (inst) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
      for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
    }
    return v;
  };
  function init() {
    P1 = prog(VQ, FS); P2 = prog(VQ, FM); P3 = prog(VP, FP); P4 = prog(VS, FT);
    const Q = [-1, -1, 1, -1, -1, 1, 1, 1], K = [0, -1, 1, -1, 0, 1, 1, 1];
    V1 = vao(Q); sd = 7;
    const mk = (f: number) => {
      const a: number[] = [];
      for (let i = 0; i < N; i++) { const r = Math.sqrt(rnd() * (980 * 980 - 150 * 150) + 150 * 150); a.push(rnd() * 6.28319, r, rnd(), rnd(), rnd(), rnd(), rnd(), f); }
      return a;
    };
    V3o = vao(K, mk(0)); V3i = vao(K, mk(1));
    const w = [1, .93, .78], b = [.72, .82, 1], n = [.92, .93, .96], s: number[] = [];
    const add = (x: number, y: number, R: number, i: number, c: number[]) => s.push(x, y, R, i, ...c, rnd());
    ([[275, 79, 18, .85, w], [235, 162, 20, .85, b], [726, 79, 24, .9, b], [760, 187, 26, 1, b], [963, 60, 20, .9, w], [113, 664, 32, 1.1, b], [229, 611, 20, .95, b], [37, 595, 18, .8, w], [808, 592, 20, .85, n], [855, 741, 18, .75, w], [1002, 501, 20, .85, w], [605, 540, 14, .6, w], [389, 77, 9, .6, n], [321, 145, 9, .5, w], [136, 272, 9, .55, n], [244, 239, 9, .5, w], [672, 131, 10, .6, n], [495, 172, 9, .45, n], [966, 163, 9, .45, n], [896, 262, 9, .45, n], [912, 349, 9, .45, w], [867, 97, 9, .5, n], [906, 640, 10, .5, n], [682, 648, 9, .5, n], [103, 173, 8.5, .45, n]] as [number, number, number, number, number[]][])
      .forEach((v) => add(...v));
    for (let i = 0; i < 620; i++) {
      const x = 522 + (rnd() - .5) * 2600, y = 384 + (rnd() - .5) * 2000; const k = rnd();
      const c = Math.hypot(Math.max(Math.abs(x - CX) - TR / 2, 0), y - SY) < PR + 6; if (c) continue;
      const out = x < 0 || x > 1024 || y < 0 || y > 768;
      if (out && k > .955) add(x, y, 16 + 14 * rnd(), .8, rnd() < .5 ? w : b); else add(x, y, 4, .10 + .36 * k * k, rnd() < .3 ? w : n);
    }
    nStar = s.length / 8; V4 = vao(Q, s);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }
  // Un pilote qui refuse un shader : l'interrupteur simple prendra le relais.
  try { init(); } catch { return null; }

  /* ---------- état ---------- */
  const st = {
    p: 0, v: 0, y: 0, dy: 0, goal: 0, drag: null as number | null, d: 0, dh: 0, es: 0, cor: 0, star: 0,
    tot: -1, out: -1, outA: 1, inn: -1, innA: 0, hist: [] as [number, number][], t: 0, fl: 0,
  };
  // Ouvert en sombre : la lune est déjà sur le soleil, l'éclipse faite.
  if (o.sombre) Object.assign(st, { p: 1, goal: 1, d: 1, dh: 1, tot: 10, cor: .42, es: 1, star: 1 });
  let annonce = st.goal;
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

  function step(dt: number) {
    st.t += dt;
    /* position de la lune : ressort amorti */
    const free = st.drag == null, to = free ? st.goal : st.drag!, om = free ? (st.goal ? 10.8 : 9.6) : 34;
    const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
    for (let i = 0; i < n; i++) { st.v += ((to - st.p) * om * om - 2 * om * st.v) * h; st.p += st.v * h; }
    if (free && Math.abs(to - st.p) < 1e-4 && Math.abs(st.v) < 1e-3) { st.p = to; st.v = 0; }
    st.p = cl(st.p, -.012, 1.012);
    st.y += ((free ? 0 : st.dy) - st.y) * (1 - Math.exp(-dt * 14));
    const p = cl(st.p);
    // La page change de thème quand la lune lâchée passe le milieu.
    if (free && st.goal !== annonce && Math.abs(p - st.goal) < .5) { annonce = st.goal; o.onBascule(st.goal === 1); }
    /* obscurité : tombe avec l'éclipse, revient plus lentement */
    const F = rampS(DARK, p);
    if (F >= st.d) st.d += (F - st.d) * (1 - Math.exp(-dt * 60));
    else { const op = sm(1, .7, p); const rate = (free && st.goal === 0 ? .98 : .20 * op) * Math.min(1, .4 + st.d * 3); st.d = Math.max(F, st.d - rate * dt); }
    if (F >= 1 && st.d > .995) st.d = 1;
    if (st.d < .002 && F < .002) st.d = 0;
    if (st.d >= .99) st.dh = 1; else st.dh = Math.min(st.dh, st.d);
    /* totalité */
    const full = p > .972 && st.d > .93;
    if (full) { st.tot = st.tot < 0 ? 0 : st.tot + dt; } else if (p < .93) st.tot = -1;
    const pre = .30 * sm(.87, .965, p) * (st.dh < .5 ? 1 : 0);
    const corT = st.tot < 0 ? pre : .42 + .58 * Math.exp(-Math.max(st.tot - .55, 0) / .95) * sm(-.05, .12, st.tot);
    st.cor += (corT - st.cor) * (1 - Math.exp(-dt * (st.tot < 0 ? 11 : 18)));
    const c2 = st.tot < 0 ? 0 : sm(.3, 1.7, st.tot); st.es += (c2 - st.es) * (1 - Math.exp(-dt * (c2 < st.es ? 12 : 9)));
    st.fl = sm(.86, .945, p) * (1 - sm(.966, .99, p)) * (st.dh < .5 ? 1 : 0);
    /* étincelles sortantes */
    if (st.out < 0 && st.dh < .5 && ((free && st.goal === 1 && p > .53) || p > .93)) { st.out = 0; st.outA = 1; }
    if (st.out >= 0) {
      st.out += dt;
      if ((st.goal === 0 && free) || (p < .8 && st.dh >= .5)) st.outA = Math.max(0, st.outA - dt * 3.5);
      if (st.out > 3 || st.outA <= 0) st.out = -1;
    }
    /* étincelles rentrantes */
    if (st.inn < 0 && st.dh > .6 && p < .86) { st.inn = 0; st.innA = 1; st.hist = []; }
    if (st.inn >= 0) {
      const back = free && st.goal === 1;
      if (back) st.innA = Math.max(0, st.innA - dt * 2.6); else st.innA = Math.min(1, st.innA + dt * 4);
      st.inn += dt * (free && st.goal === 0 ? .60 * (.75 + .25 * sm(0, .3, st.inn)) : .30 * sm(.93, .76, p) + .02);
      st.hist.push([st.t, st.inn]); while (st.hist.length > 2 && st.t - st.hist[1][0] > .062) st.hist.shift();
      if (st.inn > 1.12 || st.innA <= 0) st.inn = -1;
    }
    /* étoiles */
    const s = st.tot >= 0 ? sm(.9, 2.6, st.tot) : null;
    if (s != null) st.star = Math.max(st.star, s); else st.star = Math.min(st.star, sm(.62, .93, st.d));
    if (st.d < .6) st.star = 0;
  }

  /* ---------- cadrage : le creux et sa marge, rien d'autre ---------- */
  let W = 0, Hh = 0, dpr = 1, kcss = 1, view: [number, number, number] = [0, 0, 1];
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { hauteur, marge } = geometrie(o.largeur);
    kcss = o.largeur / LARGEUR_MONDE;
    W = cv.width = Math.round((o.largeur + 2 * marge) * dpr);
    Hh = cv.height = Math.round((hauteur + 2 * marge) * dpr);
    const z = kcss * dpr, m = marge / kcss;
    view = [CX - TR / 2 - PR - m, SY - PR - m, z];
  }
  function draw() {
    gl.viewport(0, 0, W, Hh);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const p = cl(st.p, -.02, 1.02), mx = MX0 + TR * p, my = SY + st.y;
    const L = rampV(LEFT, st.d), R = rampV(st.dh > .02 ? RIGHT2 : RIGHT, st.d), C = rampV(SUNC, st.dh), E = rampV(SUNE, st.dh);
    const edge = geometrie(o.largeur).marge / kcss * .95;
    const base = ({ p: pr, u }: Programme) => {
      const g = gl;
      g.useProgram(pr); g.uniform2f(u.uRes, W, Hh); g.uniform3f(u.uView, ...view);
      if (u.uD) g.uniform1f(u.uD, st.d); if (u.uP) g.uniform1f(u.uP, p); if (u.uT) g.uniform1f(u.uT, st.t); if (u.uM) g.uniform2f(u.uM, mx, my);
      if (u.uL) g.uniform3f(u.uL, L[0], L[1], L[2]); if (u.uR) g.uniform3f(u.uR, R[0], R[1], R[2]);
      if (u.uC) g.uniform3f(u.uC, C[0], C[1], C[2]); if (u.uE) g.uniform3f(u.uE, E[0], E[1], E[2]);
      if (u.uCor) g.uniform1f(u.uCor, st.cor); if (u.uFl) g.uniform1f(u.uFl, st.fl); if (u.uIn) g.uniform1f(u.uIn, st.dh > .02 ? 1 : 0);
      if (u.uEdge) g.uniform1f(u.uEdge, edge);
      return u;
    };
    base(P1); gl.bindVertexArray(V1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (st.star > .001) { const u = base(P4); gl.uniform1f(u.uSt, st.star); gl.bindVertexArray(V4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nStar); }
    if (!calm?.matches && (st.out >= 0 || st.inn >= 0)) {
      const u = base(P3);
      gl.uniform4f(u.uO, Math.max(st.out, 0), st.outA, 0, 0);
      gl.uniform4f(u.uI, Math.max(st.inn, 0), st.hist.length ? st.hist[0][1] : 0, st.innA, 0);
      if (st.out >= 0) { gl.bindVertexArray(V3o); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
      if (st.inn >= 0) { gl.bindVertexArray(V3i); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
    }
    const u = base(P2);
    gl.uniform1f(u.uEs, st.es); gl.uniform4fv(u.uCr, cr); gl.uniform4fv(u.uMr, MERS); gl.uniform1fv(u.uMk, MERS_K);
    gl.bindVertexArray(V1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const set = (g: number) => { st.goal = g; btn.setAttribute('aria-checked', String(!!g)); reveiller(); };
  btn.setAttribute('aria-checked', String(!!st.goal));

  /* ---------- son, entièrement synthétisé ---------- */
  type Snd = {
    c: AudioContext | null; m?: GainNode; b?: AudioBuffer; r?: GainNode; f?: [BiquadFilterNode, number][];
    p: number; v: number; inn: number; tot: number; seat: number; acc: number;
  };
  const snd: Snd = { c: null, p: st.p, v: 0, inn: st.inn, tot: st.tot, seat: 1, acc: 0 };
  function sonOn() {
    if (snd.c) { if (snd.c.state === 'suspended') void snd.c.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    const c = snd.c = new C(); if (c.state === 'suspended') void c.resume();
    const m = snd.m = c.createGain(); m.gain.value = 1.6;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; m.connect(lim); lim.connect(c.destination);
    const L = c.sampleRate * 3, b = snd.b = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0, l = 0; i < L; i++) { const w = Math.random() * 2 - 1; l = .72 * l + .28 * w; d[i] = l * 1.6; }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true;
    snd.r = c.createGain(); snd.r.gain.value = 0; snd.r.connect(m);
    snd.f = ([[62, .9, 1.5], [118, 2.4, 1.1], [238, 4, .85], [560, 3.4, .55], [1300, 2.6, .38]] as const).map(([f, q, a]) => {
      const x = c.createBiquadFilter(), k = c.createGain();
      x.type = 'bandpass'; x.frequency.value = f; x.Q.value = q; k.gain.value = a; s.connect(x); x.connect(k); k.connect(snd.r!);
      return [x, f] as [BiquadFilterNode, number];
    });
    s.start();
    snd.tot = st.tot; snd.inn = st.inn; snd.p = st.p;
  }
  function note(f: number, a: number, at: number, de: number, t = snd.c!.currentTime) {
    const c = snd.c!, osc = c.createOscillator(), k = c.createGain();
    osc.frequency.value = f;
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(a, t + at); k.gain.exponentialRampToValueAtTime(1e-4, t + at + de);
    osc.connect(k); k.connect(snd.m!); osc.start(t); osc.stop(t + at + de + .02);
  }
  function choc(a: number) {
    const c = snd.c!, t = c.currentTime, s = c.createBufferSource(), k = c.createGain(), h = c.createBiquadFilter();
    s.buffer = snd.b!; h.type = 'bandpass'; h.frequency.value = 1500; h.Q.value = .5;
    k.gain.setValueAtTime(a * .9, t); k.gain.exponentialRampToValueAtTime(1e-4, t + .022);
    s.connect(h); h.connect(k); k.connect(snd.m!); s.start(t, Math.random() * 2); s.stop(t + .04);
    note(141, a * .55, .002, .20); note(296, a * .20, .002, .09); note(745, a * .12, .001, .05);
  }
  function son(dt: number) {
    if (!snd.c || snd.c.state !== 'running') return;
    const t = snd.c.currentTime;
    const v = Math.abs(st.p - snd.p) / Math.max(dt, .001); snd.p = st.p; snd.v += (v - snd.v) * (1 - Math.exp(-dt * 22));
    const n = cl(snd.v / 3.2);
    snd.r!.gain.setTargetAtTime(Math.pow(n, .7) * .55, t, .02);
    for (const [x, f] of snd.f!) x.frequency.setTargetAtTime(f * (1 + .42 * n), t, .03);
    if (st.tot >= 0 && snd.tot < 0) [[104, .30, 4.2], [156, .20, 3], [208, .13, 2.3], [312, .045, 1.3], [466, .018, .9]].forEach(([f, a, d]) => note(f, a, .05, d));
    if (st.inn >= 0 && snd.inn < 0) [[208, .09, .75], [312, .06, .75], [416, .045, .6], [832, .014, .4]].forEach(([f, a, d]) => note(f, a, .03, d));
    snd.tot = st.tot; snd.inn = st.inn;
    let R = 0, F = 0, a = 0;
    if (st.out >= 0 && st.outA > .5) {
      const x = st.out;
      if (x > .1 && x < 2.3) { R = 85 * sm(.08, .2, x) * (1 - .45 * sm(1, 2.3, x)); F = 4900 * Math.exp(-.33 * x); a = .030 * (1 - .45 * sm(.6, 2.3, x)); }
    } else if (st.inn > .3 && st.innA > .5 && st.inn < 1.04) { R = 90 * sm(.28, .55, st.inn); F = 2350 * Math.exp(.95 * (st.inn - .3)); a = .012 + .020 * sm(.4, 1, st.inn); }
    snd.acc = Math.min(snd.acc + R * dt, 6);
    while (snd.acc >= 1) {
      snd.acc--;
      const f = F * Math.pow(2, (Math.random() - .5) * .95), g = a * (.4 + .6 * Math.random()), tt = t + Math.random() * .016;
      note(f, g, .002, .035 + .05 * Math.random(), tt);
      if (Math.random() < .6) note(f * 2.63, g * .28, .001, .025, tt);
    }
    const far = Math.abs(st.p - st.goal);
    if (far > .03) snd.seat = 0; else if (!snd.seat && far < .0022 && st.drag == null) { snd.seat = 1; choc(.5); }
  }

  /* ---------- toucher, souris, clavier ---------- */
  type Geste = { x: number; y: number; p: number; mv: number; lx: number; lt: number; v: number };
  let g: Geste | null = null;
  const surAppui = (e: PointerEvent) => {
    if (e.button) return;
    btn.setPointerCapture?.(e.pointerId); sonOn(); reveiller();
    g = { x: e.clientX, y: e.clientY, p: cl(st.p), mv: 0, lx: e.clientX, lt: e.timeStamp, v: 0 };
  };
  const surGlisse = (e: PointerEvent) => {
    if (!g) return;
    const k = TR * kcss, dx = e.clientX - g.x, dy = e.clientY - g.y;
    g.mv = Math.max(g.mv, Math.hypot(dx, dy));
    const q = Math.max(e.timeStamp - g.lt, 1);
    g.v = g.v * .6 + .4 * (e.clientX - g.lx) / q / k * 1000; g.lx = e.clientX; g.lt = e.timeStamp;
    if (g.mv > 5) { st.drag = cl(g.p + dx / k); st.dy = cl(dy * .35, -7, 7); reveiller(); }
  };
  // Un toucher bref bascule ; un glissé finit du côté où la lune est lancée.
  const fin = (e: PointerEvent) => {
    if (!g) return;
    const q = g; g = null;
    if (q.mv <= 5) { if (e.type === 'pointerup') set(st.goal ? 0 : 1); }
    else { const x = cl(st.p) + cl(q.v, -4, 4) * .12; set(x > .5 ? 1 : 0); }
    st.drag = null;
  };
  const surLache = (e: PointerEvent) => { sonOn(); fin(e); };
  // Clavier (Entrée, Espace) : un clic sans pointeur.
  const surClic = (e: MouseEvent) => { if (e.detail === 0) { sonOn(); set(st.goal ? 0 : 1); } };
  btn.addEventListener('pointerdown', surAppui);
  btn.addEventListener('pointermove', surGlisse);
  btn.addEventListener('pointerup', surLache);
  btn.addEventListener('pointercancel', fin);
  btn.addEventListener('click', surClic);

  /* ---------- boucle : elle s'arrête quand plus rien ne bouge ---------- */
  let raf = 0, last = 0, calme = 0, visible = true, peint = 0;
  const actif = () => st.drag != null || st.p !== st.goal || st.v !== 0 || st.out >= 0 || st.inn >= 0
    || Math.abs(st.d - rampS(DARK, cl(st.p))) > 1e-3;
  function boucle(t: number) {
    raf = 0;
    if (!visible || gl.isContextLost()) return;
    const dt = Math.min((t - (last || t)) / 1000, .05); last = t;
    step(dt); son(dt);
    calme = actif() ? 0 : calme + dt;
    // Au repos de nuit, la couronne et les étoiles vivent encore : une image
    // tous les 1/15 s suffit. De jour, plus rien ne change : on s'arrête.
    if (calme < 5 || t - peint > 66) { draw(); peint = t; }
    if (calme < 5 || st.goal === 1) raf = requestAnimationFrame(boucle);
  }
  function reveiller() { calme = 0; if (!raf && visible) { last = 0; raf = requestAnimationFrame(boucle); } }

  const io = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) reveiller(); })
    : null;
  io?.observe(cv);
  const surTaille = () => { size(); reveiller(); };
  const surPerdu = (e: Event) => { e.preventDefault(); };
  const surRetrouve = () => { init(); reveiller(); };
  cv.addEventListener('webglcontextlost', surPerdu);
  cv.addEventListener('webglcontextrestored', surRetrouve);
  window.addEventListener('resize', surTaille);

  size(); draw(); reveiller();

  return {
    suivre(sombre) {
      const g2 = sombre ? 1 : 0;
      annonce = g2;
      if (st.goal !== g2) set(g2);
    },
    detruire() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; visible = false;
      io?.disconnect();
      window.removeEventListener('resize', surTaille);
      cv.removeEventListener('webglcontextlost', surPerdu);
      cv.removeEventListener('webglcontextrestored', surRetrouve);
      btn.removeEventListener('pointerdown', surAppui);
      btn.removeEventListener('pointermove', surGlisse);
      btn.removeEventListener('pointerup', surLache);
      btn.removeEventListener('pointercancel', fin);
      btn.removeEventListener('click', surClic);
      void snd.c?.close();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
