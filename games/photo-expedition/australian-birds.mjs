// Australian ground-feeding birds. Profiles and feather lengths are fractions
// of bill-to-tail length. Fold the flight feathers down against the flank
// around a second shoulder axis while the bird is on the ground.
import { blade, taperedCurve } from './forms.mjs';
import { contour } from './wildlife-surfaces.mjs?v=wildlife-4';
import { colouredForms, eyes, paint, flipper } from './anatomy.mjs?v=australia-1';

export function australianBird(T, id, S) {
  const pink = id === 'galah';
  const group = new T.Group(), root = new T.Group(), head = new T.Group();
  const parts = { head, wings: [], fins: [], folded: true };
  group.add(root);
  root.scale.setScalar(S.len);
  root.add(head);
  head.position.set(0, .181, .146);
  const feathers = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: T.DoubleSide });
  function mesh(parent, geo) {
    const m = new T.Mesh(geo, feathers);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  const batch = (parent, forms) => mesh(parent, colouredForms(T, forms));
  const mantle = pink ? '#92939e' : '#563e34', breast = pink ? '#ef6490' : '#f2e6ca';
  const crown = pink ? '#ffe4ea' : '#e5d6b9', eyeStripe = '#3a2924';
  const base = pink ? '#615e69' : '#3a2a29';
  const mix = (a,b,x) => new T.Color(a).lerp(new T.Color(b),T.MathUtils.clamp(x,0,1));
  const body = contour(T, [
    [-.345,0,0,0,-.054],[-.24,.082,.088,.075,-.04],[-.14,.127,.125,.111,-.027],
    [-.035,.152,.132,.154,.004],[.096,.148,.146,.174,.039],[.19,.108,.107,.126,.077],[.24,0,0,0,.072]
  ], 28, 20);
  mesh(root, paint(T,body,(x,y,z)=>mix(breast,mantle,(y-.56*z-.048)*14)));
  const skull = mesh(head, paint(T,contour(T,[
    [-.156,0,0,0,-.012],[-.108,.095,.097,.096,-.004],[-.041,.129,.145,.125,.001],
    [.03,.131,.14,.129,.007],[.099,.105,.101,.104,.004],[.152,.054,.057,.065,-.01],[.162,0,0,0,0]
  ],40,32),(x,y,z)=>{
    if (pink) return mix('#eb5f87',crown, (y-.049+.28*z)*27);
    if (Math.abs(y-.041-.14*z) < .032 && x>.066) return new T.Color(eyeStripe);
    if (y>.096 && x<.052) return mix('#715242',crown,x*13);
    return mix('#fff6df',crown,y*7);
  }));
  eyes(T,head,skull,.023,.041,.066,pink?'#843333':'#623e22');

  if (pink) {
    // Rounded upper mandible with a hooked tip over a recessed lower jaw.
    batch(head,[
      [contour(T,[[.103,.02,.02,.02,-.006],[.145,.065,.053,.028,.002],
        [.192,.048,.049,.02,-.023],[.212,.019,.036,.01,-.056],[.207,0,0,0,-.094]],18,12),'#f1d5b1'],
      [contour(T,[[.106,0,0,0,-.051],[.146,.049,.021,.036,-.051],[.19,.026,.014,.022,-.055],
        [.2,0,0,0,-.043]],12,10),'#c99d7c']
    ]);
    const crest=[];
    for (let k=-3;k<=3;k++) {
      const f = blade(T,.205-.017*Math.abs(k),.076,.031,.009*k);
      f.rotateY(Math.PI).rotateX(.43-Math.abs(k)*.091).translate(.022*k,0,0);
      crest.push([f,k%2?'#ffd8de':'#ffe9ec']);
    }
    parts.crest=batch(head,crest);
    parts.crest.position.set(0,.104,.068);
  } else {
    // A kingfisher's heavy two-tone bill tapers to a point well beyond the face.
    batch(head,[
      [contour(T,[[.098,.074,.042,.015,.007],[.15,.069,.053,.014,.003],
        [.251,.043,.035,.007,-.001],[.352,.015,.015,.004,-.013],[.381,0,0,0,-.029]],18,14),'#372d29'],
      [contour(T,[[.093,.062,.006,.043,-.016],[.15,.066,.007,.054,-.018],
        [.242,.039,.003,.036,-.014],[.369,0,0,0,-.023]],16,12),'#e5b47a']
    ]);
  }
  const tail=[], feet=[];
  for(let i=-3;i<=3;i++){
    const feather=blade(T,(pink?.408:.34)-.013*Math.abs(i),.085,.014);
    feather.rotateY(Math.PI+i*.071).rotateX(-.41).translate(i*.014,.002,-.197);
    if (pink) tail.push([feather,i%2?'#827d89':'#716e7c']);
    else mesh(root,paint(T,feather,(x,y,z)=>new T.Color(z<-.477?'#e8d4ba':Math.sin(z*97)>.28?'#462c24':'#bc6743')));
  }
  if(pink)batch(root,tail);

  for(const side of [-1,1]){
    const foot = (points,a,b)=>feet.push([taperedCurve(T,points.map(([x,y,z])=>[x*side,y,z]),a,b,7,6),base]);
    foot([[.073,-.072,.024],[.074,-.193,-.044],[.081,-.297,.013]],.03,.016);
    for(const direction of [-1,1]){
      for(const fan of [-1,1]){
        foot([[.08,-.3,.012],[.08+.018*fan,-.303,.013+direction*.052],
          [.08+.037*fan,-.317,.014+direction*(direction>0?.106:.069)]],.011,.004);
      }
    }
    // Overlapping primaries, secondaries and shorter coverts at the shoulder.
    const length = S.span/(2*S.len)-.108;
    const forms = [[flipper(T,length*.93,.32,.05,.12,side),mantle]];
    for (let j=0;j<12;j++){
      const k=j/11, rootX=.08+.52*k;
      const reach=length*(.27+.73*Math.sin(k*1.77));
      const back=.31-.15*k+.065*Math.sin(Math.PI*k);
      const feather = blade(T,Math.hypot(reach-rootX,back),.135,.017);
      feather.rotateY(side*Math.atan2(reach-rootX,-back)).translate(side*rootX,.015,.04+.033*k);
      forms.push([feather,j%2?base:mantle]);
    }
    for (let j=0;j<9;j++){
      const k=j/8, pen=blade(T,.265-.074*k,.116,.031);
      pen.rotateY(side*(2.94-.65*k)).translate(side*(.039+.571*k),.036,.124-.073*k);
      forms.push([pen,pink ? (j%2?'#b3b1bc':'#9d9eab') : (j<2?'#735746':j%2?'#519eba':'#337b93')]);
    }
    const wing=batch(root,forms);
    wing.position.set(side*.108,.047,.086);
    wing.rotation.order='YZX';
    parts.wings.push(wing);
  }
  parts.fins.push(batch(root,feet));
  return {group,parts,spec:S,radius:S.span*.52,height:S.len*.68,eyeY:S.len*.222};
}
