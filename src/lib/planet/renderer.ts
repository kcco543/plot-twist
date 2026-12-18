/** Original procedural plush planet. No downloaded model or texture.
 * A virtual sphere is ray-projected onto a canvas; the material and inhabitants
 * share the same 3D coordinates so they turn together. No GPU dependency. */
const TAU = Math.PI * 2;
const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const hash = (x: number, y: number, z: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
function noise(x: number, y: number, z: number) {
  const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z);
  const u=smooth(0,1,x-i), v=smooth(0,1,y-j), w=smooth(0,1,z-k);
  return mix(mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v),
    mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),u),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),v),w);
}
const W=640,H=320;
type RGB = [number,number,number];
const blend=(a:RGB,b:RGB,t:number):RGB=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
let cached: Uint8ClampedArray | undefined;
/** Seamless equirectangular material sampled from isotropic 3D noise. */
function material() {
  if(cached) return cached;
  const tex=new Uint8ClampedArray(W*H*3);
  for(let j=0;j<H;j++) {
    const lat=Math.PI*(.5-(j+.5)/H), c=Math.cos(lat), y=Math.sin(lat);
    for(let i=0;i<W;i++) {
      const lon=TAU*((i+.5)/W-.5), x=c*Math.sin(lon),z=c*Math.cos(lon);
      const continent=noise(x*2.6+15,y*2.6+9,z*2.6-3)*.75+noise(x*5.4,y*5.4,z*5.4)*.25;
      let color=blend([72,132,211],[151,209,237],smooth(.23,.57,continent));
      const land=smooth(.46,.55,continent);
      const warmth=noise(x*3+6,y*3-7,z*3+9);
      const moss=blend([115,192,158],[211,233,156],smooth(.25,.73,warmth));
      color=blend(color,moss,land);
      const bloom=noise(x*4.4-2,y*4.4+12,z*4.4+3);
      color=blend(color,[255,181,153],smooth(.66,.83,bloom)*land*.92);
      const cloud=noise(x*3.5+30,y*3.5-11,z*3.5+13)*.72+noise(x*9,y*9,z*9)*.28;
      color=blend(color,[255,241,207],smooth(.57,.79,cloud)*.76);
      // Velvet/felt grain, with soft tufts at two scales.
      const grain=(noise(x*53,y*53,z*53)-.5)*24+(hash(i,j,99)-.5)*15+(noise(x*17+8,y*17,z*17)-.5)*14;
      const o=(j*W+i)*3; tex[o]=color[0]+grain; tex[o+1]=color[1]+grain; tex[o+2]=color[2]+grain;
    }
  }
  cached=tex;return tex;
}
export type Angle={yaw:number; pitch:number};
export type Point={x:number;y:number;z:number};
/** Rotate a world-space point into camera view. */
export function rotatePoint(x:number,y:number,z:number,{yaw,pitch}:Angle):Point {
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const a=x*cy+z*sy,b=z*cy-x*sy;
  return {x:a,y:y*cp-b*sp,z:y*sp+b*cp};
}
export function project(lat:number,lon:number,angle:Angle):Point {
  return rotatePoint(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon),angle);
}
export function makePlanetRenderer(ctx:CanvasRenderingContext2D,size:number) {
  const tex=material(), image=ctx.createImageData(size,size),data=image.data;
  const radius=size*.455, center=size/2;
  // Pixel normals, translucent rim, and soft stationary studio lighting.
  const visible: {o:number;x:number;y:number;z:number;light:number}[]=[];
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=(i+.5-center)/radius,y=(center-j-.5)/radius;
    const d=Math.hypot(x,y);
    const fuzzy=(hash(i,j,13)-.5)*.012;
    if(d>1.009+fuzzy)continue;
    const z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const light=.72+.36*Math.max(0,-.44*x+.58*y+.69*z)-.17*Math.max(0,.6*x-.75*y);
    const o=(j*size+i)*4;data[o+3]=255*clamp((1.008+fuzzy-d)*radius*.75);
    visible.push({o,x,y,z,light});
  }
  return (angle:Angle)=>{
    const cy=Math.cos(angle.yaw),sy=Math.sin(angle.yaw),cp=Math.cos(angle.pitch),sp=Math.sin(angle.pitch);
    for(const p of visible) {
      // inverse camera rotation, then sample material on sphere
      const yy=p.y*cp+p.z*sp, zz=p.z*cp-p.y*sp;
      const xx=p.x*cy-zz*sy,z=p.x*sy+zz*cy;
      const u=(Math.atan2(xx,z)/TAU+.5)*W;
      const v=clamp(.5-Math.asin(clamp(yy,-1,1))/Math.PI,0,.99999)*H;
      const i=(Math.floor(v)*W+(Math.floor(u)%W+W)%W)*3;
      const l=p.light, rim=(1-p.z)**3;
      data[p.o]=tex[i]*l+rim*8;data[p.o+1]=tex[i+1]*l+rim*7;data[p.o+2]=tex[i+2]*l+rim*5;
    }
    ctx.putImageData(image,0,0);
  };
}
