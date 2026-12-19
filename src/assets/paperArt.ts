/** Original procedural paper dioramas. The 320×192 world coordinate system
 * stays intact: props are drawn at existing interaction/collision bounds.
 * Vector source is resolution-independent; no AI service or remote assets. */
import type { EnvironmentTypeId, WorldId } from "@/lib/types";
import { objectsFor } from "@/lib/stage/objects";
import { roomFor } from "@/lib/stage/room";
import { DEFAULT_AVATAR, type AvatarLook } from "@/lib/avatar/layers";

const themes = {
  "western-fantasy": { sky:"#b9d9d5", far:"#739b86", floor:"#c6c69b", wall:"#ebd8af", wood:"#85593e", dark:"#494f45", accent:"#bc654d", light:"#fff0c2", green:"#638b68" },
  modern: { sky:"#a9c9d9", far:"#7792a5", floor:"#c6c5bd", wall:"#e3dfd0", wood:"#9a8069", dark:"#43586b", accent:"#e28d69", light:"#fff0cd", green:"#738e73" },
  "ancient-china": { sky:"#d9e2d2", far:"#859d89", floor:"#cdb996", wall:"#f0e4ce", wood:"#865f49", dark:"#3e6257", accent:"#b95842", light:"#ffe5b1", green:"#77916b" },
  otherworld: { sky:"#aaa7d6", far:"#7776ad", floor:"#b7a9d0", wall:"#cfc1dc", wood:"#77668f", dark:"#49456d", accent:"#e2a0b5", light:"#fce8bd", green:"#6ab6ab" },
};
type Palette = typeof themes[WorldId];
type Pt = [number,number];
const shade = (hex:string,k:number) => {const n=parseInt(hex.slice(1),16); return "#"+[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,"0")).join("");};
const polygon = (p:Pt[], c:string, opacity=1) => `<polygon points="${p.map(q=>q.join(",")).join(" ")}" fill="${c}" opacity="${opacity}"/>`;
const rect = (x:number,y:number,w:number,h:number,c:string,rx=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}"/>`;
const line = (x:number,y:number,x2:number,y2:number,c:string,w=.7) => `<path d="M${x} ${y}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const ellipse = (x:number,y:number,rx:number,ry:number,c:string,o=1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${o}"/>`;
const svgUri=(contents:string,w=320,h=192) => "data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w*4}" height="${h*4}" viewBox="0 0 ${w} ${h}">${contents}</svg>`);
const shadow=(x:number,y:number,w:number,d:number)=>ellipse(x,y,w,d,"#302a43",.16);
const box=(x:number,y:number,w:number,h:number,c:string,d=5)=>polygon([[x,y],[x+d,y-d*.65],[x+w+d,y-d*.65],[x+w,y]],shade(c,1.18))+rect(x,y,w,h,c)+polygon([[x+w,y],[x+w+d,y-d*.65],[x+w+d,y+h-d*.65],[x+w,y+h]],shade(c,.74));
function mountain(x:number,y:number,w:number,h:number,c:string){return polygon([[x-w,y],[x-4,y-h],[x+w,y]],c)+polygon([[x-4,y-h],[x+w,y],[x+7,y]],shade(c,.77))+polygon([[x-w,y],[x-4,y-h],[x-13,y-h*.36]],shade(c,1.12));}
function tree(x:number,y:number,s:number,p:Palette,bamboo=false){return rect(x-1.5*s,y-22*s,3*s,22*s,p.wood)+ (bamboo ? [0,1,2,3].map(i=>polygon([[x,y-(13+i*7)*s],[x+(i%2?12:-12)*s,y-(18+i*7)*s],[x+(i%2?4:-4)*s,y-(10+i*7)*s]],shade(p.green,.87+i*.05))).join("") : [0,1,2].map(i=>mountain(x,y-(10+i*8)*s,(13-i*2)*s,25*s,p.green)).join(""));}
function crystal(x:number,y:number,w:number,h:number,c:string){return shadow(x,y,w*.7,2)+polygon([[x-w/2,y-5],[x-w*.39,y-h*.68],[x+2,y-h],[x+w*.48,y-h*.58],[x+w/2,y-3],[x,y]],c)+polygon([[x+2,y-h],[x+w*.48,y-h*.58],[x+w/2,y-3],[x,y]],shade(c,.7))+polygon([[x-w*.39,y-h*.68],[x+2,y-h],[x,y]],shade(c,1.17));}
function roof(x:number,y:number,w:number,p:Palette,china:boolean){return china?polygon([[x-8,y+4],[x+6,y-3],[x+w*.27,y-16],[x+w*.73,y-16],[x+w-6,y-3],[x+w+8,y+4]],p.dark)+polygon([[x+6,y-3],[x+w*.27,y-16],[x+w*.73,y-16],[x+w-6,y-3]],shade(p.dark,1.24)):polygon([[x-5,y+2],[x+w/2,y-24],[x+w+5,y+2]],p.accent)+polygon([[x+w/2,y-24],[x+w+5,y+2],[x+w/2,y+2]],shade(p.accent,.76));}
function building(x:number,y:number,w:number,h:number,p:Palette,world:WorldId,i=0){const c=i%2?p.wall:shade(p.wall,.9);let s=box(x,y-h,w,h,c,6);if(world==="ancient-china"){s+=roof(x,y-h,w,p,true)+rect(x+3,y-h+7,3,h-7,p.accent)+rect(x+w-6,y-h+7,3,h-7,p.accent);if(i%2)s+=roof(x+11,y-h-17,w-22,p,true);}
 else if(world==="otherworld"){s+=crystal(x+w*.5,y-h+4,w*.82,32,p.accent);}
 else if(world!=="modern")s+=roof(x,y-h,w,p,false);else s+=box(x-2,y-h-3,w+4,4,p.dark,5);for(let j=0;j<Math.floor(h/19);j++)for(let k=0;k<Math.floor(w/15);k++){const wx=x+5+k*15,wy=y-h+7+j*18;s+=rect(wx,wy,8,11,p.dark,1)+polygon([[wx+1,wy+1],[wx+7,wy+1],[wx+1,wy+9]],p.light,.75);}return s;}
function terrain(p:Palette,top:number){let s=rect(0,top,320,192-top,p.floor);for(let j=0;j<3;j++){const y=top+j*(192-top)/3,ny=top+(j+1)*(192-top)/3;for(let i=0;i<7;i++){const x=i*48,off=j%2?9:-7;s+=polygon([[x,y],[x+48,y],[x+24+off,ny]],shade(p.floor,.98+((i+j*3)%5)*.009))+polygon([[x,y],[x+24+off,ny],[x-24+off,ny]],shade(p.floor,.93+((i*3+j)%6)*.014));}}return s;}
function plant(x:number,y:number,w:number,h:number,p:Palette){return shadow(x,y,w*.6,3)+polygon([[x-w*.38,y-h*.32],[x+w*.38,y-h*.32],[x+w*.25,y],[x-w*.25,y]],p.wood)+polygon([[x,y-h*.32],[x+w*.38,y-h*.32],[x+w*.25,y],[x,y]],shade(p.wood,.77))+[[-.5,.62],[.44,.78],[-.25,.96],[.28,1]].map(([a,b])=>polygon([[x,y-h*.28],[x+a*w,y-h*b],[x+a*w*.23,y-h*(b+.1)]],a<0?p.green:shade(p.green,1.2))).join("");}
export function paperScene(world:WorldId,place:EnvironmentTypeId): string {
 const p=themes[world],china=world==="ancient-china",other=world==="otherworld",modern=world==="modern";let s=rect(0,0,320,192,p.sky);
 if(place==="interior"){
   s=rect(0,0,320,192,p.wall)+polygon([[0,0],[34,15],[34,106],[0,123]],shade(p.wall,.87))+polygon([[320,0],[294,15],[294,106],[320,123]],shade(p.wall,.78))+rect(34,15,260,91,shade(p.wall,1.02))+rect(0,103,320,8,p.wood)+terrain(p,111);
   for(let i=0;i<7;i++)s+=line(160+(i-3)*22,111,(i-3)*76+160,192,shade(p.floor,.89),.55);
   const wx=other?40:36,wy=other?18:14,ww=other?62:68,wh=59;
   const clip="paper-window"; s+=`<defs><clipPath id="${clip}">${other?ellipse(wx+ww/2,wy+wh/2,ww/2,wh/2,"white"):rect(wx,wy,ww,wh,"white",2)}</clipPath></defs>`+box(wx-3,wy-3,ww+6,wh+6,p.wood,2)+`<g clip-path="url(#${clip})">`+rect(wx,wy,ww,wh,p.sky)+ellipse(wx+ww*.73,wy+14,8,8,p.light)+mountain(wx+15,wy+wh,34,39,p.far)+mountain(wx+53,wy+wh,36,49,p.green)+`</g>`+line(wx+ww/2,wy,wx+ww/2,wy+wh,p.wood,2)+line(wx,wy+wh*.56,wx+ww,wy+wh*.56,p.wood,2);
   if(china){s+=rect(32,8,4,100,p.accent)+rect(292,8,4,100,p.accent)+rect(30,8,266,4,p.accent);for(let i=1;i<4;i++)s+=line(wx+i*ww/4,wy,wx+i*ww/4,wy+wh,p.wood,.9);s+=polygon([[111,20],[128,20],[131,32],[126,43],[113,43],[108,32]],p.accent)+rect(117,43,5,8,p.wood);}
   if(modern){s+=rect(111,21,20,37,shade(p.wall,.91),2)+rect(116,27,10,23,p.sky,1);s+=rect(111,62,20,2,p.dark);}
   s+=polygon([[wx+ww,wy+wh],[wx+ww+48,111],[wx+ww+88,165],[wx+24,144]],p.light,.23);
   // Wall shelf, painting and door are positioned at the interaction bounds.
   s+=box(139,other?51:42,63,4,p.wood,3);
   for(let i=0;i<7;i++)s+=box(142+i*8,other?32+(i%2)*4:24+(i%3)*3,5,other?19-(i%2)*4:18-(i%3)*3,[p.accent,p.green,p.dark,p.light][i%4],1.6);
   if(!other)s+=box(206,24,27,33,p.wood,2)+rect(209,27,21,27,p.light)+mountain(220,53,10,19,p.far);
   const dx=other?260:243,dy=other?26:28,dw=45,dh=other?88:77;
   s+=box(dx-2,dy-2,dw+4,dh+3,p.dark,3)+rect(dx,dy,dw,dh,p.wood,2)+polygon([[dx,dy],[dx+dw,dy],[dx+dw,dy+dh]],shade(p.wood,.83),.6)+rect(dx+6,dy+7,dw-12,dh-15,shade(p.wood,1.14),1)+ellipse(dx+dw-8,dy+dh*.64,2,2,p.light);
   if(!other)s+=polygon([[100,146],[210,146],[228,171],[216,176],[92,176],[84,168]],p.green)+polygon([[102,149],[208,149],[220,170],[214,173],[96,173],[92,168]],shade(p.green,1.25))+polygon([[108,152],[204,152],[214,169],[100,169]],p.green);
   const ty=other?136:128;s+=shadow(160,ty+14,31,6)+box(138,ty-22,5,36,p.wood,3)+box(177,ty-22,5,36,p.wood,3)+polygon([[136,ty-22],[145,ty-29],[176,ty-29],[184,ty-22],[182,ty-16],[138,ty-16]],shade(p.wood,1.23))+polygon([[138,ty-16],[182,ty-16],[182,ty-12],[138,ty-12]],shade(p.wood,.78))+polygon([[150,ty-24],[160,ty-27],[171,ty-24],[161,ty-20]],p.light)+crystal(174,ty-23,7,10,p.accent);
   s+=other?plant(231,165,31,45,p)+box(78,154,29,19,p.accent,4)+crystal(31,166,19,30,p.light):plant(26,142,25,48,p);
 } else {
   s+=ellipse(251,28,16,16,p.light);
   for(let i=0;i<5;i++)s+=mountain(i*85-15,124,74,72+(i*17)%48,shade(p.far,.96+i*.055));
   if(other) s+=`<ellipse cx="238" cy="39" rx="45" ry="8" transform="rotate(-23 238 39)" fill="none" stroke="${p.light}" stroke-width="2" opacity=".6"/>`;
   s+=terrain(p,130);
   if(place==="street"){
     for(let i=0;i<5;i++){const x=i*66-7; s+=building(x,138,59,modern?84+(i*19)%37:61+(i*13)%24,p,world,i);}
     s+=rect(94,50,56,18,p.dark,1)+rect(98,54,48,10,p.light,1)+rect(105,58,34,2,p.accent)+rect(186,100,28,42,p.dark,2)+rect(190,104,20,33,shade(p.wood,1.1))+rect(0,140,320,7,shade(p.floor,1.1));
     if(modern){s+=rect(0,176,320,16,shade(p.dark,1.3));for(let i=0;i<10;i++)s+=rect(i*34,183,15,1.3,p.light);}
   } else if(place==="ruins"){
     for(let i=0;i<5;i++)s+=box(40+i*53,72+(i%2)*13,18,60-(i%2)*13,shade(p.far,1.16),6);
     s+=box(93,59,136,11,shade(p.far,1.19),6)+polygon([[88,55],[160,27],[233,55]],p.far)+polygon([[160,27],[233,55],[160,55]],shade(p.far,.8));
   } else if(place==="dreamscape"){
     for(let i=0;i<5;i++){const x=30+i*66,y=62+(i*13)%47;s+=polygon([[x-24,y],[x,y-13],[x+24,y],[x+10,y+22],[x-8,y+23]],p.far)+polygon([[x,y-13],[x+24,y],[x+10,y+22]],shade(p.far,.75))+crystal(x,y,16,35,p.accent);}
   } else {
     for(let i=0;i<9;i++)s+=other?crystal(i*37+5,128,19,35+(i*11)%40,i%2?p.green:p.accent):tree(i*42-5,134,.95+(i%3)*.28,p,china);
   }
   // Draw every annotated prop directly at its existing visual bounds.
   for(const obj of objectsFor(world,place)){
    const {x0,y0,x1,y1}=obj.bounds,x=(x0+x1)/2,w=x1-x0,h=y1-y0;
    if(obj.id==="sign"||obj.id==="shop-door")continue;
    if(obj.type==="light"){s+=shadow(x,y1,8,2)+rect(x-1.5,y0+8,3,h-8,p.dark)+polygon([[x-w/2,y0+8],[x,y0],[x+w/2,y0+8],[x+w*.33,y0+18],[x-w*.33,y0+18]],p.light)+polygon([[x-w/2,y0+8],[x,y0],[x+w/2,y0+8]],p.dark);}
    else if(obj.id==="pond"){s+=polygon([[x0,y0+8],[x0+14,y0],[x1-18,y0],[x1,y0+9],[x1-14,y1],[x0+9,y1]],p.green)+polygon([[x0+9,y0+8],[x0+22,y0+2],[x1-19,y0+2],[x1-5,y0+9],[x1-16,y1-3],[x0+14,y1-3]],p.sky);}
    else if(obj.id==="house"){s+=building(x0,y1,w-5,h-13,p,world)+rect(x-4,y1-15,8,15,p.dark);}
    else if(obj.id==="steps"){for(let i=0;i<4;i++)s+=box(x0+i*4,y1-8-i*7,w-i*8,7,p.far,3);}
    else if(obj.id.includes("mushroom")){s+=shadow(x,y1,w*.5,2)+box(x-3,y0+h*.35,6,h*.62,p.light,2)+polygon([[x-w/2,y0+h*.5],[x-w*.34,y0+h*.12],[x,y0],[x+w*.36,y0+h*.14],[x+w/2,y0+h*.5],[x,y0+h*.6]],p.accent)+polygon([[x,y0],[x+w*.36,y0+h*.14],[x+w/2,y0+h*.5],[x,y0+h*.6]],shade(p.accent,.76));}
    else s+=crystal(x,y1,w*.82,h,p.accent);
   }
   for(const ob of roomFor(world,place).obstacles){if(objectsFor(world,place).some(o=>o.collider===ob.id))continue;const x=(ob.x0+ob.x1)/2,w=ob.x1-ob.x0,y=ob.y1;s+=ob.id.includes("bush")?mountain(x,y,w/2,15,p.green):crystal(x,y,w*.85,15,other?p.green:p.far);}
 }
 return svgUri(s);
}

const presets: Partial<AvatarLook>[]=[
 {},{hairColor:"#ad7450",hairFront:"side",topColor:"#c37658"},{hairColor:"#292f39",hairFront:"curtain",hairBack:"long",topColor:"#6e8ea7",dress:"simple",dressColor:"#6e8ea7"},{skin:"#b97959",hairColor:"#302625",hairFront:"spiky",topColor:"#a39763"},{hairColor:"#aaa7b5",hairFront:"swept",coat:"cloak",coatColor:"#786d9f"},{hairColor:"#c08a3e",hairFront:"fringe",hairBack:"bob",topColor:"#b75d6b"}
];
export function paperLook(index:number):AvatarLook{return {...DEFAULT_AVATAR,...presets[((index%6)+6)%6]};}
/** Small static folded-paper portrait and sprite, shared with in-game model palette. */
export function paperPerson(look:AvatarLook,portrait=false):string{
 const skin=look.skin,hair=look.hairColor,shirt=look.dress!=="none"?look.dressColor:look.coat!=="none"?look.coatColor:look.topColor;
 let s=portrait?rect(0,0,32,32,"#eeeadd"):"";
 s+=shadow(16,29,9,1.6)+box(10,22,5,6,look.bottomColor,1.5)+box(17,22,5,6,look.bottomColor,1.5)+box(9,27,6,2,look.shoeColor,1)+box(17,27,6,2,look.shoeColor,1)+polygon([[10,16],[22,16],[24,24],[8,24]],shirt)+polygon([[16,16],[22,16],[24,24],[16,24]],shade(shirt,.75))+box(6,17,4,6,shirt,1)+box(22,17,4,6,shirt,1)+rect(7,23,3,2,skin)+rect(23,23,3,2,skin);
 s+=polygon([[9,4],[20,3],[25,8],[24,15],[19,19],[12,18],[7,13],[7,8]],skin)+polygon([[20,3],[25,8],[24,15],[19,19],[19,9]],shade(skin,.86));
 if(look.hairFront!=="bald")s+=polygon([[7,10],[7,6],[11,2],[21,2],[26,7],[24,11],[18,6],[13,10]],hair)+polygon([[11,2],[21,2],[26,7],[18,6]],shade(hair,1.18));
 if(look.hairBack==="long"||look.hairBack==="wavy")s+=polygon([[7,8],[7,21],[10,17],[11,8]],hair)+polygon([[24,7],[27,18],[22,21],[22,9]],shade(hair,.8));
 s+=rect(11,11,1.5,2,look.eyeColor,.4)+rect(19,11,1.5,2,look.eyeColor,.4)+line(15,15.5,17,15.5,"#9a6455",.7);
 if(look.hat!=="none")s+=polygon([[5,7],[9,5],[11,0],[22,0],[25,5],[28,7]],look.hatColor);
 return svgUri(s,32,32);
}
