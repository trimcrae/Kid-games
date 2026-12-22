// A cut fir, 2.1 m from the skirt to the tip of the star. The needles and
// lamps share two little procedural textures. No lights or shadow casters
// are added to the house, and nothing needs a per-frame update.
const TAU = Math.PI * 2;

function seededRandom() {
  let seed = 1225;
  function random() {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    return seed / 4294967296;
  }
  return random;
}

// Paint one feathered fir spray. Side shoots branch off the central spine,
// with a second, lighter set of needles toward the tips. DataTexture keeps
// the drawing independent of the DOM (including the Node layout tests).
export function firSpray(THREE, random = seededRandom()) {
  const w = 256, h = 128;
  const data = new Uint8Array(w * h * 4);
  function stroke(x, y, dx, dy, width, value) {
    const count = Math.ceil(Math.hypot(dx, dy));
    for (let j = 0; j <= count; j++) {
      const t = j / count, r = width * (1 - .64 * t);
      const u = Math.round(x + t * dx), v = Math.round(y + t * dy);
      for (let a = -Math.ceil(r); a <= r; a++) for (let b = -Math.ceil(r); b <= r; b++) {
        if (a*a+b*b > r*r || u+a < 0 || u+a >= w || v+b < 0 || v+b >= h) continue;
        const at = ((v+b)*w + u+a)*4, c = value + 25*t;
        data[at] = c * .9; data[at+1] = c; data[at+2] = c * .9; data[at+3] = 255;
      }
    }
  }
  stroke(2,64,248,0,5,124);
  for (let i=0; i<12; i++) for (const sign of [-1,1]) {
    const x = 5 + i*19 + 4*random(), taper = 1-x/256;
    const dx = 18 + taper*22, dy = sign*(6 + 39*taper)*(.86 + .16*random());
    stroke(x,64,dx,dy,3,146);
    for (let j=0; j<30; j++) {
      const t = j/30, length = (10+11*random())*(1-.44*t);
      const angle = Math.atan2(dy,dx) + (j%2 ? 1 : -1)*(.52+.7*random());
      stroke(x+t*dx,64+t*dy,length*Math.cos(angle),length*Math.sin(angle),
        1.36+random(),124+52*random()+50*t);
    }
  }
  const map = new THREE.DataTexture(data,w,h);
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// The string bulbs are one batch of additive, depth-tested points. A
// small, almost white filament is surrounded by a soft halo of colour.
export function bulbMap(THREE) {
  const size = 64, data = new Uint8Array(size*size*4);
  for (let i=0; i<size*size; i++) {
    const d = Math.hypot(i%size-31.5, Math.floor(i/size)-31.5) / 32;
    data[i*4] = data[i*4+1] = data[i*4+2] = 255;
    data[i*4+3] = Math.round(255*Math.min(1, Math.exp(-95*d*d) + .27*Math.exp(-8*d*d)));
  }
  const map = new THREE.DataTexture(data,size,size);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Light bouncing off the electric bulbs tints the shaded side of each
// ornament, present and wagon. Use the painted colour of the surface to
// preserve the pattern, without a new shadow or light for each bulb.
export function illuminatedPaint(THREE,options={}) {
  const material=new THREE.MeshStandardMaterial({vertexColors:true,...options});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.33,0.245,0.19)*diffuseColor.rgb;');
  };
  return material;
}

