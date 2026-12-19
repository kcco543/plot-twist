/** Original low-poly sphere mesh. All geometry is genuinely 3D, projected
 * orthographically, so mountains, trees, houses and cast rotate together.
 * No network asset, GPU context, or additional dependency is required. */
export type Angle={yaw:number;pitch:number};
export type Point={x:number;y:number;z:number};
type RGB=readonly [number,number,number];
export type PlanetTheme="new"|"western-fantasy"|"modern"|"ancient-china"|"otherworld";
export type PlanetOptions={theme?:PlanetTheme;seed?:string;detail?:number};
export type Face={a:Point;b:Point;c:Point;color:RGB;normal:Point;shell:boolean};
export const PLANET_RADIUS=.385;
const add=(a:Point,b:Point):Point=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const sub=(a:Point,b:Point):Point=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const mul=(a:Point,n:number):Point=>({x:a.x*n,y:a.y*n,z:a.z*n});
const dot=(a:Point,b:Point)=>a.x*b.x+a.y*b.y+a.z*b.z;
const cross=(a:Point,b:Point):Point=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const unit=(a:Point):Point=>mul(a,1/(Math.hypot(a.x,a.y,a.z)||1));
const midpoint=(a:Point,b:Point)=>unit(add(a,b));
const center=(a:Point,b:Point,c:Point)=>mul(add(add(a,b),c),1/3);
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a:RGB,b:RGB,t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const hash=(s:string)=>{let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);return n>>>0;};
function rand(seed:number){let n=seed;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
const palettes:Record<PlanetTheme,{sea:RGB;seaLight:RGB;land:RGB;landLight:RGB;rock:RGB;roof:RGB;tree:RGB;leaf:RGB}>={
 "new":{sea:[66,154,223],seaLight:[123,211,236],land:[114,184,100],landLight:[207,225,131],rock:[183,169,132],roof:[231,109,81],tree:[49,129,100],leaf:[124,186,91]},
 "western-fantasy":{sea:[45,104,143],seaLight:[97,170,177],land:[86,132,66],landLight:[173,195,91],rock:[153,145,139],roof:[146,66,47],tree:[34,92,62],leaf:[100,155,70]},
 "modern":{sea:[41,102,173],seaLight:[84,185,210],land:[160,171,164],landLight:[226,211,187],rock:[150,166,177],roof:[242,132,74],tree:[47,133,111],leaf:[123,190,126]},
 "ancient-china":{sea:[34,133,133],seaLight:[134,213,187],land:[111,163,123],landLight:[197,217,153],rock:[122,144,123],roof:[181,56,42],tree:[51,107,67],leaf:[190,147,99]},
 "otherworld":{sea:[50,40,117],seaLight:[99,88,187],land:[139,86,183],landLight:[232,149,188],rock:[113,82,160],roof:[243,179,102],tree:[89,143,163],leaf:[151,205,174]},
};
export function rotatePoint(x:number,y:number,z:number,{yaw,pitch}:Angle):Point {
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const a=x*cy+z*sy,b=z*cy-x*sy;
 return {x:a,y:y*cp-b*sp,z:y*sp+b*cp};
}
export function project(lat:number,lon:number,angle:Angle):Point{
 return rotatePoint(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon),angle);
}
const direction=(lat:number,lon:number):Point=>({x:Math.cos(lat)*Math.sin(lon),y:Math.sin(lat),z:Math.cos(lat)*Math.cos(lon)});
function terrain(seed:string,theme:PlanetTheme="new"){
 const next=rand(hash(seed));const centers=Array.from({length:6},()=>direction(Math.asin(next()*2-1),next()*Math.PI*2));
 // One open, sunlit central continent, with a second archipelago around the back.
 centers[0]=direction(.20,-.55);centers[1]=direction(-.55,.80);
 const phase=next()*6;
 const height=(p:Point)=>{
   let field=-1;
   centers.forEach((c,i)=>{field=Math.max(field,dot(p,c)-(i<2?.64:.83));});
   const ripple=.08*Math.sin(p.x*8+p.y*5+phase)*Math.cos(p.z*7-p.y*4)+.035*Math.sin(p.z*17+p.x*11);
   if(theme==="modern")return field+.09+ripple*.3;
   if(theme==="ancient-china")return field+ripple+.075*Math.sin(p.y*11+p.x*4);
   if(theme==="otherworld")return field+ripple*1.45-.045;
   return field+ripple;
 };
 return {height,radius:(p:Point)=>1+clamp(height(p)*.22,0,.07)};
}
export function surfaceRadius(p:Point,seed="living-planet"){return terrain(seed).radius(p);}

