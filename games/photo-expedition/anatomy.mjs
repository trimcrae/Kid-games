// Small, rigid details are batched by the joint they follow. Lengths are
// relative to the head, foot or body so the same profiles fit every scale.
import { taperedCurve, mergeForms } from './forms.mjs';
import { contour } from './wildlife-surfaces.mjs?v=wildlife-2';

export function paint(THREE, geo, colourAt) {
  const p = geo.attributes.position, colours = [];
  for (let i = 0; i < p.count; i++) {
    const c = colourAt(Math.abs(p.getX(i)), p.getY(i), p.getZ(i));
    colours.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geo;
}

export function colouredForms(THREE, forms) {
  const colours = [];
  for (const [geo, colour] of forms) {
    const c = new THREE.Color(colour), count = geo.index?.count || geo.attributes.position.count;
    for (let i = 0; i < count; i++) colours.push(c.r, c.g, c.b);
  }
  const geo = mergeForms(THREE, forms.map(([geo]) => geo));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geo;
}

// Place eyes on the actual skull or flank at the specified height and
// longitude. Face the pupil outwards, even on narrow or flattened skulls.
export function eyes(THREE, parent, skull, size, y, z, iris) {
  skull.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(100, y, z), new THREE.Vector3(-1, 0, 0));
  const hit = ray.intersectObject(skull, false)[0];
  if (!hit) throw new Error('Eye position outside skull');
  const x = hit.point.x, forms = [];
  const angle = Math.atan2(hit.face.normal.x / skull.scale.x, hit.face.normal.z / skull.scale.z);
  for (const side of [-1, 1]) {
    const lens = (w, h, d, dx, dy, dz, colour, segments) => {
      const geo = new THREE.SphereGeometry(1, segments, Math.ceil(segments * .72));
      geo.scale(w, h, d).translate(side * dx, dy, dz).scale(size, size, size);
      geo.rotateY(side * angle).translate(side * x, y, z);
      forms.push([geo, colour]);
    };
    lens(1.12, .92, .53, 0, 0, -.13, '#241a16', 12);
    lens(.82, .79, .32, 0, 0, .22, iris, 10);
    lens(.49, .63, .18, 0, 0, .42, '#09090a', 9);
    lens(.17, .17, .06, .24, .29, .59, '#fcfffd', 6);
  }
  const mesh = new THREE.Mesh(colouredForms(THREE, forms), new THREE.MeshStandardMaterial({vertexColors:true,roughness:.14}));
  parent.add(mesh);
}

export function footShape(THREE, S, hoofed, split) {
  const forms = [];
  const pad = (x, y, z, w, h, d, colour) => {
    const geo = new THREE.SphereGeometry(1, 10, 8);
    geo.scale(w, h, d).translate(x, y, z);
    // Flatten the sole at the walk rig's exact contact plane.
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(-1, p.getY(i)));
    geo.computeVertexNormals();
    forms.push([geo, colour]);
  };
  if (S.trunk) {
    pad(0, 0, 0, 1, 1.6, 1, S.colour);
    for (let i = -2; i <= 2; i++) pad(.8*Math.sin(i*.48), -.5, .84*Math.cos(i*.48), .24, .42, .22, '#aa9f8b');
  } else if (hoofed) {
    pad(0, .43, -.06, .91, .98, .78, '#574839');
    for (const side of split ? [-1,1] : [0]) pad(side*.44, -.38, .28, split?.5:1, .94, .99, '#352c28');
  } else {
    pad(0, -.03, -.05, .93, 1.14, .83, S.colour);
    for (const i of [-1.5,-.5,.5,1.5]) pad(i*.49, -.47, .86-i*i*.12, .34, .62, .52, S.colour);
  }
  return colouredForms(THREE, forms);
}

export function muzzleDetails(THREE, S, id, h, length, bigCat, hoofed) {
  const forms = [];
  const line = (points, r, colour, tip = r) => {
    forms.push([taperedCurve(THREE,points,r,tip,7,5),colour]);
  };
  const oval = (x,y,z,w,d,l,colour) => {
    forms.push([new THREE.SphereGeometry(1,12,8).scale(w,d,l).translate(x,y,z),colour]);
  };
  const brown = '#32231e';
  const blunt = hoofed || S.boxHead;
  if (blunt) {
    const w = S.boxHead ? .54 : .38, y = S.boxHead ? -.14 : -.25;
    const colour = ({ zebra:'#3c3634', giraffe:'#b7895c', camel:'#a57953', capybara:'#755535' })[id] || '#524338';
    oval(0,y,length-.04,w,.29,.28,colour);
    for (const s of [-1,1]) {
      oval(s*w*.61,y+.07,length+.17,.068,.073,.043,brown);
      line([[s*w*.93,y-.11,length],[s*w*.64,y-.13,length+.14],[0,y-.12,length+.22]],.014,brown);
    }
  } else {
    const pale = S.belly && !S.faceWhite ? S.belly : '#ece1c9';
    if (bigCat) {
      oval(0,-.35,.73,.35,.17,.31,pale);
      for (const s of [-1,1]) {
        oval(s*.225,-.2,.87,.27,.2,.26,pale);
        line([[0,-.26,1.05],[s*.13,-.345,1.028],[s*.36,-.31,1.008]],.018,brown,.008);
        for (let i=0;i<4;i++) {
          line([[s*.28,-.15-i*.04,1.09],[s*.63,-.13-i*.065,1.16],[s*.98,-.09-i*.12,1.06]],.006,'#e5d8bd',.001);
        }
      }
    }
    oval(0,-.105,length+.055,.235,.14,.147,brown);
    for (const s of [-1,1]) oval(s*.12,-.1,length+.175,.054,.045,.024,'#12100f');
  }
  return colouredForms(THREE, forms).scale(h,h,h);
}

