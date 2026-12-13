import {skinFor} from "./themes.mjs?v=20261213-stages1";

/* Every phone frame, including the idle and landed dice, uses this exact bevelled mesh. */
const TILE=84, EDGE=46, H=EDGE/2, B=4.6, A=H-B, COLS=10;
const F=[
  [2,[0,0,1],[1,0,0],[0,1,0]],[3,[1,0,0],[0,0,-1],[0,1,0]],
  [5,[0,0,-1],[-1,0,0],[0,1,0]],[4,[-1,0,0],[0,0,1],[0,1,0]],
  [1,[0,-1,0],[1,0,0],[0,0,1]],[6,[0,1,0],[1,0,0],[0,0,-1]],
];
const DOTS=[null,[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[1,-1],[-1,1],[1,1]],[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]];
const cornerSigns=[[-1,-1],[1,-1],[1,1],[-1,1]];
const scale=(v,s)=>v.map(x=>x*s);
const sum=(a,b)=>a.map((x,i)=>x+b[i]);
const normal=v=>scale(v,1/Math.hypot(...v));
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const point=(n,u,v,x,y)=>sum(scale(n,H),sum(scale(u,x),scale(v,y)));
const map=(m,[x,y,z])=>[m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z];
const mesh=F.map(([num,n,u,v])=>({num,n,u,v,vertices:cornerSigns.map(([x,y])=>point(n,u,v,x*A,y*A))}));
// Tessellate every shared corner arc identically so no wedges or seams
// appear where the curved edges meet the spherical corners.
const N=4;
for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)for(const si of [-1,1])for(const sj of [-1,1]){
  const k=3-i-j;
  function arc(t){
    const p=[0,0,0];p[i]=si*(N-t);p[j]=sj*t;return normal(p);
  }
  function edge(n,z){
    const p=[0,0,0];p[i]=si*A+B*n[i];p[j]=sj*A+B*n[j];p[k]=z;return p;
  }
  for(let q=0;q<N;q++){
    const a=arc(q),b=arc(q+1);
    mesh.push({n:normal(sum(a,b)),normals:[a,b],vertices:[edge(a,-A),edge(b,-A),edge(b,A),edge(a,A)]});
  }
}
for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
  const center=scale([x,y,z],A);
  const at=(i,j)=>normal([x*(N-i-j),y*i,z*j]);
  function corner(normals){
    mesh.push({n:normal(sum(normals[0],sum(normals[1],normals[2]))),normals,vertices:normals.map(n=>sum(center,scale(n,B)))});
  }
  for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){
    const a=at(i,j),b=at(i+1,j),c=at(i,j+1);
    corner([a,b,c]);
    if(i+j<N-1)corner([b,at(i+1,j+1),c]);
  }
}
const LIGHT=normal([-.50,-.62,.72]), FILL=normal([.42,.17,.68]), RIM=normal([.65,-.35,-.45]), SPEC=normal([-.28,-.34,.89]), WINDOW=normal([.55,-.33,.76]);
const shade=(base,v,tint=0)=>"rgb("+base.map(x=>Math.min(255,Math.max(0,Math.round(x*v+tint)))).join(",")+")";
function brightness(n){
  return .49+.28*Math.max(0,dot(n,LIGHT))+.13*Math.max(0,dot(n,FILL))+.09*Math.max(0,dot(n,RIM))+.23*Math.pow(Math.max(0,dot(n,SPEC)),7)+.12*Math.pow(Math.max(0,dot(n,WINDOW)),16);
}
function curveLight(ctx,base,face,m,ps,cx,cy){
  const b=face.normals.map(n=>brightness(map(m,n)));
  const a=ps[0],c=ps[1],d=ps[2];
  const u=c[0]-a[0],v=c[1]-a[1],s=d[0]-a[0],t=d[1]-a[1],det=u*t-v*s;
  const mean=(b[0]+b[1]+(b[2]??b[1]))/3;
  if(Math.abs(det)<.0001)return shade(base,mean);
  const dx=b[1]-b[0],dy=(b[2]??b[1])-b[0];
  const gx=(dx*t-dy*v)/det,gy=(u*dy-s*dx)/det;
  const g2=gx*gx+gy*gy,span=Math.max(...b)-Math.min(...b);
  if(g2<.000000001||span<.004)return shade(base,mean);
  const low=Math.min(...b),high=Math.max(...b),x=cx+a[0],y=cy+a[1];
  const lo=(low-b[0])/g2,hi=(high-b[0])/g2;
  const grad=ctx.createLinearGradient(x+gx*lo,y+gy*lo,x+gx*hi,y+gy*hi);
  grad.addColorStop(0,shade(base,low));grad.addColorStop(1,shade(base,high));return grad;
}
function path(ctx,ps,cx,cy){
  ctx.beginPath();ctx.moveTo(cx+ps[0][0],cy+ps[0][1]);
  for(let i=1;i<ps.length;i++)ctx.lineTo(cx+ps[i][0],cy+ps[i][1]);
  ctx.closePath();
}
function pip(ctx,m,face,x,y,cx,cy,skin){
  function pipPath(dx,dy,r){
    const ps=[];
    for(let i=0;i<28;i++){
      const a=i*Math.PI/14;
      ps.push(map(m,point(face.n,face.u,face.v,x+dx+r*Math.cos(a),y+dy+r*Math.sin(a))));
    }
    path(ctx,ps,cx,cy);
  }
  const pixel=map(m,point(face.n,face.u,face.v,x,y));
  const gx=cx+pixel[0],gy=cy+pixel[1],well=ctx.createLinearGradient(gx-1.3,gy-2.4,gx+1.4,gy+2.6);
  [0,.52,1].forEach((n,i)=>well.addColorStop(n,skin.wells[i]));
  pipPath(0,0,3.04);ctx.fillStyle="rgba(77,55,39,.56)";ctx.fill();
  pipPath(0,.30,2.83);ctx.fillStyle="rgba(255,231,173,.72)";ctx.fill();
  pipPath(0,-.14,2.62);ctx.fillStyle=well;ctx.fill();
}
function skinDetail(ctx,m,face,cx,cy,skin,l){
  const square=(x,y,w,h)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>map(m,point(face.n,face.u,face.v,x+a*w/2,y+b*h/2)));
  const mark=(x,y,w,h,color)=>{path(ctx,square(x,y,w,h),cx,cy);ctx.fillStyle=shade(color,l);ctx.fill();};
  if(skin.style===1&&face.num!==1&&face.num!==6){
    mark(-13,0,5.2,1.8,[191,49,39]);mark(13,0,5.2,1.8,[191,49,39]);
  }else if(skin.style===2){
    const gems=[[-14,-13,3,3],[13,-14,4,3],[-15,4,2,4],[14,5,3,2],[-13,14,4,3],[13,13,4,3]];
    gems.forEach(([x,y,w,h],i)=>{if((i+face.num)%5)mark(x,y,w,h,i%2?[51,181,171]:[93,218,193]);});
  }else if(skin.style===3){
    mark(-7,-15,14,.65,[208,127,173]);mark(7,15,13,.55,[187,98,157]);
  }else if(skin.style===6){
    const gilt=[194,138,66], brass=[137,88,31];
    for(const k of [-1,1]){
      mark(0,k*16,30,.7,gilt);mark(k*16,0,.7,30,gilt);
      mark(k*13,k*13,2.8,2.8,brass);mark(k*13,k*13,1.2,1.2,gilt);
    }
  }else if(skin.style===5){
    // Embossed gilt dots and delicate foil tracks stay clear of the counting pips.
    const gold=[215,142,66];
    for(const k of [-1,1]){
      mark(0,k*16,13,.55,gold);
      mark(k*13,k*15,1.5,1.5,[249,194,105]);
    }
  }else if(skin.style===4){
    const line=[44,181,191];
    for(const k of [-1,1]){
      mark(0,k*17,34,.83,line);mark(k*17,0,.83,34,line);
    }
  }
}
function paint(ctx,m,cx,cy,finish,skin){
  const base=skin.vector[finish==="held"?1:finish==="idle"?2:0];
  const visible=[];
  for(const face of mesh){
    const n=map(m,face.n);if(n[2]<=.002)continue;
    const ps=face.vertices.map(v=>map(m,v));
    const depth=ps.reduce((s,p)=>s+p[2],0)/ps.length;
    visible.push({face,n,ps,depth});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  for(const {face,n,ps} of visible){
    path(ctx,ps,cx,cy);
    const l=brightness(n);
    let finishColor;
    if(face.normals){
      const bevel=skin.style===4?base.map((c,i)=>c*.67+[50,151,170][i]*.33):base;
      finishColor=curveLight(ctx,bevel,face,m,ps,cx,cy);
    }
    else{
      const grad=ctx.createLinearGradient(cx-27,cy-31,cx+19,cy+27);
      const gloss=Math.pow(Math.max(0,dot(n,WINDOW)),6);
      const streak=.50+n[0]*.19+n[1]*.13;
      grad.addColorStop(0,shade(base,l-.048));
      grad.addColorStop(Math.max(.05,streak-.19),shade(base,l-.022));
      grad.addColorStop(streak,shade(base,l+.012+gloss*.11,gloss*15));
      grad.addColorStop(Math.min(.96,streak+.16),shade(base,l-.005));
      grad.addColorStop(1,shade(base,l-.052));
      finishColor=grad;
    }
    ctx.fillStyle=finishColor;ctx.fill();
    // Hairline underlap hides antialias cracks without drawing dark seams.
    ctx.lineWidth=.22;ctx.strokeStyle=finishColor;ctx.stroke();
    if(face.num&&skin.style)skinDetail(ctx,m,face,cx,cy,skin,l);

  }
  for(const {face,n} of visible){
    if(!face.num||n[2]<.075)continue;
    for(const [a,b] of DOTS[face.num])pip(ctx,m,face,a*8.3,b*8.3,cx,cy,skin);
  }
}
// Use the same projection, bevel, lighting and pips for a resolution-independent hold/landing.
const svgNS="http://www.w3.org/2000/svg";
let gradientId=0;
function svgNode(name,attrs={}){
  const node=document.createElementNS(svgNS,name);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
  return node;
}
export function makeVector(projected,finish="ivory",skinId){
  const svg=svgNode("svg",{viewBox:`0 0 ${TILE} ${TILE}`,"aria-hidden":"true",class:"cube-vector"});
  const defs=svgNode("defs");svg.append(defs);
  let d="",last;
  const pen={
    beginPath(){d="";},
    moveTo(x,y){d=`M${x.toFixed(3)} ${y.toFixed(3)}`;},
    lineTo(x,y){d+=`L${x.toFixed(3)} ${y.toFixed(3)}`;},
    closePath(){d+="Z";},
    createLinearGradient(x1,y1,x2,y2){
      const id="die-light-"+(++gradientId);
      const gradient=svgNode("linearGradient",{id,x1,y1,x2,y2,gradientUnits:"userSpaceOnUse"});
      defs.append(gradient);
      return {ref:`url(#${id})`,addColorStop(offset,color){gradient.append(svgNode("stop",{offset,"stop-color":color}));}};
    },
    fill(){last=svgNode("path",{d,fill:this.fillStyle.ref||this.fillStyle});svg.append(last);},
    stroke(){last.setAttribute("stroke",this.strokeStyle.ref||this.strokeStyle);last.setAttribute("stroke-linejoin","round");last.setAttribute("stroke-width",this.lineWidth);},
  };
  paint(pen,projected[3],TILE/2,TILE/2,finish,skinFor(skinId));
  return {svg,tile:TILE,edge:EDGE};
}
export async function makeSprite(track,finish="ivory",skinId){
  const cols=Math.min(COLS,track.length),canvas=document.createElement("canvas");
  const rows=Math.ceil(track.length/cols);
  // Bound temporary decoded sheets during a five-die throw. The final pose is vector.
  const density=2;
  canvas.width=cols*TILE*density;canvas.height=rows*TILE*density;
  // This temporary sheet is read back to PNG, never drawn to the screen.
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)return null;
  ctx.scale(density,density);
  const skin=skinFor(skinId);
  track.forEach((p,i)=>paint(ctx,p[3],(i%cols)*TILE+TILE/2,Math.floor(i/cols)*TILE+TILE/2,finish,skin));
  const sprite=document.createElement("span");sprite.className="cube-sprite";
  sprite.style.backgroundSize=`${cols*TILE}px ${rows*TILE}px`;
  sprite.dataset.density=density;
  const blob=canvas.toBlob?await new Promise(resolve=>canvas.toBlob(resolve,"image/png")):null;
  const url=blob?URL.createObjectURL(blob):canvas.toDataURL("image/png");
  sprite.style.backgroundImage="url("+url+")";
  canvas.width=1;canvas.height=1;
  return {sprite,url,dispose:()=>{if(blob)URL.revokeObjectURL(url);},tile:TILE,edge:EDGE,frames:track.map((_,i)=>({offset:track.length===1?0:i/(track.length-1),backgroundPosition:(-(i%cols)*TILE)+"px "+(-Math.floor(i/cols)*TILE)+"px",easing:"steps(1,end)"}))};
}
