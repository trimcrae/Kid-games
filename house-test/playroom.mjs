// Tiny wooden toys and picture books for the open dollhouse shelves in the
// living room. Each row fits the existing joinery of the exported model.
import * as THREE from './vendor/three.module.min.js';
import {display,tau} from './display.mjs';

const honey=0xf5a533, red=0xe24b41, pine=0x149081, navy=0x25405d, ivory=0xffedc9;
export function locomotive({add,ball,pot}) {
  const block=(x,y,z,w,h,d,c)=>add(new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z),c);
  // Old-fashioned painted locomotive with a brass bell and blue cab.
  block(0,.039,0,.364,.04,.116,red);
  block(.088,.073,0,.112,.086,.104,navy);
  block(.088,.156,0,.151,.024,.138,honey);
  for(const z of [-.053,.053])block(.088,.088,z,.067,.048,.004,0x91dcd0);
  add(new THREE.CylinderGeometry(.053,.053,.195,14).rotateZ(tau/4).translate(-.076,.104,0),pine);
  pot(-.125,.145,0,.029,.015,.057,navy);
  pot(-.125,.202,0,.033,.033,.01,red);
  ball(-.028,.157,0,.019,honey);
  for(const side of [-1,1])for(const x of [-.13,-.02,.093]) {
    ball(x,.049,side*.064,.047,navy,.047,.016);
    ball(x,.049,side*.08,.02,honey,.02,.006);
  }
}

export function fillShelves(scene) {
  const {add,ball,pot,origin,build}=display(scene,'Dollhouse library');
  const block=(x,y,z,w,h,d,c)=>add(new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z),c);
  function books(left,floor,count) {
    let x=left;
    for(let i=0;i<count;i++) {
      const w=.032+.006*(i%3),h=.172+.024*(i%4),d=.161+.015*(i%2);
      const cover=[pine,honey,red,0x7b609c,0x6db4da,navy][i%6];
      block(x+w/2,floor,.02,w,h,d,cover);
      for(const at of [.11,.20,.84])block(x+w/2,floor+at*h,.022+d/2,w,.006,.004,ivory);
      x+=w+.003;
    }
  }
  origin(1.825,0,-4.08);
  books(-.337,.083,10);
  books(-.337,.453,4);
  // Teddy with stitched paws and a honey-coloured muzzle.
  const fur=0xb26136;
  ball(.208,.171,.03,.079,fur,.094,.055);
  ball(.208,.268,.04,.079,fur,.071,.059);
  for(const side of [-1,1]) {
    const x=.208+side*.065;
    ball(x,.321,.042,.031,fur);
    ball(x,.321,.067,.018,honey,.018,.006);
    ball(.208+side*.033,.276,.094,.009,navy);
    ball(x,.116,.086,.04,fur,.033,.046);
    ball(.208+.08*side,.198,.045,.027,fur,.048,.025,.39*side);
  }
  ball(.208,.25,.096,.04,ivory,.026,.02);
  ball(.208,.26,.117,.012,navy,.009,.008);
  origin(1.889,.453,-4.04);
  locomotive({add,ball,pot});
  origin(1.825,0,-4.08);
  // The same mushroom lamp as the Nest, beside a rainbow stacking toy.
  pot(-.171,.829,.033,.035,.071,.133,ivory);
  ball(-.171,.978,.033,.121,red,.079,.111);
  for(let i=0;i<7;i++) {
    const a=i*tau/7;
    ball(-.171+.105*Math.sin(a),1.011,.033+.097*Math.cos(a),.018,ivory);
  }
  for(let j=0;j<5;j++)pot(.139,.829+j*.041,.03,.098-.013*j,.101-.013*j,.039,[red,honey,pine,0x5fb5de,navy][j]);
  ball(.139,1.054,.03,.027,honey);
  // Profiled crown moulding along the mirror and media walls, above
  // the display niches. The stepped lip casts a thin line of shade.
  for(const [x,z,width,yaw] of [[.002,-2.19,4.36,tau/4],[1.62,-4.367,3.24,0]]) {
    origin(x,2.6,z,yaw);
    block(0,-.105,.011,width,.103,.029,0xebd7b6);
    block(0,-.115,.018,width,.018,.04,0xfff0d0);
    add(new THREE.BoxGeometry(width,.075,.024).rotateX(.65).translate(0,-.048,.047),0xf8e6c8);
    block(0,-.024,.041,width,.026,.094,0xfff5df);
  }
  build({paint:new THREE.MeshStandardMaterial({roughness:.63,vertexColors:true})});
}

// Reuse the game's own illustrated meadow for the two TV screens. Until
// the local artwork is available, the original dark glass remains visible.
export function showValley(scene) {
  let screen,requested;
  return function setSeason(season){
    requested=season;
    const suffix=season==='summer'?'':'-'+season;
    const url=new URL('../games/craepets/art/meadow'+suffix+'.webp',import.meta.url);
    new THREE.ImageLoader().load(url.href,art=>{
      if(requested!==season)return;
      // The full 2560px background would take 21 MiB of GPU memory for a
      // picture that is usually under 200 pixels across in the walk.
      const canvas=document.createElement('canvas');
      canvas.width=512;
      canvas.height=Math.round(canvas.width*art.height/art.width);
      const ctx=canvas.getContext('2d');
      if(!ctx)return;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(art,0,0,canvas.width,canvas.height);
      const map=new THREE.CanvasTexture(canvas);
      map.colorSpace=THREE.SRGBColorSpace;
      if(screen){
        screen.map.dispose();
        screen.map=map;
        return;
      }
      screen=new THREE.MeshBasicMaterial({map,toneMapped:false,color:0xe8e5e5});
      for(const [x,y,z,w,h,a] of [[2.75,1.003,-4.029,.948,.53,0],[14.494,.82,-2.298,1.566,.546,-tau/4]]) {
        const panel=new THREE.PlaneGeometry(w,h);
        // Centre-crop the landscape for each aspect ratio, including the
        // unusually wide TV over the hearth.
        const uv=panel.attributes.uv, fraction=map.image.width/map.image.height*h/w;
        for(let i=0;i<uv.count;i++) uv.setY(i,.5+(uv.getY(i)-.5)*fraction);
        const image=new THREE.Mesh(panel,screen);
        image.position.set(x,y,z);
        image.rotation.y=a;
        image.name='View of the valley';
        scene.add(image);
      }
    });
  };
}