export function buildPlanetMesh({theme="new",seed="living-planet",detail=3}:PlanetOptions={}):Face[]{
 const p=palettes[theme],next=rand(hash(seed)),land=terrain(seed,theme),faces:Face[]=[];
 const t=(1+Math.sqrt(5))/2;
 const vertices=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(([x,y,z])=>unit({x,y,z}));
 const index=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 function face(a:Point,b:Point,c:Point,color:RGB,shell=false){
   let normal=unit(cross(sub(b,a),sub(c,a)));
   if(shell&&dot(normal,a)<0){[b,c]=[c,b];normal=mul(normal,-1);}
   faces.push({a,b,c,color,normal,shell});
 }
 const raised=(v:Point)=>mul(v,land.radius(v));
 function divide(a:Point,b:Point,c:Point,n:number){
   if(n>0){const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);divide(a,ab,ca,n-1);divide(ab,b,bc,n-1);divide(ca,bc,c,n-1);divide(ab,bc,ca,n-1);return;}
   const m=unit(center(a,b,c)),e=land.height(m),q=next();
   const col=e<0?mix(p.sea,p.seaLight,clamp(.20+q*.25+(e+.18)*.55)):
     e<.035?mix(p.landLight,[235,217,159],.45):mix(p.land,p.landLight,clamp(.15+q*.22+e*.85));
   let tone=col;
   if(e>.035&&theme==="modern")tone=mix(col,[104,120,128],Math.abs(Math.sin(m.x*20+m.y*5))<.23||Math.abs(Math.sin(m.y*20))<.23?.57:.06);
   if(e>.035&&theme==="ancient-china")tone=mix(col,[67,117,106],clamp(Math.sin(m.x*12+m.z*6)*.25));
   if(e>.035&&theme==="otherworld")tone=mix(col,[237,127,172],clamp(Math.sin(m.x*10+m.z*6)*.3));
   face(raised(a),raised(b),raised(c),tone,true);
 }
 index.forEach(([a,b,c])=>divide(vertices[a],vertices[b],vertices[c],detail));
 const placed:Point[]=[];
 function site(lat:number,lon:number){const d=direction(lat,lon);return land.height(d)>.07&&placed.every(x=>dot(x,d)<.975)?d:null;}
 function basis(d:Point){
   const east=unit(cross({x:0,y:1,z:0},d)),north=unit(cross(d,east)),base=land.radius(d);
   return (x:number,y:number,z:number)=>add(mul(d,base+z),add(mul(east,x),mul(north,y)));
 }
 function cone(d:Point,r:number,h:number,z:number,col:RGB,sides=6){
   const at=basis(d),top=at(0,0,z+h);
   for(let i=0;i<sides;i++){const a=i*Math.PI*2/sides,b=(i+1)*Math.PI*2/sides;
     face(at(Math.cos(a)*r,Math.sin(a)*r,z),at(Math.cos(b)*r,Math.sin(b)*r,z),top,mix(col,p.landLight,i%2*.12));
   }
 }
 function tree(d:Point){
   const sc=.7+next()*.45;
   cone(d,.017*sc,.075*sc,0,[115,91,69],5);
   cone(d,.067*sc,.11*sc,.03*sc,p.tree,5);
   cone(d,.052*sc,.12*sc,.085*sc,p.leaf,5);
 }
 function roundTree(d:Point){
   const at=basis(d),sc=.75+next()*.45, r=.068*sc, h=.081*sc;
   cone(d,.023*sc,.085*sc,0,[129,102,67],5);
   const top=at(0,0,h+r), bottom=at(0,0,h-r*.75);
   for(let i=0;i<6;i++){
     const a=i*Math.PI/3,b=(i+1)*Math.PI/3;
     const v=at(Math.cos(a)*r,Math.sin(a)*r,h),w=at(Math.cos(b)*r,Math.sin(b)*r,h);
     face(v,w,top,mix(p.leaf,p.landLight,.12+(i%3)*.11));
     face(w,v,bottom,mix(p.tree,p.leaf,.32));
   }
 }
 function flowerPatch(d:Point){
   const at=basis(d);
   for(let i=0;i<5;i++){
     const a=i*Math.PI*2/5,x=Math.cos(a)*.035,y=Math.sin(a)*.035;
     const c:RGB=theme==="otherworld"?[219,179,249]:[251,211,112];
     face(at(x-.013,y, .008),at(x+.013,y,.008),at(x,y+.016,.028),c);
     face(at(x+.013,y,.008),at(x,y-.016,.008),at(x,y+.016,.028),mix(c,p.roof,.2));
   }
 }
 function mountain(d:Point){
   cone(d,.105,.17,0,p.rock,5);
   cone(d,.05,.081,.09,[252,244,225],5);
 }
 function crystal(d:Point){
   const at=basis(d),r=.045,h=.15;
   const top=at(0,0,h),bottom=at(0,0,0);
   const colors:RGB[]=[[154,228,204],[106,186,211],[210,211,252]];
   for(let i=0;i<5;i++){
     const a=i*Math.PI*2/5,b=(i+1)*Math.PI*2/5;
     const v=at(Math.cos(a)*r,Math.sin(a)*r,.055),w=at(Math.cos(b)*r,Math.sin(b)*r,.055);
     face(v,w,top,colors[i%3]);face(w,v,bottom,colors[(i+1)%3]);
   }
 }
 function building(d:Point){
   const at=basis(d),w=.046,h=.053,z=.13;
   const low=[at(-w,-h,0),at(w,-h,0),at(w,h,0),at(-w,h,0)];
   const high=[at(-w,-h,z),at(w,-h,z),at(w,h,z),at(-w,h,z)];
   for(let i=0;i<4;i++){const j=(i+1)%4,c:RGB=i%2?[199,211,211]:[239,224,180];
     face(low[i],low[j],high[j],c);face(low[i],high[j],high[i],c);}
   face(high[0],high[1],high[2],p.roof);face(high[0],high[2],high[3],p.roof);
 }
 function pagoda(d:Point){
   cone(d,.047,.075,0,[243,223,176],4);
   cone(d,.084,.047,.051,p.roof,4);
   cone(d,.058,.045,.091,p.roof,4);
   cone(d,.031,.05,.13,p.roof,4);
 }
 function house(d:Point){
   const at=basis(d),w=.048,h=.072,z=.065;
   const a=at(-w,-h,0),b=at(w,-h,0),c=at(w,h,0),f=at(-w,h,0);
   const A=at(-w,-h,z),B=at(w,-h,z),C=at(w,h,z),F=at(-w,h,z);
   const ridgeA=at(0,-h,z+.047),ridgeB=at(0,h,z+.047);
   const wall:RGB=[247,229,184],shade:RGB=[218,193,155];
   function quad(a:Point,b:Point,c:Point,d:Point,col:RGB){face(a,b,c,col);face(a,c,d,col);}
   quad(a,b,B,A,wall);quad(b,c,C,B,shade);quad(c,f,F,C,wall);quad(f,a,A,F,shade);
   face(A,B,ridgeA,wall);face(C,F,ridgeB,wall);
   quad(A,ridgeA,ridgeB,F,p.roof);quad(ridgeA,B,C,ridgeB,mix(p.roof,[255,244,211],.15));
   // Contrasting door and window in the gable wall, just proud of the facade.
   quad(at(-.014,-h-.002,0),at(.014,-h-.002,0),at(.014,-h-.002,.037),at(-.014,-h-.002,.037),[91,101,88]);
   quad(at(w+.002,-.026,.025),at(w+.002,.012,.025),at(w+.002,.012,.048),at(w+.002,-.026,.048),[111,159,174]);
 }
 // Large readable landmarks, made of real projected geometry rather than tiny colour dots.
 function prism(d:Point,x:number,y:number,w:number,h:number,z:number,height:number,col:RGB){
   const at=basis(d),v=(i:number,j:number,k:number)=>at(x+i*w/2,y+j*h/2,z+k*height);
   const lo=[v(-1,-1,0),v(1,-1,0),v(1,1,0),v(-1,1,0)],hi=[v(-1,-1,1),v(1,-1,1),v(1,1,1),v(-1,1,1)];
   const quad=(a:Point,b:Point,c:Point,e:Point,k:RGB)=>{face(a,b,c,k);face(a,c,e,k)};
   for(let i=0;i<4;i++)quad(lo[i],lo[(i+1)%4],hi[(i+1)%4],hi[i],mix(col,[36,43,47],i%2*.25));
   quad(hi[0],hi[1],hi[2],hi[3],mix(col,[255,249,221],.30));
 }
 function castle(d:Point){
   prism(d,0,0,.30,.22,0,.14,[210,196,164]);
   prism(d,0,.019,.14,.13,.14,.20,[224,211,180]);
   for(const x of [-.115,.115])for(const y of [-.075,.075]){
     prism(d,x,y,.085,.085,0,.28,[194,181,157]);
     prism(d,x,y,.104,.104,.27,.032,[229,214,185]);
   }
   cone(d,.099,.091,.34,p.roof,4);
   const at=basis(d);
   face(at(-.035,-.111,.004),at(.035,-.111,.004),at(.035,-.111,.085),[61,55,49]);
   face(at(-.035,-.111,.004),at(.035,-.111,.085),at(-.035,-.111,.085),[61,55,49]);
 }
 function city(d:Point){
   prism(d,0,0,.34,.27,0,.015,[99,113,119]);
   const towers=[[-.09,-.065,.25],[.075,-.065,.35],[-.09,.075,.15],[.075,.075,.25]];
   for(const [x,y,h] of towers){
     prism(d,x,y,.116,.105,.015,h,[79,133,181]);
     for(let z=.045;z<h;z+=.039)prism(d,x,y,.121,.11,z,.009,[209,226,225]);
     prism(d,x,y,.122,.111,h+.014,.013,[234,216,186]);
   }
   prism(d,.075,-.065,.018,.018,.377,.053,[245,134,80]);
 }
 function temple(d:Point){
   prism(d,0,0,.29,.23,0,.035,[204,183,135]);
   for(let i=0;i<3;i++){
     const scale=1-i*.22,z=.035+i*.085;
     prism(d,0,0,.17*scale,.145*scale,z,.063,[246,219,163]);
     const at=basis(d),w=.15*scale,h=.125*scale;
     const corners=[at(-w,-h,z+.058),at(w,-h,z+.058),at(w,h,z+.058),at(-w,h,z+.058)],peak=at(0,0,z+.112);
     for(let j=0;j<4;j++)face(corners[j],corners[(j+1)%4],peak,mix(p.roof,[236,147,67],j%2*.2));
   }
   cone(d,.027,.063,.29,[246,187,81],5);
 }
 function giantCrystal(d:Point){
   const at=basis(d),colors:RGB[]=[[95,230,210],[217,173,249],[126,151,238]];
   for(const [x,y,h,r] of [[0,0,.34,.10],[-.115,.025,.19,.063],[.10,-.04,.24,.069]]){
     for(let i=0;i<5;i++){
       const a=i*Math.PI*2/5,b=(i+1)*Math.PI*2/5;
       const v=at(x+Math.cos(a)*r,y+Math.sin(a)*r,0),w=at(x+Math.cos(b)*r,y+Math.sin(b)*r,0);
       const v2=at(x+Math.cos(a)*r,y+Math.sin(a)*r,h*.68),w2=at(x+Math.cos(b)*r,y+Math.sin(b)*r,h*.68);
       face(v,w,w2,colors[i%3]);face(v,w2,v2,colors[i%3]);face(v2,w2,at(x,y,h),colors[(i+1)%3]);
     }
   }
 }
 if(theme!=="new"){
   for(const [lat,lon] of [[.85,-.52],[.36,-.48],[-.29,.52],[.2,2.75]]){
     const d=direction(lat,lon); if(land.height(d)<-.045)continue;placed.push(d);
     if(theme==="western-fantasy")castle(d);
     else if(theme==="modern")city(d);
     else if(theme==="ancient-china")temple(d);
     else giantCrystal(d);
   }
 }
 // Seeded decoration positions are stable across refreshes; the main world
 // gets a few visible sites immediately, with others around its far side.
 const sites=[[.65,-.58],[.25,-.95],[-.22,-.43],[.02,.57],[-.64,.45],[.8,.58],[.28,.12],[-.3,1.7]];
 for(let i=0;i<92;i++){
   const [lat,lon]=sites[i]??[Math.asin(next()*2-1),next()*Math.PI*2];
   const d=site(lat,lon);if(!d)continue;placed.push(d);
   if(theme==="modern"&&i%3!==1)building(d);
   else if(theme==="ancient-china"&&i%4===0){cone(d,.13,.25,0,p.rock,5);cone(d,.074,.16,.10,p.land,5);}
   else if(theme==="otherworld"&&i%3!==1)crystal(d);
   else if(i%9===0)mountain(d);
   else if(i%7===2||i===6) {
     if(theme==="modern")building(d);
     else if(theme==="ancient-china")pagoda(d);
     else house(d);
   } else if(i%5===3)flowerPatch(d);
   else if(i%3===1)roundTree(d);
   else tree(d);
   if(placed.length>=32)break;
 }
 if(theme==="otherworld") {
   const at=(r:number,a:number):Point=>({x:r*Math.cos(a),y:r*Math.sin(a)*.38+r*Math.cos(a)*.22,z:r*Math.sin(a)*.90});
   for(let j=0;j<64;j++){
     const a=j*Math.PI/32,b=(j+1)*Math.PI/32;
     for(const [r0,r1,c] of [[1.19,1.26,[214,176,229]],[1.30,1.35,[111,221,206]]] as [number,number,RGB][]){
       face(at(r0,a),at(r1,a),at(r1,b),c);face(at(r0,a),at(r1,b),at(r0,b),c);
     }
   }
 }
 return faces;
}
/** Fit the complete model, including high landmarks, for every rotation and seed. */
export function fitPlanetRadius(mesh:Face[],theme:PlanetTheme="new"){
 const extent=mesh.reduce((r,f)=>Math.max(r,...[f.a,f.b,f.c].map(p=>Math.hypot(p.x,p.y,p.z))),1);
 return Math.min(theme==="new"?PLANET_RADIUS:.358,.479/extent);
}
export function makePlanetRenderer(ctx:CanvasRenderingContext2D,size:number,options:PlanetOptions={}){
 const mesh=buildPlanetMesh(options),radius=size*fitPlanetRadius(mesh,options.theme),c=size/2;
 const light=unit({x:-.45,y:.7,z:.75});
 return (angle:Angle)=>{
   ctx.clearRect(0,0,size,size);
   const transform=(p:Point)=>rotatePoint(p.x,p.y,p.z,angle);
   const visible=mesh.map(f=>({f,a:transform(f.a),b:transform(f.b),c:transform(f.c),n:transform(f.normal)}))
     .filter(q=>!q.f.shell||q.n.z>-.025)
     .sort((a,b)=>(a.a.z+a.b.z+a.c.z)-(b.a.z+b.b.z+b.c.z));
   for(const q of visible){
     const brightness=.77+.23*clamp(dot(q.n,light),0,1)+.07*clamp(q.n.y,0,1);
     const rgb=q.f.color.map(n=>Math.round(clamp(n*brightness,0,255)));
     ctx.fillStyle=ctx.strokeStyle="rgb("+rgb.join(",")+")";ctx.lineWidth=.65;
     ctx.beginPath();ctx.moveTo(c+q.a.x*radius,c-q.a.y*radius);ctx.lineTo(c+q.b.x*radius,c-q.b.y*radius);ctx.lineTo(c+q.c.x*radius,c-q.c.y*radius);ctx.closePath();ctx.fill();ctx.stroke();
   }
 };
}
