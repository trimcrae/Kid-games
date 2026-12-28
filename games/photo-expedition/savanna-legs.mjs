import { randomStream } from './savanna-coats.mjs?v=wildlife-4';

// The landmarks are in metres in the same frame as the torso. Profiles list
// height above ground, half width, front and back edges relative to the hip.
// The crest of the shoulder blade sits behind the shoulder joint. The rear
// silhouette runs from the croup down the hamstrings to the point of the hock.
const profiles = {
  zebra: [
    {
      hip: [.153,1.05,.513], joint: [.754,-.071], wrist: [.424,-.004],
      hoof: [.061,.041], flex: .084,
      contour: [
        [1.292,0,-.085,-.085], [1.217,.101,.087,-.201],
        [1.089,.14,.18,-.237], [.966,.16,.183,-.231],
        [.846,.155,.156,-.226], [.768,.134,.112,-.208],
        [.706,.112,.085,-.178], [.621,.082,.055,-.121],
        [.526,.054,.044,-.079], [.466,.052,.047,-.067],
        [.423,.057,.056,-.072], [.39,.05,.045,-.063],
        [.355,.04,.024,-.058], [.296,.035,.011,-.063],
        [.213,.034,-.001,-.077], [.17,.044,-.001,-.098],
        [.146,.045,.004,-.1], [.119,.038,.015,-.076],
        [.091,.04,.033,-.061], [.07,.048,.047,-.06],
        [.042,.043,.047,-.043]
      ]
    },
    {
      hip: [.16,1.04,-.55], joint: [.731,.093], wrist: [.427,-.072],
      hoof: [.057,.041], flex: .047,
      contour: [
        [1.301,0,-.012,-.012], [1.221,.113,.211,-.21],
        [1.107,.153,.255,-.262], [.98,.172,.24,-.267],
        [.871,.171,.233,-.237], [.777,.147,.239,-.183],
        [.711,.125,.222,-.14], [.655,.104,.161,-.124],
        [.592,.082,.09,-.12], [.518,.063,.031,-.123],
        [.46,.057,.001,-.146], [.429,.058,-.011,-.15],
        [.395,.051,-.023,-.125], [.348,.04,-.027,-.105],
        [.268,.035,-.028,-.106], [.201,.034,-.025,-.107],
        [.165,.042,-.014,-.12], [.14,.045,-.004,-.114],
        [.115,.038,.011,-.087], [.09,.039,.028,-.063],
        [.065,.046,.045,-.057], [.04,.041,.046,-.043]
      ]
    }
  ],
  giraffe: [
    {
      hip: [.227,2.5,.675], joint: [1.82,-.116], wrist: [1.067,-.012],
      hoof: [.105,.062], flex: .074,
      contour: [
        [2.908,0,-.18,-.18], [2.733,.143,.053,-.389],
        [2.536,.212,.219,-.4], [2.375,.236,.302,-.382],
        [2.18,.219,.252,-.357], [1.968,.181,.18,-.333],
        [1.824,.152,.118,-.299], [1.725,.127,.079,-.24],
        [1.591,.104,.062,-.18], [1.369,.08,.058,-.135],
        [1.183,.074,.057,-.116], [1.078,.087,.075,-.124],
        [1.016,.08,.064,-.109], [.952,.061,.039,-.097],
        [.802,.051,.019,-.097], [.548,.049,.004,-.11],
        [.323,.05,-.004,-.131], [.257,.061,-.004,-.156],
        [.221,.064,.004,-.15], [.174,.056,.024,-.115],
        [.138,.063,.044,-.09], [.106,.082,.079,-.088],
        [.062,.077,.07,-.066]
      ]
    },
    {
      hip: [.231,2.12,-.716], joint: [1.55,.139], wrist: [.946,-.12],
      hoof: [.096,.062], flex: .038,
      contour: [
        [2.542,0,-.035,-.035], [2.394,.149,.277,-.307],
        [2.21,.222,.349,-.382], [2.047,.229,.351,-.392],
        [1.848,.215,.338,-.32], [1.693,.195,.345,-.245],
        [1.556,.175,.323,-.186], [1.441,.149,.254,-.158],
        [1.307,.118,.145,-.155], [1.154,.093,.051,-.17],
        [1.036,.08,-.007,-.215], [.951,.082,-.034,-.236],
        [.882,.071,-.059,-.198], [.812,.056,-.061,-.176],
        [.685,.05,-.054,-.17], [.459,.047,-.042,-.152],
        [.32,.049,-.033,-.153], [.25,.061,-.018,-.166],
        [.213,.063,-.008,-.157], [.178,.055,.016,-.12],
        [.129,.063,.047,-.09], [.102,.074,.07,-.087],
        [.06,.069,.069,-.069]
      ]
    }
  ]
};

