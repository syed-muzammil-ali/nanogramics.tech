// Generate the original, resolution-independent hero sculpture.
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const output = new URL('../dist/assets/nano-sculpture.svg', import.meta.url);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,n)=>a.map(v=>v*n);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/Math.hypot(...a));
function rotate([x,y,z]) {
  let a=.32,b=-.38,c=-.32;
  [y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];
  [x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];
  return [x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c),z];
}
const curve=t=>[(2+Math.cos(3*t))*Math.cos(2*t),(2+Math.cos(3*t))*Math.sin(2*t),Math.sin(3*t)];
const count=240,sides=28, rings=[];
for(let i=0;i<count;i++){
  const t=i/count*2*Math.PI, center=curve(t);
  const tangent=norm(sub(curve(t+.001),curve(t-.001)));
  const normal=norm(cross(tangent,[0,0,1])), binormal=norm(cross(tangent,normal));
  const ring=[];
  for(let j=0;j<sides;j++){
    const a=j/sides*2*Math.PI;
    const n=add(mul(normal,Math.cos(a)),mul(binormal,Math.sin(a)));
    ring.push({p:rotate(add(center,mul(n,.34))),n:rotate(n)});
  }
  rings.push(ring);
}
const project=([x,y,z])=>[550+x*125*(1+z*.025),420+y*109*(1+z*.025)];
const light=norm([-.5,-.85,1.1]), faces=[];
for(let i=0;i<count;i++)for(let j=0;j<sides;j++){
  const points=[rings[i][j],rings[(i+1)%count][j],rings[(i+1)%count][(j+1)%sides],rings[i][(j+1)%sides]];
  const normal=norm(points.reduce((s,p)=>add(s,p.n),[0,0,0]));
  const z=points.reduce((s,p)=>s+p.p[2],0)/4;
  if(normal[2]<-.12)continue;
  const d=Math.max(0,dot(normal,light)), rim=Math.pow(1-Math.abs(normal[2]),2);
  const shine=Math.pow(Math.max(0,d),9);
  const rgb=[5+35*d+125*shine+25*rim,48+125*d+74*shine+70*rim,66+113*d+55*shine+80*rim].map(v=>Math.min(255,Math.round(v)));
  const color='rgb('+rgb.join(',')+')';
  faces.push({z,svg:'<polygon points="'+points.map(p=>project(p.p).map(v=>v.toFixed(1)).join(',')).join(' ')+'" fill="'+color+'" stroke="'+color+'" stroke-width="1.2" stroke-linejoin="round"/>'});
}
faces.sort((a,b)=>a.z-b.z);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 840">
<defs>
<radialGradient id="halo"><stop stop-color="#20d4b4" stop-opacity=".28"/><stop offset=".6" stop-color="#0c9eaa" stop-opacity=".12"/><stop offset="1" stop-color="#0c9eaa" stop-opacity="0"/></radialGradient>
<linearGradient id="orbit" x2="1" y2="1"><stop stop-color="#78f8dc" stop-opacity=".1"/><stop offset=".5" stop-color="#5cebd3" stop-opacity=".7"/><stop offset="1" stop-color="#68a9ff" stop-opacity=".08"/></linearGradient>
<filter id="blur"><feGaussianBlur stdDeviation="22"/></filter>
</defs>
<ellipse cx="550" cy="425" rx="530" ry="395" fill="url(#halo)"/>
<g fill="none" stroke="url(#orbit)" stroke-width="1.3">
<ellipse cx="550" cy="425" rx="477" ry="237" transform="rotate(-23 550 425)"/>
<ellipse cx="550" cy="425" rx="490" ry="255" transform="rotate(28 550 425)" stroke-dasharray="3 9"/>
<ellipse cx="550" cy="425" rx="395" ry="330" transform="rotate(-35 550 425)" opacity=".5"/>
</g>
<ellipse cx="555" cy="704" rx="265" ry="25" fill="#18d6b0" opacity=".21" filter="url(#blur)"/>
${faces.map(f=>f.svg).join('')}
<g fill="#8afbe3"><circle cx="143" cy="557" r="4"/><circle cx="931" cy="245" r="4"/><circle cx="773" cy="716" r="3"/><circle cx="298" cy="164" r="3"/></g>
</svg>`;
await writeFile(output,svg);
console.log('Generated '+fileURLToPath(output));
