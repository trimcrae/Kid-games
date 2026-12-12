
const TILE=72, EDGE=34, H=EDGE/2, COLS=12;
const S=[ // visible face, outward normal, two in-face axes (CSS view basis)
  [2,[0,0,1],[1,0,0],[0,1,0]],
  [3,[1,0,0],[0,0,-1],[0,1,0]],
  [5,[0,0,-1],[-1,0,0],[0,1,0]],
  [4,[-1,0,0],[0,0,1],[0,1,0]],
  [1,[0,-1,0],[1,0,0],[0,0,1]],
  [6,[0,1,0],[1,0,0],[0,0,-1]],
];
const dots=[null,[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[1,-1],[-1,1],[1,1]],[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]];
const map=(m,[x,y,z])=>[m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z];
const color=(v,f)=>"rgb("+[255,238,205].map(x=>Math.max(0,Math.min(255,Math.round(x*v+f)))).join(",")+")";
function roundedFace(ctx,points){
  ctx.beginPath();
  for(let i=0;i<4;i++){
    const p=points[(i+3)%4],a=points[i],b=points[(i+1)%4];
    const before=[a[0]+(p[0]-a[0])*.075,a[1]+(p[1]-a[1])*.075],after=[a[0]+(b[0]-a[0])*.075,a[1]+(b[1]-a[1])*.075];
    if(i===0)ctx.moveTo(...before);else ctx.lineTo(...before);
    ctx.quadraticCurveTo(a[0],a[1],after[0],after[1]);
  }
  ctx.closePath();
}
function renderDie(ctx,m,col,row){
  const cx=col*TILE+TILE/2,cy=row*TILE+TILE/2;
  const faces=S.map(([num,n,u,v])=>[num,map(m,n),map(m,u),map(m,v)]).filter(([,n])=>n[2]>.014).sort((a,b)=>a[1][2]-b[1][2]);
  for(const [num,n,u,v] of faces){
    function xy(a,b){return [cx+n[0]*H+a*u[0]+b*v[0],cy+n[1]*H+a*u[1]+b*v[1]];}
    const corners=[xy(-H,-H),xy(H,-H),xy(H,H),xy(-H,H)];
    roundedFace(ctx,corners);
    const light=Math.max(.48,.78+(-.30*n[0]-.47*n[1]+.16*n[2])*.46);
    const band=ctx.createLinearGradient(cx-18,cy-21,cx+24,cy+24);
    band.addColorStop(0,color(light,47));band.addColorStop(.54,color(light,22));band.addColorStop(1,color(light,5));
    ctx.fillStyle=band;ctx.fill();
    ctx.lineWidth=.65;ctx.strokeStyle="rgba(77,45,28,.66)";ctx.stroke();
    for(const [j,k] of dots[num]){
      const a=j*H*.48,b=k*H*.48;
      ctx.beginPath();
      for(let l=0;l<14;l++){
        const w=l*Math.PI/7,p=xy(a+2.55*Math.cos(w),b+2.55*Math.sin(w));
        if(l===0)ctx.moveTo(...p);else ctx.lineTo(...p);
      }
      ctx.closePath();ctx.fillStyle="#282b2d";ctx.fill();
    }
  }
}
export function makeSprite(track){
  const cols=Math.min(COLS,track.length),canvas=document.createElement("canvas");
  canvas.width=cols*TILE;canvas.height=Math.ceil(track.length/cols)*TILE;
  const ctx=canvas.getContext("2d");
  if(!ctx)return null;
  track.forEach((p,i)=>renderDie(ctx,p[3],i%cols,Math.floor(i/cols)));
  const sprite=document.createElement("span");sprite.className="cube-sprite";
  const url=canvas.toDataURL("image/png");sprite.style.backgroundImage="url("+url+")";
  canvas.width=1;canvas.height=1;
  return {sprite,url,tile:TILE,frames:track.map((_,i)=>({offset:i/(track.length-1),backgroundPosition:(-(i%cols)*TILE)+"px "+(-Math.floor(i/cols)*TILE)+"px",easing:"steps(1,end)"}))};
}
