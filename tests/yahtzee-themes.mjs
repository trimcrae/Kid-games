import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {artwork} from '../games/yahtzee/room-assets.mjs';
import {ROOM_OPTIONS,skinForRoom} from '../games/yahtzee/themes.mjs';

const pairs={walnut:'amber',pokemon:'pikachu',minecraft:'diamond',cyberpunk:'plum',
  tron:'obsidian',christmas:'holly',hogwarts:'spellbound'};
assert.deepEqual(ROOM_OPTIONS.map(({id})=>id).sort(),Object.keys(pairs).sort());
assert.equal(skinForRoom('unknown').id,'amber');
for(const [room,skin] of Object.entries(pairs)){
  assert.equal(skinForRoom(room).id,skin);
  const scene=await readFile(new URL('../games/yahtzee/art/scenes/'+room+'.webp',import.meta.url));
  assert.equal(scene.subarray(0,4).toString(),'RIFF');
  assert.equal(scene.subarray(8,12).toString(),'WEBP');
}
console.log('Seven automatic room/dice pairs have seven valid room scenes.');

// Validate both authoring source and published Blender meshes, including an
// exact floor and continuous rim matching the existing physics coordinate contract.
const {gunzipSync}=await import('node:zlib');
const distinct=new Set();
for(const room of Object.keys(pairs)){
  const assets=new URL('../games/yahtzee/art/',import.meta.url);
  const source=await readFile(new URL(`blender/${room}.py`,assets),'utf8');
  assert.match(source,/\bplay_surface\(/);
  const file=await readFile(new URL(`rooms/${room}.room.gz`,assets));
  assert.ok(file.length<550000,`${room}: excessive compressed mesh budget`);
  const raw=gunzipSync(file);
  const size=raw.readUInt32LE(0),base=4+size;
  const h=JSON.parse(raw.toString('utf8',4,base));
  assert.equal(h.version,1);
  assert.ok(h.meshes.length>=5&&h.meshes.length<=42,`${room}: batch budget`);
  let floor=false,rim=false,total=0;
  for(const {vertices,indices,p,n,i} of h.meshes){
    assert.ok(vertices>0&&p+vertices*12+base<=raw.length);
    assert.ok(n+vertices*3+base<=raw.length);
    assert.ok(indices%3===0&&i+indices*2+base<=raw.length);
    total+=indices/3;
    const ys=new Set();
    for(let j=0;j<vertices;j++){
      const offset=base+p+j*12;
      const x=raw.readFloatLE(offset),y=raw.readFloatLE(offset+4),z=raw.readFloatLE(offset+8);
      assert.ok(Number.isFinite(x+y+z));
      if(Math.abs(x)>=6.12&&Math.abs(x)<=7&&Math.abs(z)>=2.07&&Math.abs(z)<=3.4)ys.add(Math.round(y*1000));
    }
    floor ||= ys.has(-10);
    rim ||= ys.has(421);
    for(let j=0;j<indices;j++)assert.ok(raw.readUInt16LE(base+i+j*2)<vertices);
  }
  assert.ok(floor&&rim,`${room}: play surface is not aligned to the physics`);
  assert.ok(total<70000,`${room}: triangle budget`);
  distinct.add(file.toString('base64'));
}
assert.equal(distinct.size,7);
console.log('Seven distinct Blender meshes load with correctly aligned playable floor and rim.');

// The shader projects a 36 × 30 mm field and samples an equirectangular
// panorama. A wrong aspect ratio shifts the rail or the reflection seam.
assert.deepEqual(Object.keys(artwork).sort(),Object.keys(pairs).sort());
for(const [id,files] of Object.entries(artwork)){
  assert.equal(files.length,2,id);
  const sizes=await Promise.all(files.map(async (name,index)=>{
    const file=await readFile(new URL(`../games/yahtzee/art/rooms/${name}.webp`,import.meta.url));
    assert.equal(file.toString('ascii',8,16),'WEBPVP8 ',name);
    const w=file.readUInt16LE(26)&0x3fff,h=file.readUInt16LE(28)&0x3fff;
    assert.equal(w/h,index?2:6/5,name);
    assert.ok(w>=(index?512:1920),name);
    return file.length;
  }));
  console.log(id+' projection and reflection map: '+Math.ceil((sizes[0]+sizes[1])/1024)+' KiB');
}

// The animation samples fixed-size cells. A changed crop or sheet layout
// would pull parts of adjacent poses into the frame.
const sheets={
  firelight:[208,136,8],sleigh:[320,240,1],reindeer:[192,160],
  cat:[160,128],walker:[128,176],courier:[128,176],moss:[176,176],
  blossom:[192,192],swift:[192,192],owl:[160,208]
};
for(const [name,[width,height,side=4]] of Object.entries(sheets)){
  const file=await readFile(new URL('../games/yahtzee/art/rooms/'+name+'.webp',import.meta.url));
  assert.equal(file.toString('ascii',8,12),'WEBP',name);
  const type=file.toString('ascii',12,16);
  assert.ok(type==='VP8X'||type==='VP8L',name+' needs transparency');
  const actual=type==='VP8X'?[file.readUIntLE(24,3)+1,file.readUIntLE(27,3)+1]
    :[(file.readUInt16LE(21)&16383)+1,((file.readUInt32LE(21)>>>14)&16383)+1];
  assert.deepEqual(actual,[width*side,height*side],name);
}
console.log('The Cycles fire and all character sheets match their animation frames.');