// Layered locks follow the crown, cheeks and throat. Vary their length
// around the jaw, keeping the whisker pads and forehead clear.
export function mane(THREE,h) {
  const forms = [];
  for (let row=0;row<2;row++) {
    for (let i=0;i<24;i++) {
      const a=(i+row*.5)*Math.PI/12, x=Math.sin(a), y=Math.cos(a);
      const length=1.19+.14*row+.1*Math.sin(i*4.5);
      const z=.04-row*.46;
      const lock=taperedCurve(THREE,[
        [x*.69,y*.75,z], [x*1.02,y*1.04-.11,z-.04],
        [x*length,y*length-.22-Math.abs(x)*.28,z-.34]
      ],.29,.008,6,6);
      const c=new THREE.Color('#58301e').lerp(new THREE.Color('#bc8140'),.4+y*.31+.13*Math.sin(i*9.4));
      forms.push([lock,c]);
    }
  }
  return colouredForms(THREE,forms).scale(h,h,h);
}

// A closed, cambered wing or flipper with a leading edge, broad shoulder
// and swept tip. Rotate a body contour so the long axis runs across span.
export function flipper(THREE, length, width, thickness, sweep, side) {
  const sections = [[0,.3,.7],[.22,.48,1],[.55,.46,.76],[.87,.29,.42],[1,0,0]];
  const geo=contour(THREE, sections.map(([t,w,h])=>[t*length,w*width,h*thickness,h*thickness,0]), 14, 10);
  geo.rotateY(side*Math.PI/2);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++) p.setZ(i,p.getZ(i)-sweep*(p.getX(i)/length)**2);
  geo.computeVertexNormals();
  return geo;
}

// Scutes have a raised lip and growth rings. Project the pattern down
// onto the shell so the vertebral row doesn't pinch at a sphere pole.
export function carapace(THREE, aquatic, width, height, length) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = aquatic ? '#d4bc75' : '#241c17';
  ctx.fillRect(0,0,512,512);
  for (let col=-2;col<=2;col++) {
    for (let row=-3;row<=3;row++) {
      const x = 256 + col*103, y = 256 + row*97 + (col%2 ? 48.5 : 0);
      for (let ring=0;ring<=7;ring++) {
        const r = 1 - ring*.114;
        ctx.beginPath();
        for (let j=0;j<6;j++) {
          const a = j*Math.PI/3;
          const px=x+Math.cos(a)*66.8*r,py=y+Math.sin(a)*54*r;
          if (j) ctx.lineTo(px,py); else ctx.moveTo(px,py);
        }
        ctx.closePath();
        const colour = new THREE.Color(aquatic?'#574c23':'#493727').lerp(new THREE.Color(aquatic?'#b19a52':'#8f7553'),ring/8);
        colour.multiplyScalar(1+.18*Math.cos(col*4+row*3));
        ctx.fillStyle='#'+colour.getHexString();ctx.fill();
        ctx.strokeStyle=ring===0?'#211d14':'rgba(44,30,19,.32)';ctx.lineWidth=ring===0?3:2;ctx.stroke();
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const bumpMap=map.clone();bumpMap.colorSpace=THREE.NoColorSpace;
  const geo = new THREE.SphereGeometry(1,40,18,0,2*Math.PI,0,Math.PI/2);
  const {position:p,uv}=geo.attributes;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    uv.setXY(i,.5+x*.49,.5+z*.49);
    p.setXYZ(i,x*width*(1+z*.075),height*y*(1-z*.08),z*length);
  }
  geo.computeVertexNormals();
  const shell=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,bumpMap,bumpScale:.018,roughness:.73}));
  shell.castShadow=true;
  return shell;
}