// Horn grows from the sloping coronet to a broader, flat weight-bearing
// rim. The two giraffe claws meet at the heel and separate toward the toe.
function hoofGeometry(T,split,width,height) {
  const position=[], colour=[], index=[], sides=split?16:24;
  const rings=[
    // Height, wall radius, front offset, rise at the toe, horn colour.
    [.89,0,-.14,0,'#342b24'], [.82,.75,-.11,.19,'#342b24'],
    [.7,.84,-.08,.24,'#57493c'], [.6,.86,-.05,.23,'#645546'],
    [-.71,.995,.258,.045,'#3b342f'], [-.886,1,.29,0,'#2a2724'],
    [-1,.936,.29,0,'#211e1d'], [-1,0,.29,0,'#27221e']
  ];
  for(const claw of split?[-1,1]:[0]) {
    const start=position.length/3;
    for(const [i,[y,radius,forward,rise,horn]] of rings.entries()) {
      const c=new T.Color(horn);
      for(let j=0;j<sides;j++) {
        const angle=j*2*Math.PI/sides, x=Math.sin(angle), z=-Math.cos(angle);
        const lateral=split?claw*(.447+.042*z)+x*.478:x;
        position.push(width*radius*lateral,height*(y+rise*z),
          width*(forward+z*radius*(split?1.22:1.17)));
        const grain=.92+.08*Math.sin(21*angle+claw);
        colour.push(c.r*grain,c.g*grain,c.b*grain);
        if(i<rings.length-1) {
          const a=start+i*sides+j, b=start+i*sides+(j+1)%sides;
          index.push(a,b,a+sides,b,b+sides,a+sides);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function savannaLeg(T,id,front) {
  const {hip:[x,top,z],joint,wrist,hoof:[width,footH],flex,contour}=profiles[id][front?0:1];
  const L=top-footH;
  const landmark=([height,z])=>({t:(top-height)/L,z});
  const rows=contour.map(([h,w,f,r])=>[(top-h)/L,w,(f-r)/2,(f-r)/2,(f+r)/2]);
  const feet=hoofGeometry(T,id==='giraffe',width,footH);
  return {x,top,z,footH,rows,feet,flex,elbow:landmark(joint),wrist:landmark(wrist)};
}

// Distances in this chart run from the shoulder joint (0) to the coronet
// (1). The two halves of the chart wrap around the front and rear legs.
function legBands(g,rnd,front) {
  g.fillStyle='#f6f2e6';
  g.fillRect(0,0,1,1);
  g.fillStyle='#211e1c';
  // The first marks sweep around the stifle. Below the knee the bands
  // narrow, break and fade as they reach the pastern.
  for(let i=0;i<16;i++){
    const mark=.101+.077*i-.00154*i*i+(front?0:.008);
    const tilt=(front?-.087:-.081)*Math.max(0,1-i/8)**2;
    const phase=rnd()*2*Math.PI, half=(.019-.00054*i)*(.85+.37*rnd());
    g.beginPath();
    for(const side of [-1,1])for(let j=0;j<=80;j++){
      const v=side<0?j/80:1-j/80, a=v*2*Math.PI;
      const centre=mark+tilt*Math.cos(a)+.008*Math.sin(a+phase)+.002*Math.sin(3*a+phase);
      const width=half*(1+.18*Math.sin(2*a+phase)+.12*Math.sin(5*a-phase)+.24*Math.max(0,1-i/4));
      const gap=(i>2&&i%3===1)?Math.max(0,1-9*Math.max(0,Math.sin(a+phase)-.842)):1;
      g.lineTo(centre+side*width*gap,v);
    }
    g.fill();
  }
}

function legSpots(g,coat,front) {
  const base=g.createLinearGradient(0,0,1,0);
  base.addColorStop(0,'#f0cb87');base.addColorStop(.61,'#f9e0ae');
  base.addColorStop(.9,'#ecd498');base.addColorStop(1,'#bf935b');
  g.fillStyle=base;g.fillRect(0,0,1,1);
  // Sample the same patches as the flank. Gradually compress their
  // scale towards the knees, fading into pale stockings past the carpus.
  const x0=front?.163:.27;
  for(let j=0;j<188;j++){
    const d=j/256, u=x0+d*(.39+.58*d);
    g.globalAlpha=Math.max(0,Math.min(1,(.686-d)*4.3));
    g.drawImage(coat,u*coat.width,coat.height*.112,coat.width*(.39+1.16*d)/256,coat.height*.59,
      d,0,1/256,1);
  }
}

export function legMap(T,id,coat) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  const rnd=randomStream(7481);
  for(const front of [true,false]){
    g.save();g.translate(0,front?0:256);g.scale(512,256);
    g.beginPath();g.rect(0,0,1,1);g.clip();
    if(id==='zebra')legBands(g,rnd,front);else legSpots(g,coat,front);
    g.restore();
  }
  const data=g.getImageData(0,0,512,512), source=data.data.slice();
  for(let i=0;i<source.length;i+=4){
    const grain=(rnd()+rnd()-1)*17;
    const sample=Math.max(0,Math.min(source.length-4,i+4*Math.round((rnd()-.5)*2)));
    for(let c=0;c<3;c++)data.data[i+c]=source[sample+c]+grain;
  }
  g.putImageData(data,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
