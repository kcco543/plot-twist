import type { Angle } from "./renderer";

/** A true spherical texture projection. U is longitude, V is latitude. */
export function typeSphereUV(x: number, y: number, z: number, angle: Angle) {
  const cp = Math.cos(angle.pitch), sp = Math.sin(angle.pitch);
  const localY = y * cp + z * sp;
  const localZ = z * cp - y * sp;
  return {
    u: (((Math.atan2(x, localZ) - angle.yaw) / (2 * Math.PI) + 1.5) % 1 + 1) % 1,
    v: 0.5 - Math.asin(Math.max(-1, Math.min(1, localY))) / Math.PI,
  };
}

export const TYPE_SPHERE_RADIUS = .432;
const TEXTURE_W = 2048, TEXTURE_H = 1024;

/** Repeat the supplied wordmark around each latitude band. */
function makeTexture(mark: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_W; canvas.height = TEXTURE_H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const rows = 7, rowH = TEXTURE_H / rows, columnW = TEXTURE_W / 2;
  const markW = columnW * .90, markH = rowH * .75;
  for (let row = 0; row < rows; row++) {
    // Stagger only very slightly, leaving an intentional gap at the meridian.
    const offset = (row % 2) * columnW * .045;
    for (let col = -1; col <= 2; col++) {
      ctx.drawImage(mark, col * columnW + (columnW - markW) / 2 + offset,
        row * rowH + (rowH - markH) / 2, markW, markH);
    }
  }
  return ctx.getImageData(0, 0, TEXTURE_W, TEXTURE_H).data;
}

/** Inverse-map every visible pixel onto the texture, including the curved
 * poles and limb. Precompute geometry and refresh UVs only if pitch changes. */
export function makeTypeSphereRenderer(ctx: CanvasRenderingContext2D, size: number, mark: HTMLImageElement) {
  const texture = makeTexture(mark);
  if (!texture) return null;
  const image = ctx.createImageData(size, size), pixels = image.data;
  const radius = size * TYPE_SPHERE_RADIUS, center = size / 2;
  const indices: number[] = [], xs: number[] = [], ys: number[] = [], zs: number[] = [];
  const shading: number[] = [];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + .5 - center) / radius, y = (center - j - .5) / radius;
    const r2 = x*x + y*y;
    if (r2 > 1) continue;
    const z = Math.sqrt(1-r2);
    indices.push((j*size+i)*4); xs.push(x); ys.push(y); zs.push(z);
    shading.push(.86 + .14 * Math.max(0, -.35*x + .35*y + .87*z));
    pixels[(j*size+i)*4+3] = Math.min(255, Math.round((1-Math.sqrt(r2))*radius*255));
  }
  const u = new Float32Array(indices.length), v = new Float32Array(indices.length);
  let cachedPitch = Number.NaN;
  return (angle: Angle) => {
    if (angle.pitch !== cachedPitch) {
      cachedPitch = angle.pitch;
      for (let k=0;k<indices.length;k++) {
        const uv = typeSphereUV(xs[k],ys[k],zs[k],{yaw:0,pitch:angle.pitch});
        u[k] = uv.u * TEXTURE_W;
        v[k] = Math.max(0,Math.min(TEXTURE_H-1,uv.v*TEXTURE_H));
      }
    }
    const shift = angle.yaw / (2*Math.PI)*TEXTURE_W;
    for (let k=0;k<indices.length;k++) {
      const rawX=u[k]-shift, ix=Math.floor(rawX), fx=rawX-ix;
      const x=((ix%TEXTURE_W)+TEXTURE_W)%TEXTURE_W, x2=(x+1)%TEXTURE_W;
      const y=Math.floor(v[k]), y2=Math.min(TEXTURE_H-1,y+1), fy=v[k]-y;
      const row=y*TEXTURE_W, row2=y2*TEXTURE_W;
      const a0=texture[(row+x)*4+3]*(1-fx)+texture[(row+x2)*4+3]*fx;
      const a1=texture[(row2+x)*4+3]*(1-fx)+texture[(row2+x2)*4+3]*fx;
      const poleFade=Math.min(1, Math.min(v[k],TEXTURE_H-v[k])/24);
      const a=(a0*(1-fy)+a1*fy)/255*poleFade;
      const i = indices[k], s = shading[k];
      pixels[i] = (22 + 230*a)*s;
      pixels[i+1] = (27 + 224*a)*s;
      pixels[i+2] = (25 + 210*a)*s;
    }
    ctx.putImageData(image,0,0);
  };
}