export function christmasTree(THREE, textures = {}) {
  const tree = new THREE.Group();
  tree.name = 'Christmas tree';
  const random = seededRandom();
  const polar = (angle,r,y) => new THREE.Vector3(Math.sin(angle)*r,y,Math.cos(angle)*r);
  const radius = y => .54 - (y-.35)*.322;
  function mesh(name,geometry,material) {
    const obj = new THREE.Mesh(geometry,material);
    obj.name = tree.name + ' / ' + name;
    tree.add(obj);
    return obj;
  }

  // Each whorl is offset from the last. Two curved sprays meet along the
  // spine of a bough, drooping under their own weight and lifting at the tip.
  const pos = [], uv = [], rgb = [], index = [];
  for (let row=0; row<18; row++) {
    const height = .365 + row*.084, n = 28 - row, offset = TAU*random();
    for (let i=0; i<n; i++) {
      const angle = (i + random()*.53)*TAU/n + offset;
      const y = height + .049*(random()-.5);
      const reach = radius(y)*(.975 + .16*random());
      const halfWidth = .028 + reach*4.4/n, fall = .091 + .20*reach;
      const twist = random()-.50, sweep = .45*(random()-.5);
      const tint = new THREE.Color().setHSL(.388+.061*random(), .47+.22*random(), .093+.118*random());
      for (const tilt of [twist-.6,twist+.75]) {
        for (let j=0; j<=4; j++) {
          const t = j/4, at = pos.length/3;
          const centre = polar(angle+sweep*t, reach*(.35+.65*t), y + fall*(1-t)*(1-.56*t));
          const side = polar(angle+sweep*t+TAU/4,Math.cos(tilt),Math.sin(tilt));
          for (const sign of [-1,1]) {
            const p = centre.clone().addScaledVector(side,halfWidth*sign);
            pos.push(p.x,p.y,p.z);
            uv.push(t,sign===1 ? 1 : 0);
            const shade = .19 + t*1.01 + .1*sign*Math.sign(tilt);
            rgb.push(tint.r*shade,tint.g*shade,tint.b*shade);
          }
          if (j) index.push(at-2,at-1,at,at-1,at+1,at);
        }
      }
    }
  }
  const needles = new THREE.BufferGeometry();
  needles.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  needles.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  needles.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  needles.setIndex(index);
  needles.computeVertexNormals();
  mesh('fir',needles,new THREE.MeshLambertMaterial({
    vertexColors:true,side:THREE.DoubleSide,map:textures.fir || firSpray(THREE),
    alphaTest:.32, emissive:0x071d14
  })).receiveShadow = true;

  // Bake transforms and tint into indexed batches, sharing just one
  // material per finish rather than one mesh per ornament.
  function batch() {
    const position=[], normal=[], color=[], indices=[];
    return {
      add(g,hex,centre,scale=1) {
        const at = position.length/3, c = new THREE.Color(hex);
        const attr = g.attributes;
        for (let i=0; i<attr.position.count; i++) {
          position.push(attr.position.getX(i)*scale + (centre?.x || 0),
            attr.position.getY(i)*scale + (centre?.y || 0),
            attr.position.getZ(i)*scale + (centre?.z || 0));
          normal.push(attr.normal.getX(i),attr.normal.getY(i),attr.normal.getZ(i));
          color.push(c.r,c.g,c.b);
        }
        if (g.index) for (const i of g.index.array) indices.push(at+i);
        else for (let i=0; i<attr.position.count; i++) indices.push(at+i);
        if (!centre) g.dispose();
      },
      build(name,material) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
        g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
        g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
        g.setIndex(indices);
        material.vertexColors = true;
        return mesh(name,g,material);
      }
    };
  }
  const foil = batch(), fabric = batch(), bright = batch();
  const gold = 0xffbd40;
  fabric.add(new THREE.CylinderGeometry(.023,.074,1.82,10).translate(0,.92,0),0x623724);
  // A dense dark centre lies behind the first few layers of needles.
  fabric.add(new THREE.ConeGeometry(.323,1.45,16).translate(0,1.125,0),0x083425);

  // Velvet tree skirt with concentric gold braid and a snowy hem.
  for (const [radius,depth,paint] of [[.635,.008,0xffedc2],[.595,.010,0xac1435],
    [.55,.012,gold],[.536,.014,0xa61139],[.43,.016,0x740e26]]) {
    fabric.add(new THREE.CylinderGeometry(radius,radius,depth,48).translate(0,depth/2+.00005,0),paint);
  }
  const wrap = [0x087d7a,0xbe143e,0x2460ae,0xd52e29,0x43634c,0x99144f];
  for (let i=0; i<6; i++) {
    const a=i*TAU/6+.25;
    const centre=polar(a,.405,.016), twist = a+.49*random()-.26;
    const w=.19+.114*random(), d=.164+.084*random(), h=.11+.105*random();
    const ribbon = i%2 ? gold : 0xffedbb;
    function place(g) {
      return g.rotateY(twist).translate(centre.x,centre.y,centre.z);
    }
    function box(target,width,height,depth,y,paint) {
      target.add(place(new THREE.BoxGeometry(width,height,depth).translate(0,y,0)),paint);
    }
    // Bake contact shadows into the skirt to anchor the boxes without a shadow pass.
    fabric.add(place(new THREE.RingGeometry(.01,.126,20).rotateX(-Math.PI/2)
      .scale(w/.19,1,d/.19).translate(0,.0005,0)),0x590e24);
    box(fabric,w,h,d,h/2,wrap[i]);
    box(fabric,w+.009,.036,d+.009,h-.017,wrap[i]);
    box(foil,w+.012,h+.004,.031,h/2,ribbon);
    box(foil,.031,h+.006,d+.012,h/2,ribbon);
    for (const sign of [-1,1]) {
      const loop = new THREE.TorusGeometry(.031,.007,4,12);
      loop.scale(1,.48,1).rotateZ(.45*sign).translate(.032*sign,h+.022,0);
      foil.add(place(loop),ribbon);
    }
    foil.add(place(new THREE.SphereGeometry(.017,7,5).translate(0,h+.015,0)),ribbon);
  }

  // String the bulbs along a loose spiral, with shallow swags between hooks.
  const bulbs=[], colors=[], cable=[];
  const hues = [0xffae35,0xffeeaa,0xff2653,0x3fffb2,0xffbe3f,0x69baff];
  const count = 126;
  for (let i=0; i<=count; i++) {
    const t = i/count, a = 5.65*TAU*(.66*t+.34*t*t);
    const y = .389 + t*1.401 + .03*Math.sin(3*a);
    const p = polar(a,radius(y)+.003,y);
    cable.push(p);
    const point = polar(a,radius(y)+.018,y);
    bulbs.push(...point.toArray());
    colors.push(...new THREE.Color(hues[i%hues.length]).multiplyScalar(2.3).toArray());
  }
  fabric.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cable),count*2,.0031,4),0x8b6333);
  for (const z of [-.057,.057]) {
    bulbs.push(0,1.96,z);
    colors.push(1.2,.78,.23);
  }
  const points = new THREE.BufferGeometry();
  points.setAttribute('position',new THREE.Float32BufferAttribute(bulbs,3));
  points.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const strings = new THREE.Points(points,new THREE.PointsMaterial({
    map:textures.bulbs || bulbMap(THREE),size:.462,transparent:true,depthWrite:false,
    vertexColors:true,blending:THREE.AdditiveBlending,toneMapped:false
  }));
  strings.name='Christmas tree / fairy lights';
  tree.add(strings);

  // Different-sized hand-blown ornaments, with brass caps and glints.
  const sphere = new THREE.SphereGeometry(1,10,7);
  const cap = new THREE.CylinderGeometry(.009,.013,.018,7);
  const band = new THREE.CylinderGeometry(1.01,1.01,.12,12,1,true).rotateZ(.28);
  const spark = new THREE.OctahedronGeometry(.0058);
  for (let row=0; row<7; row++) {
    const n=10-row;
    for (let j=0; j<n; j++) {
      const y = .405 + row*.197 + .096*(random()-.5);
      const a = (j+.24*random())*TAU/n + 2.39*row;
      const p = polar(a,radius(y)+.002,y), r = .036+.019*random()-.0015*row;
      const paint=[0xff1235,gold,0xffe0b4,0x167cb6,0xb10a23][(j+row)%5];
      foil.add(sphere,paint,p,r);
      foil.add(cap,gold,new THREE.Vector3(p.x,y+r,p.z));
      if ((row+j)%3===0) foil.add(band,gold,p,r);
      const glint = p.clone().addScaledVector(polar(a-.45,.78,.6),r);
      bright.add(spark,0xffe6ac,glint);
    }
  }

  for (const part of [sphere,cap,band,spark]) part.dispose();

  // Each ridge of the folded star catches a different shade of gold.
  foil.add(new THREE.CylinderGeometry(.009,.016,.13,8).translate(0,1.845,0),gold);
  function starEdge(i) {
    const angle = i*TAU/10, r = i%2 ? .061 : .14;
    return [r*Math.sin(angle),1.96+r*Math.cos(angle),0];
  }
  for (let i=0; i<10; i++) for (const face of [-1,1]) {
    const g = new THREE.BufferGeometry();
    const vertices = [0,1.96,face*.056,...starEdge(i),...starEdge(i-face)];
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();
    bright.add(g, i%2 ? 0xffab19 : 0xffed7c);
  }
  fabric.build('presents and skirt',illuminatedPaint(THREE,{roughness:.81})).receiveShadow=true;
  foil.build('ornaments',illuminatedPaint(THREE,{roughness:.19,metalness:.38})).receiveShadow=true;
  bright.build('star',new THREE.MeshBasicMaterial({toneMapped:false}));
  return tree;
}
