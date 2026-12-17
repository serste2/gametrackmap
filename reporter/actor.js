import * as T from './lib/three.js';
import {RoundedBoxGeometry} from './lib/round.js';

const V=(...a)=>new T.Vector3(...a), pi=Math.PI;
const basic=new T.MeshStandardMaterial({vertexColors:true,roughness:.77,side:T.DoubleSide});
const white=new T.Color(),paint=c=>white.set(c);
function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function shape(g,geo,c,x=0,y=0,z=0){
  let m=new T.Mesh(geo,basic);m.position.set(x,y,z);m.userData.paint=c;g.add(m);return m
}
function ell(g,c,x,y,z,w,h,d,n=16){let m=shape(g,new T.SphereGeometry(1,n,Math.max(6,Math.floor(n*.72))),c,x,y,z);m.scale.set(w,h,d);return m}
function box(g,c,x,y,z,w,h,d,r=0){return shape(g,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z)}
function cone(g,c,a,b,ra,rb=ra,n=14){
 let p=V(...a),q=V(...b),dir=q.clone().sub(p);let o=shape(g,new T.CylinderGeometry(rb,ra,dir.length(),n),c);
 o.position.copy(p.lerp(q,.5));o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o
}
function pipe(g,c,points,r,n=10){
 return shape(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),n,r,7,false),c)
}
function patch(g,c,ps){
 let a=[];for(let i=1;i<ps.length-1;i++)a.push(...ps[0],...ps[i],...ps[i+1]);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.computeVertexNormals();return shape(g,geo,c)
}
// Cross-sections are height, half-width, depth, forward offset and lateral offset.
function form(g,c,rings,n=24,p=1){
 let a=[],ix=[];let pow=t=>Math.sign(t)*Math.pow(Math.abs(t),p);
 rings.forEach(([y,w,d,z=0,x=0],j)=>{
 for(let i=0;i<n;i++){
 let ang=i*pi*2/n;a.push(x+w*pow(Math.sin(ang)),y,z+d*pow(Math.cos(ang)));
 if(j){let b=(j-1)*n+i,k=(j-1)*n+(i+1)%n;ix.push(b,k,b+n,b+n,k,k+n)}
 }});
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(ix);geo.computeVertexNormals();return shape(g,geo,c)
}
// Merge static geometry per articulated joint to limit mobile draw calls.
function bake(g){
 const meshes=g.children.filter(m=>m.isMesh&&m.material===basic);
 if(!meshes.length)return;
 let ps=[],cs=[],ns=[],ix=[],k=0;
 for(let m of meshes){
  m.updateMatrix();let geo=m.geometry.applyMatrix4(m.matrix),a=geo.attributes;let col=paint(m.userData.paint);
  ps.push(...a.position.array);ns.push(...a.normal.array);
  for(let i=0;i<a.position.count;i++)cs.push(col.r,col.g,col.b);
  if(geo.index)for(let v of geo.index.array)ix.push(v+k);else for(let i=0;i<a.position.count;i++)ix.push(i+k);
  k+=a.position.count;g.remove(m); geo.dispose()
 }
 const a=new T.BufferGeometry(); for(let [key,arr] of [['position',ps],['normal',ns],['color',cs]])a.setAttribute(key,new T.Float32BufferAttribute(arr,3));
 a.setIndex(ix);g.add(new T.Mesh(a,basic));
}
const skin=0x8c4c37, skinHi=0xa96043,skinD=0x582e26,hair=0x211c23,black=0x10121a,shirt=0x0088e1,sky=0x23adee,blue=0x0053a3,teal=0x00c5cb,navy=0x18283e,pants=0x293147,slate=0x3c465d,sole=0x171d2c,brass=0xffb12c;
function makeFace(head){
 form(head,skin,[[-.032,.046,.048,.045],[-.016,.079,.077,.049],[.013,.105,.099,.034],[.057,.124,.119,.018],[.117,.137,.134,.008],[.16,.145,.143,.001],[.202,.147,.147,-.003],[.256,.14,.136,-.005],[.292,.117,.127,-.009],[.318,.061,.079,-.008],[.327,0,0]],32,.84);
 // Hairline, faded sides and cropped waves
 form(head,0x38252a,[[.207,.15,.147,-.005],[.242,.149,.145,-.005],[.267,.143,.144,-.005],[.306,.117,.119,-.007],[.331,.072,.089,-.007],[.341,0,0]],28,.91);
 form(head,hair,[[.25,.148,.15,-.004],[.272,.146,.148,-.004],[.307,.125,.129,-.006],[.339,.068,.084,-.004],[.347,0,0]],28,.89);
 for(let i=0;i<9;i++){
 let z=.13-i*.032,y=.274+.062*Math.sin((i+.5)*pi/9);
 let w=.074+.056*Math.sin(i*pi/9);
 pipe(head,i%3===0?0x36282b:0x2b2128,[[-w,y-.027,z-.019],[-.06,y-.003,z],[-.008,y+.008,z+.006],[.056,y-.001,z],[w,y-.033,z-.016]],.009,14);
 }
 const eyes=group(head,0,.159,.124);
 for(let s of [-1,1]){
  ell(head,skin,s*.144,.118,-.001,.032,.05,.024).rotation.z=-s*.18;
  ell(head,skinD,s*.154,.119,.017,.014,.028,.009);
  ell(head,skinHi,s*.148,.099,.022,.009,.011,.007);
  ell(head,0x39252a,s*.134,.157,.028,.009,.064,.043);
  let e=group(eyes,s*.061,0,.0005); e.rotation.y=s*.34;
  ell(e,skinD,0,.002,0,.042,.022,.014);
  ell(e,0xffeee0,0,.001,.005,.033,.014,.014,20);
  ell(e,0x46271c,-s*.003,.002,.017,.0132,.013,.006);
  ell(e,black,-s*.003,.002,.021,.008,.009,.003);
  ell(e,0xffffff,-.006,.007,.024,.0036,.0036,.002,8);
  pipe(e,0x34212a,[[-.034,0,.007],[-.018,.012,.014],[.003,.015,.017],[.02,.012,.014],[.034,.002,.007]],.003);
  pipe(head,hair,[[s*.023,.201,.147],[s*.049,.209,.143],[s*.084,.208,.129],[s*.108,.195,.11]],.009,10);
  ell(head,hair,s*.036,.046,.143,.039,.009,.009).rotation.z=-s*.21;
  pipe(head,0x352329,[[s*.065,.04,.131],[s*.069,.013,.123],[s*.06,-.005,.12]],.005);
  pipe(head,0x372629,[[s*.128,.13,.046],[s*.119,.071,.064],[s*.091,.016,.081],[s*.055,-.009,.111]],.01);
 }
 // Nose bridge, nostrils, lips and chin
 form(head,skin,[[.078,.014,.009,.147],[.085,.032,.023,.152],[.096,.036,.03,.151],[.117,.022,.021,.149],[.186,.016,.012,.137],[.195,0,0,.135]],16);
 for(let s of [-1,1]){
 ell(head,skin,s*.028,.094,.154,.018,.012,.015);
 ell(head,skinD,s*.024,.087,.166,.0085,.004,.004)}
 form(head,0x30222a,[[-.045,.019,.019,.061],[-.038,.052,.054,.047],[-.022,.082,.075,.047],[-.001,.094,.084,.041],[.013,.065,.028,.099]],24,.75);
 ell(head,0x773633,0,.035,.141,.054,.009,.009);
 const lip=group(head,0,.026,.146);
 ell(lip,0x291822,0,0,0,.05,.006,.007);
 ell(lip,0xffeee2,0,.002,.005,.037,.0028,.003);
 const jaw=group(head,0,.018,.143);
 ell(jaw,0x984f44,0,0,0,.041,.008,.009);
 head.traverse(g=>{if(g.isGroup)bake(g)});return {eyes,lip,jaw}
}
function boots(g,s){
 form(g,pants,[[.12,.069,.074],[.19,.079,.078],[.224,.073,.082,.003], [.24,.084,.083],[.34,.081,.087,-.006],[.42,.09,.092],[.474,.084,.093,.017],[.497,.091,.097,.016],[.513,.091,.094,.008],[.54,.085,.097,.004],[.63,.105,.106,0,-s*.008],[.82,.122,.129,0,-s*.035],[.923,.106,.112,-.03-s*.035,-s*.058],[.967,.074,.079,-.014-s*.035,-s*.08]],16,.83);
 box(g,0x333e51,s*.084,.69,.012,.075,.163,.149,.018);
 box(g,slate,s*.101,.747,.017,.065,.052,.149,.01);
 box(g,0x343e50,0,.483,.087,.119,.093,.021,.015).rotation.x=.1;
 let b=group(g);b.rotation.y=s*.145;
 box(b,0x141923,0,.036,.039,.169,.065,.326,.025);
 box(b,0x463a3a,0,.085,.038,.158,.096,.313,.04);
 box(b,0x252631,0,.073,.134,.159,.068,.141,.027);
 box(b,0x362c2c,0,.154,-.023,.166,.16,.181,.028);
 box(b,0x191c25,0,.213,-.021,.17,.041,.184,.015);
 for(let n=0;n<4;n++)cone(b,n===3?brass:0x807566,[-.058,.114+.024*n,.111-.015*n],[.058,.114+.024*n,.111-.015*n],.006);
 bake(b);bake(g)
}
function arms(g,s){
 const up=group(g,s*.284,1.426,.008);
 const fore=group(up,0,-.338,0);
 ell(up,shirt,0,-.034,0,.103,.112,.112);
 form(up,shirt,[[-.373,.078,.075],[-.328,.083,.086],[-.298,.091,.091],[-.265,.088,.089],[-.16,.093,.096],[-.055,.102,.107],[.004,.088,.09],[.038,.07,.07]],16);
 ell(fore,shirt,0,0,0,.083,.08,.082);
 cone(fore,shirt,[0,0,0],[0,-.116,0],.083,.076);
 cone(fore,sky,[0,-.072,0],[0,-.129,0],.087,.084);
 cone(fore,blue,[0,-.129,0],[0,-.14,0],.079);
 form(fore,skin,[[-.351,.043,.041],[-.304,.05,.047],[-.245,.053,.051],[-.137,.071,.066],[-.111,.069,.071]],16);
 cone(fore,sole,[0,-.31,0],[0,-.243,0],.056,.059);
 if(s===1){
 box(fore,black,.046,-.267,.019,.063,.109,.106,.014).rotation.y=-.38;
 box(fore,teal,.067,-.267,.03,.036,.071,.073,.009).rotation.y=-.38;
 }else{
 cone(fore,teal,[0,-.293,0],[0,-.278,0],.059);
 cone(fore,black,[0,-.26,0],[0,-.21,0],.065);
 }
 let hand=group(fore,0,-.345,0);
 ell(hand,skin,0,-.039,0,.056,.073,.034);
 for(let i=0;i<4;i++){let x=s*(i-1.5)*.026;
 let y=-.157+Math.abs(i-1.42)*.014;
 cone(hand,skin,[x,-.074,.001],[x*1.11,y,.022],.015,.012,9);
 ell(hand,skin,x*1.11,y,.022,.012,.014,.012,9)}
 cone(hand,skin,[-s*.044,-.022,.004],[-s*.078,-.084,.019],.023,.015);
 ell(hand,skin,-s*.078,-.084,.019,.015,.016,.015,8);
 bake(hand);bake(up);bake(fore);return {up,fore,hand}
}
function lettering(torso){
 // Pixel-cut PRESS lettering, visible also from oblique viewing angles
 let letters=['110101110100100','110101110101101','111100110100111','111100111001111','111100111001111'];
 for(let i=0;i<5;i++)Array.from(letters[i]).forEach((a,j)=>{if(a==='1')box(torso,0xffffff,.083+.022*i+(j%3)*.0057,1.374-Math.floor(j/3)*.0058,.174,.0058,.006,.001)});
}
export function actor(parent){
 const root=group(parent),body=group(root),head=group(body,0,1.594,.034);
 const face=makeFace(head);
 ell(root,pants,0,.923,0,.249,.14,.15);
 for(let s of [-1,1])boots(group(root,s*.176,0,s*.035),s);
 form(body,shirt,[[.907,.22,.147],[.935,.236,.153],[.984,.226,.139],[1.022,.236,.143],[1.064,.22,.144],[1.14,.229,.147],[1.27,.254,.155],[1.4,.285,.161],[1.458,.279,.148],[1.508,.234,.131],[1.548,.128,.116],[1.56,.087,.088]],24,.79);
 cone(body,skinD,[0,1.495,0],[0,1.669,.024],.106,.102);
 form(body,shirt,[[1.5,.161,.14],[1.536,.142,.124],[1.568,.128,.119]],20);
 patch(body,skinD,[[-.095,1.549,.105],[0,1.449,.163],[.095,1.549,.105],[0,1.586,.095]]);
 for(let s of [-1,1]){
 patch(body,sky,[[s*.124,1.564,.054],[s*.174,1.436,.146],[s*.049,1.49,.156],[s*.09,1.542,.112]]);
 pipe(body,blue,[[s*.123,1.563,.056],[s*.174,1.436,.146],[s*.048,1.49,.156]],.003,5);
 pipe(body,teal,[[s*.183,1.025,-.13],[s*.22,1.142,.052],[s*.218,1.38,.132],[s*.205,1.496,.104],[s*.191,1.539,-.009],[s*.18,1.464,-.163],[s*.172,1.246,-.21]],.03,20);
 box(body,navy,s*.219,1.258,.125,.064,.057,.036,.006);
 box(body,0x4c6675,s*.219,1.26,.142,.042,.027,.014,.004);
 }
 pipe(body,0x1078c6,[[0,.93,.153],[0,1.09,.144],[0,1.345,.162],[0,1.46,.163]],.007);
 for(let n=0;n<5;n++)ell(body,0xf0faff,0,.98+n*.103,n>2?.169:.153,.007,.007,.005,8);
 box(body,0x163154,.133,1.362,.153,.127,.057,.033,.006);
 lettering(body);
 // Dedicated camera pack. A mounted lens and clips are visible on rotation.
 box(body,navy,0,1.26,-.209,.402,.486,.217,.063);
 box(body,sole,0,1.156,-.317,.35,.226,.089,.036);
 box(body,slate,0,1.399,-.31,.339,.133,.071,.025);
 box(body,teal,0,1.263,-.356,.295,.013,.013);
 for(let s of [-1,1]){box(body,0x285062,s*.209,1.151,-.198,.099,.221,.168,.026);box(body,black,s*.126,1.316,-.342,.038,.093,.019,.004)}
 cone(body,black,[0,1.394,-.336],[0,1.394,-.409],.059);
 cone(body,teal,[0,1.394,-.41],[0,1.394,-.419],.049);
 cone(body,0x122238,[0,1.394,-.42],[0,1.394,-.427],.041);
 const left=arms(body,-1),right=arms(body,1);
 bake(root);bake(body);
 left.up.rotation.order='ZYX';left.up.rotation.set(-.31,0,-.34);
 left.fore.rotation.order='ZYX';left.fore.rotation.set(-1.36,-.005,-.35);
 left.hand.rotation.set(-.15,.095,.08);
 right.up.rotation.set(.16,0,.142);right.fore.rotation.set(-.34,.33,-.18);right.hand.rotation.y=1.38;
 const shard=group(left.fore,-.048,-.404,.235);
 // The Bots Ridge pickup: thin stacked yellow document, dark rim, three light strips.
 const ink=0x142444,gold=0xffd314;
 box(shard,ink,.011,.008,-.020,.318,.198,.012,.007);
 box(shard,0xffcf19,.006,.005,-.013,.318,.198,.009,.006);
 box(shard,ink,0,0,-.006,.323,.203,.013,.008);
 const card=box(shard,gold,0,0,.001,.311,.191,.011,.006);
 card.material=new T.MeshStandardMaterial({color:0xffcb00,emissive:0xffbd00,emissiveIntensity:.67,roughness:.65});
 box(shard,ink,-.027,.069,.009,.154,.013,.005,.002);
 ell(shard,ink,.119,.068,.011,.017,.017,.003,12);
 const nodes=[];
 for(let i=0;i<3;i++){
  const y=.028-.046*i;
  const node=group(shard,0,y,.014);nodes.push(node);
  const slab=box(node,0xffffff,.018,0,0,.216-i*.032,.022,.005,.002);
  slab.material=new T.MeshBasicMaterial({color:0xfffcdd,toneMapped:false});
  for(let n=0;n<=i;n++)box(node,ink,-.13+n*.012,0,0,.006,.016,.005);
  node.userData.strip=slab;
 }
 bake(shard);
 const arrow=group(root,.83,1.64,.15);arrow.visible=false;
 box(arrow,0xffd014,-.068,0,0,.258,.055,.049,.008);
 for(const sign of [-1,1])box(arrow,0xffd014,.044,sign*.057,0,.186,.058,.049,.008).rotation.z=-sign*.8;
 bake(arrow);
 const bars=group(root,.628,1.55,.355);
 // Each dataset defines a common linear scale starting at zero.
 box(bars,0x0b243c,0,0,-.038,.458,.534,.043,.018);
 for(let v=0;v<=4;v++)box(bars,0x456071,0,-.221+.444*v/4,-.011,.396,.004,.005);
 box(bars,0xfff6dc,0,-.225,.02,.395,.009,.071);
 bake(bars);
 const columns=[0,1].map(i=>{
   const column=box(bars,0,i?.09:-.09,0,.017,.127,1,.057);
   column.material=new T.MeshBasicMaterial({color:i?0xffb620:0x68e0be,toneMapped:false});
   return column
 });
 function graph(chart,selected){
   if(!chart)return;
   columns.forEach((column,i)=>{
    const height=.444*chart.values[i]/chart.max;
    column.scale.y=height;
    column.position.y=-.221+height/2;
    column.scale.x=selected===i?1.15:1;
    column.material.color.set(i?0xffb620:0x68e0be);
    if(selected>=0&&selected!==i)column.material.color.multiplyScalar(.47)
   })
 }
 bars.visible=false;
 const shadow=new T.Mesh(new T.CircleGeometry(.37,56),new T.MeshBasicMaterial({color:0x12292d,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide}));
 shadow.rotation.x=-pi/2;shadow.position.y=.004;shadow.scale.y=.68;root.add(shadow);
 let ring=new T.Mesh(new T.RingGeometry(.385,.396,80),new T.MeshBasicMaterial({color:0x22f3d9,side:T.DoubleSide,transparent:true,opacity:.94}));
 ring.rotation.x=-pi/2;ring.position.y=.007;root.add(ring);
 return {root,head,shard,nodes,arrow,bars,graph,columns,ring,shadow,update(t,talk,look,won,data,reduce){
  if(reduce){t=.4;talk=false}
  const wave=Math.sin;
  const breath=wave(t*2.7);body.position.y=.006*breath;
  head.rotation.y=.034*wave(t*.92)-look*.025;
  head.rotation.z=.025*wave(t*1.47)+.02;
  head.rotation.x=(talk ? .04*wave(t*10):0)+.025*wave(t*1.65)+look*.235;
  face.eyes.scale.y=t%3.8<.12 ? .09:1;
  let amount=talk?Math.abs(wave(t*14)*.67+wave(t*23)*.33):0;
  face.lip.scale.y=1+1.1*amount;face.jaw.position.y=.018-.009*amount;
  right.up.rotation.x=.175+wave(t*2)*.046;
  right.fore.rotation.x=-.36+wave(t*2+.6)*.04-(data?1.38:0);right.fore.rotation.z=data ? .43:-.18;right.hand.rotation.y=data ? .22:1.38;
  left.up.rotation.z=-.34+wave(t*1.7)*.021;
  left.fore.rotation.x=-1.42+breath*.033-look*.12;
  shard.rotation.set(1.76,1.4*t,.3);shard.position.z=.247+.019*wave(t*2);

  bars.visible=data;bars.position.y=1.56+.01*wave(t*2.4);bars.rotation.y=.07;
  ring.material.opacity=.7+.19*wave(t*3);
 }};
}
