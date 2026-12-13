import * as T from '../../house-test/vendor/three.module.min.js';

// Cosmetic world geometry entirely below the existing tray and its colliders.
// One group is built on demand per room; the floor shadow is common to all.
export function stageFoundation(scene,shadowTexture){
  const groups=new Map();
  let active=null;
  const mat=(color,roughness=.62,metalness=.13)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const glow=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  function attach(g,geometry,material,x,y,z){
    const m=new T.Mesh(geometry,material);m.position.set(x,y,z);
    // The stage needs diffuse lighting, but does not enter the animated die
    // shadow pass: it cannot occlude play, and resting shadow is composited.
    g.add(m);return m;
  }
  const block=(g,w,h,d,x,y,z,m)=>attach(g,new T.BoxGeometry(w,h,d),m,x,y,z);
  function deck(g,w,d,c,y,h,m,sculpt=.045){
    const a=w*.5,b=d*.5,s=new T.Shape();
    s.moveTo(-a+c,-b);s.lineTo(a-c,-b);s.lineTo(a,-b+c);
    s.lineTo(a,b-c);s.lineTo(a-c,b);s.lineTo(-a+c,b);
    s.lineTo(-a,b-c);s.lineTo(-a,-b+c);s.closePath();
    const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:sculpt>0,bevelSize:sculpt,bevelThickness:sculpt,bevelSegments:2});
    geo.rotateX(-Math.PI/2);
    return attach(g,geo,m,0,y,0);
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(18.2,11.0),new T.MeshBasicMaterial({
    map:shadowTexture,transparent:true,depthWrite:false,opacity:.79,toneMapped:false
  }));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.24,-1.86,.66);scene.add(shadow);
  const contact=shadow.clone();
  contact.material=shadow.material.clone();contact.material.opacity=.42;
  contact.scale.set(.81,.72,1);contact.position.set(0,-1.846,.59);scene.add(contact);
  const stone=mat(0x48464e,.88),shadowStone=mat(0x26252b,.93),lightStone=mat(0x777178,.84),gold=mat(0xc49a60,.33,.57);
  const supports=(g,material,w=2.1,depth=1.02)=>{
    // Front foot centers sit just below the apron, not behind it, so the
    // tone-separated floor contact remains readable in a front view.
    for(const x of [-4.7,4.7])for(const z of [-3.34,3.58]){
      block(g,w,.238,depth,x,-1.451,z,material);
      block(g,w*1.073,.052,depth*1.10,x,-1.555,z,material);
    }
  };
  function walnut(g,holiday=false){
    const wood=mat(holiday?0x593126:0x603926,.58),warm=mat(holiday?0x803427:0x865337,.52),dark=mat(0x2e1a16,.65);
    const band=holiday?mat(0x2b6250,.42,.14):dark;
    deck(g,13.02,7.92,.91,-.755,.18,warm);
    deck(g,12.08,7.24,.84,-1.33,.57,wood);
    deck(g,12.41,7.53,.87,-1.342,.092,band);
    deck(g,12.67,7.68,.96,-.855,.08,gold,.015);
    for(const x of [-3.65,0,3.65]){
      block(g,3.28,.302,.095,x,-1.076,3.66,dark);
      block(g,3.10,.229,.067,x,-1.071,3.723,warm);
      block(g,.26,.036,.054,x,-1.069,3.782,gold);
      if(holiday)for(const a of [-1.22,1.22])block(g,.08,.115,.035,x+a,-1.07,3.777,gold).rotation.z=.535;
    }
    supports(g,dark);
  }
  function pokemon(g){
    const enamel=mat(0xe6dece,.32,.12),red=mat(0xbf283a,.28,.12),carbon=mat(0x382b3a,.64,.2),blue=mat(0x5e7b94,.45,.34),lamp=glow(0x9ed7e2);
    deck(g,13.20,7.97,1.20,-.74,.17,red,.073);
    deck(g,12.7,7.57,1.04,-1.26,.50,enamel,.089);
    deck(g,12.52,7.49,1.07,-1.37,.133,carbon,.052);
    for(const side of [-1,1]){
      block(g,3.13,.105,.064,side*3.23,-.918,3.82,red);
      block(g,1.36,.078,.049,side*4.39,-1.072,3.82,blue);
      block(g,.66,.026,.034,side*4.39,-1.059,3.85,lamp);
      block(g,.75,.195,.06,side*1.43,-1.057,3.82,enamel).rotation.z=side*.47;
    }
    block(g,2.34,.274,.101,0,-1.056,3.825,carbon);
    block(g,2.12,.058,.039,0,-1.055,3.889,blue);
    for(const x of [-.69,-.34,0,.34,.69])block(g,.22,.028,.033,x,-1.05,3.916,lamp);
    supports(g,carbon);
  }
  function minecraft(g){
    const stoneTop=[0x646853,0x787464,0x515649,0x66645a].map(c=>mat(c,.92,0));
    const moss=[0x627242,0x788952,0x455d38].map(c=>mat(c,.95,0));
    const timber=mat(0x60402a,.85,0),bronze=mat(0x8f7963,.48,.55),deep=mat(0x353b36,.97,0);
    deck(g,12.78,7.48,.395,-.92,.34,deep,0);
    for(let i=-6;i<=6;i++){
      const x=i*.961,h=.33+.06*((i+7)%3);
      block(g,.953,h,1.17,x,-.80,3.43,stoneTop[(i+8)%4]);
      block(g,.953,.13,.073,x,-.665,4.029,moss[(i+7)%3]);
      block(g,.933,.321,.89,x,-1.166,3.53,stoneTop[(i+10)%4]);
      if(i%3!==1)block(g,.716,.191,.868,x,-1.34,3.55,deep);
      if(i%3===0){
        block(g,.37,.202,.09,x+.23,-1.12,3.992,stoneTop[(i+9)%4]);
        block(g,.22,.082,.082,x-.22,-.898,4.035,moss[(i+8)%3]);
      }
    }
    for(const x of [-4.7,-1.55,1.55,4.7]){
      block(g,.83,.45,1.0,x,-1.347,3.65,timber);
      block(g,.86,.105,1.02,x,-1.284,3.667,bronze);
    }
    supports(g,timber,1.12,.89);
  }
  function cyberpunk(g){
    const steel=mat(0x383349,.52,.48),steelLight=mat(0x635770,.58,.43),rubber=mat(0x171824,.87,.02),accent=glow(0xef5da1),hazard=glow(0xeea864);
    deck(g,13.4,7.67,1.03,-.768,.192,steelLight);
    deck(g,12.78,7.35,1.19,-1.23,.47,steel);
    deck(g,13.19,7.78,1.36,-1.367,.135,rubber);
    block(g,4.69,.33,.115,0,-1.051,3.72,rubber);
    for(let i=-8;i<=8;i++)block(g,.055,.193,.065,i*.255,-1.05,3.798,steelLight).rotation.z=-.22;
    for(const sign of [-1,1]){
      block(g,2.44,.051,.09,sign*3.97,-.894,3.77,accent);
      block(g,1.90,.207,.095,sign*3.84,-1.105,3.746,rubber);
      for(let i=0;i<5;i++)block(g,.071,.094,.034,sign*(3.16+i*.29),-1.102,3.818,i<3?accent:hazard).rotation.z=-.40;
      const strut=block(g,1.22,.185,.52,sign*5.46,-1.349,3.81,steelLight);
      strut.rotation.z=sign*.107;
    }
    supports(g,rubber);
  }
  function tron(g){
    const shell=mat(0x111d30,.28,.43),foil=mat(0x334957,.33,.58),tube=glow(0x42cad6),cold=glow(0x95f3ed);
    deck(g,13.48,7.82,1.30,-.748,.166,shell);
    deck(g,13.47,7.81,1.31,-.793,.027,tube,.014);
    deck(g,12.53,7.34,1.24,-1.09,.30,foil,.073);
    deck(g,11.42,6.83,1.13,-1.386,.302,shell,.076);
    deck(g,11.58,6.94,1.13,-1.42,.016,tube,.013);
    for(const side of [-1,1]){
      block(g,2.81,.025,.069,side*3.1,-.931,3.73,tube);
      for(let i=0;i<3;i++){
        const tab=block(g,.137,.148,.056,side*(1.08-i*.24),-.981,3.733,i===0?cold:tube);
        tab.rotation.z=side*.34;
      }
    }
    supports(g,shell,1.58,1.23);
  }
  function hogwarts(g){
    deck(g,13.23,7.89,1.04,-.754,.164,lightStone);
    deck(g,12.83,7.62,.72,-1.35,.603,stone);
    deck(g,13.15,7.94,.81,-1.368,.101,shadowStone);
    for(const side of [-1,1]){
      block(g,1.59,.574,.426,side*5.17,-1.168,3.81,shadowStone);
      block(g,1.75,.086,.520,side*5.17,-.900,3.82,lightStone);
      block(g,1.76,.087,.542,side*5.17,-1.47,3.825,lightStone);
      block(g,2.19,.032,.041,side*2.19,-.899,3.841,gold);
    }
    for(let x=-3.5;x<=3.5;x+=1.4){
      block(g,1.27,.175,.09,x,-1.18,3.821,shadowStone);
      block(g,1.19,.263,.052,x,-1.185,3.878,stone);
    }
    for(const x of [-.37,0,.37]){
      const glint=block(g,.144,.149,.042,x,-.98,3.861,gold);
      glint.rotation.z=Math.PI*.25;
    }
    supports(g,shadowStone,2.02,1.31);
  }
  const build={walnut,pokemon,minecraft,cyberpunk,tron,christmas:g=>walnut(g,true),hogwarts};
  return id=>{
    if(active)active.visible=false;
    if(!groups.has(id)){
      const g=new T.Group();g.name='stage-foundation-'+id;groups.set(id,g);
      // A broader front reveal makes the stage stand on the room floor
      // instead of hiding the supporting structure behind the upper rail.
      g.scale.y=1.245;g.position.set(0,.137,.40);
      (build[id]??walnut)(g);scene.add(g);
    }
    active=groups.get(id);active.visible=true;
  };
}