export function reptileHead(THREE, length, mat, aquatic = false) {
  const head = new THREE.Group();
  const profile = [[-.9,0,0,0,0],[-.45,.79,.88,.72,0],[.15,.94,.94,.78,0],
    [.72,.75,.67,.59,-.06],[1.1,.43,.32,.3,-.16],[1.21,0,0,0,-.2]];
  const skull=new THREE.Mesh(contour(THREE,profile,20,16),mat);
  head.add(skull);
  eyes(THREE,head,skull,.19,.18,.54,aquatic?'#b69244':'#725637');
  const forms=[];
  for (const s of [-1,1]) {
    forms.push([new THREE.SphereGeometry(.061,7,6).translate(.24*s,.114,1.046),'#231b13']);
    forms.push([taperedCurve(THREE,[[.82*s,-.24,.46],[.65*s,-.31,.88],[0,-.24,1.22]],.025,.02,8,4),'#231b13']);
  }
  head.add(new THREE.Mesh(colouredForms(THREE,forms),new THREE.MeshStandardMaterial({vertexColors:true})));
  head.scale.setScalar(length);
  return head;
}

// Vary cross-sections along the spine. The broad humpback jaw, the shark's
// flat rostrum and the clownfish's high back each need their own profile.
export function fishBody(THREE,S) {
  const clown = S.shape==='fish', whale=S.shape==='whale';
  const sections=clown ?
    [[-.47,.012,.052,.05,0],[-.32,.048,.092,.079,0],[-.12,.083,.18,.169,0],
      [.11,.105,.218,.194,0],[.36,.086,.16,.124,0],[.49,.035,.043,.049,-.013],[.51,0,0,0,-.012]] :
    whale ?
    [[-.48,.024,.019,.018,0],[-.32,.048,.069,.06,0],[0,.099,.112,.12,0],
      [.21,.115,.113,.116,0],[.38,.109,.076,.103,0],[.48,.061,.043,.041,0],[.5,0,0,0,0]] :
    [[-.48,.022,.033,.028,0],[-.26,.051,.064,.05,0],[.04,.099,.118,.09,0],
      [.26,.096,.105,.078,0],[.41,.076,.052,.05,-.004],[.49,.036,.017,.016,-.01],[.5,0,0,0,-.01]];
  const geo=contour(THREE,sections,clown?72:44,whale?40:22);
  paint(THREE,geo,(x,y,z)=>{
    const c=new THREE.Color(S.colour);
    if(clown) {
      const line=Math.min(Math.abs(z+.297)-.037,Math.abs(z+.012+Math.cos(y*14)*.06)-.058,Math.abs(z-.298+y*.18)-.041);
      if(line<.028)c.set('#231f21');
      if(line<.006)c.set('#fff9ed');
      return c;
    }
    const pale = new THREE.Color(S.belly);
    if (whale && z>-.04 && y<0) pale.multiplyScalar(.8+.2*Math.cos(x*395));
    return c.lerp(pale,THREE.MathUtils.smoothstep(-y,.007,.048));
  });
  return geo.scale(S.len,S.len,S.len);
}

export function morphoWing(THREE,side,len) {
  const outline=new THREE.Shape();
  outline.moveTo(0,0);
  outline.bezierCurveTo(.15,.29,.7,.74,.93,.57);
  outline.bezierCurveTo(1.08,.42,.91,.02,.65,-.054);
  outline.bezierCurveTo(.86,-.36,.46,-.6,.25,-.44);
  outline.quadraticCurveTo(.09,-.34,0,0);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(236,0,0,-184,0,134);
  const wash=ctx.createLinearGradient(0,0,.97,.23);
  wash.addColorStop(0,'#20234e');wash.addColorStop(.41,'#179eff');
  wash.addColorStop(.72,'#1e6bea');wash.addColorStop(1,'#233ca8');
  ctx.fillStyle=wash;ctx.fillRect(-.1,-.9,1.3,1.9);
  ctx.strokeStyle='#102c70';ctx.lineWidth=.009;
  for (let i=0;i<15;i++) {
    const a=i*.134-1.03;
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.quadraticCurveTo(.49,Math.sin(a)*.41,1.27*Math.cos(a),1.08*Math.sin(a));ctx.stroke();
  }
  const points=outline.getPoints(24);
  ctx.beginPath();for(const p of points)ctx.lineTo(p.x,p.y);
  ctx.closePath();ctx.strokeStyle='#141728';ctx.lineWidth=.145;ctx.stroke();
  ctx.fillStyle='#ebe2c8';
  for (let i=21;i<=35;i+=3) {
    const p=points[i];ctx.beginPath();ctx.arc(p.x*.96,p.y*.96,.014,0,Math.PI*2);ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.ShapeGeometry(outline,20);
  const {position:p,uv}=geo.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i);
    uv.setXY(i,x*236/256,(122+y*184)/256);
    p.setXYZ(i,len*x*side,len*.074*Math.sin(x*Math.PI),len*y);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,metalness:.14,roughness:.4}));
}
