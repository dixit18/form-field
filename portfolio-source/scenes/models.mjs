import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const pi=Math.PI,sin=Math.sin,cos=Math.cos,V=(...a)=>new T.Vector3(...a)
const blue=0x1b4ce0,navy=0x10266e,ink=0x1a1830,gold=0xe7a642,white=0xfff8e6,sky=0x78bdff,red=0xff5b30,skin=0xba683c
const mats=new Map()
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
function group(p,...args){return add(p,new T.Group(),...args)}
function mesh(p,c,g,...pos){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===gold?.32:.58,metalness:c===gold?.35:.05,side:T.DoubleSide}))
 return add(p,new T.Mesh(g,mats.get(c)),...pos)
}
function box(p,c,x,y,z,w,h,d,r=0){return mesh(p,c,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),x,y,z)}
function ball(p,c,x,y,z,w,h=w,d=w){let m=mesh(p,c,new T.SphereGeometry(1,18,12),x,y,z);m.scale.set(w,h,d);return m}
function tube(p,c,a,b,r,s=r,n=12){
 const x=V(...a),y=V(...b),v=y.clone().sub(x)
 let m=mesh(p,c,new T.CylinderGeometry(s,r,v.length(),n),...x.lerp(y,.5).toArray())
 m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return m
}
function tri(p,c,...points){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.computeVertexNormals();return mesh(p,c,g)
}
function paper(p,size,x,y,z){
 let a=group(p,x,y,z);a.scale.setScalar(size)
 for(let s of [-1,1]){
  let tip=[2.55,.13,0],fold=[-1.83,.02,s*.18],end=[-2.4,.21,s*1.46]
  tri(a,s>0?blue:0x427aff,tip,fold,end)
  tri(a,navy,tip,fold,[-1.76,-.72,0])
  tri(a,0x113bbd,tip,[-1.76,-.72,0],[-1.48,-.08,s*.12])
  tube(a,0x80a9ff,end,tip,.012,.002,5)
 }
 return a
}
function flight(p){
 const jet=paper(p,1,0,-.61,0)
 const pilot=group(jet,-.37,.175,.49)
 pilot.rotation.y=.51
 const coat=0xffbb39
 ball(pilot,coat,0,.48,0,.37,.53,.29)
 for(let s of [-1,1]){
  tube(pilot,ink,[s*.16,.14,0],[s*.23,.12,.53],.159,.137)
  tube(pilot,ink,[s*.23,.12,.53],[s*.27,-.27,.86],.14,.097)
  ball(pilot,ink,s*.23,.12,.53,.14)
  box(pilot,white,s*.27,-.29,.95,.24,.19,.42,.085)
  box(pilot,blue,s*.27,-.36,.95,.25,.052,.42,.021)
  tube(pilot,coat,[s*.26,.78,0],[s*.42,.39,.19],.134,.102)
  tube(pilot,coat,[s*.42,.39,.19],[s*.24,.39,.49],.106,.079)
  ball(pilot,coat,s*.42,.39,.19,.105)
  ball(pilot,skin,s*.22,.39,.5,.086)
 }
 const head=group(pilot,0,1.18,0)
 ball(head,skin,0,0,0,.365,.41,.34)
 ball(head,ink,0,.13,-.117,.397,.4,.337)
 for(let i=0;i<8;i++)ball(head,ink,.29*cos(i*.8),.32+sin(i*3)*.041,.197*sin(i*.8),.166,.159,.17)
 for(let s of [-1,1]){
  ball(head,skin,s*.35,-.02,0,.075,.1,.07)
  ball(head,ink,s*.15,0,.32,.028,.052,.031)
  mesh(head,ink,new T.TorusGeometry(.127,.016,8,32),s*.15,0,.348)
  tube(head,ink,[s*.28,.012,.34],[s*.36,.02,0],.014)
 }
 box(head,ink,0,.024,.35,.063,.024,.02)
 for(let i=0;i<15;i++){
  let x=(i-7)*.036
  const lock=new T.CatmullRomCurve3([V(x,.216,.273),V(x+.02,.32,.27),V(x+.09,.431,.21),V(x+.102,.43,.1)])
  mesh(head,i%3?0x322338:0x452e2b,new T.TubeGeometry(lock,9,.018,5,false))
 }
 for(let s of [-1,1]){
  tube(head,gold,[s*.275,.05,.345],[s*.36,.07,.016],.011)
  tube(head,ink,[s*.06,.136,.328],[s*.21,.157,.293],.019)
  tube(pilot,0xf1b32a,[s*.146,.774,.214],[s*.156,.44,.23],.016)
  for(let j=0;j<4;j++)tube(pilot,white,[s*.34,-.257,.93+j*.052],[s*.205,-.244,.93+j*.052],.011)
 }
 ball(head,skin,0,-.07,.343,.05,.039,.049)
 mesh(head,ink,new T.TorusGeometry(.071,.009,6,16,1.65),0,-.09,.314).rotation.z=-2.41
 box(pilot,0xb2c3de,0,.298,.54,.83,.04,.49,.018)
 const lid=box(pilot,0x8296b8,0,.54,.83,.84,.51,.044,.022);lid.rotation.x=.23
 ball(pilot,white,0,.54,.855,.055,.055,.021)
 const scarf=group(pilot,0,.855,-.12)
 ball(pilot,red,0,.856,0,.32,.108,.32)
 const path=new T.CatmullRomCurve3([[0,0,0],[-.08,.04,-.44],[.07,.18,-.83],[-.19,.07,-1.28]].map(v=>V(...v)))
 mesh(scarf,red,new T.TubeGeometry(path,22,.067,6,false))
 head.name='head';jet.name='jet';scarf.name='scarf'
 for(const s of [-1,1]){
  for(let j=0;j<3;j++)box(pilot,white,s*.27,-.19,.91+j*.05,.135,.016,.022)
  tube(pilot,white,[s*.09,.81,.25],[s*.13,.6,.28],.011)
  ball(pilot,gold,s*.13,.59,.28,.022)
  for(let j=0;j<4;j++)tube(jet,white,[-1.94+j*.16,.215,s*1.23],[-1.84+j*.16,.215,s*1.04],.013)
  ball(head,white,s*.15+.01,.023,.352,.012)
 }
 for(let i=0;i<4;i++)box(pilot,navy,0,.326,.4+i*.071,.75,.011,.047)
 return (t,k)=>{head.rotation.y=.28*sin(t*1.6);scarf.rotation.x=.12*sin(t*4);jet.rotation.z=.165+.035*sin(t*2);jet.rotation.x=.09+k*2*pi;jet.position.y=-.61+.065*sin(t*2)+.42*Math.abs(sin(pi*k))}
}
function book(p){
 const island=group(p,0,-.26,0)
 for(const s of [-1,1]){
  const half=group(island);half.rotation.z=s*.11
  box(half,navy,s*1.04,-.22,0,2.11,.14,2.7,.06)
  for(let i=0;i<5;i++)box(half,i%2?0xe6c895:white,s*1.01,-.115+i*.052,0,2,.049,2.57,.018)
  for(let i=0;i<5;i++)box(half,0xceac74,s*1.02,.123,.57+i*.1,1.36-.13*(i%2),.009,.015)
 }
 const world=group(island,0,.1,-.26)
 for(const [x,z,h] of [[-.95,-.48,1.03],[.63,-.46,1.39],[-.16,-.52,1.79],[1.25,.16,.85]]){
  let verts=[],snow=[],n=14
  function v(i,j){
    let a=i*2*pi/n, k=j/6, r=h*(1-k)*(.50+.13*sin(i*13.7)+.055*cos(j*6.7+i*4))
    return [x+r*cos(a)+k*k*.17,k*h+.055*sin(i*2+j)*k*(1-k),z+r*sin(a)]
  }
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){
    let out=j>=4?snow:verts
    out.push(v(i,j),v(i,j+1),v(i+1,j),v(i+1,j),v(i,j+1),v(i+1,j+1))
  }
  tri(world,0x395bbc,...verts);tri(world,white,...snow)
 }
 for(let i=0;i<11;i++){
  let x=-1.7+i*.32,z=.36+sin(i*4)*.21,h=.31+.36*(.5+.5*sin(i*7.5))
  tube(world,gold,[x,0,z],[x,.3,z],.044)
  tube(world,i%2?navy:0x148e98,[x,.18,z],[x,.18+h,z],.19,0,7)
 }
 world.name='valley'
 const sun=group(world,1.04,1.59,-.98)
 mesh(sun,0xffa13b,new T.CylinderGeometry(.31,.31,.04,40)).rotation.x=pi/2
 halo(sun,gold,.364,.012)
 for(let j=0;j<28;j++){
  const ray=group(sun);ray.rotation.z=j*pi/14
  box(ray,gold,0,.438,0,.013,j%2?.085:.139,.018)
 }
 for(let side of [-1,1])for(let i=0;i<8;i++){
  const x=side*(.39+i*.171),z=.35+.36*(.6+.48*sin(i*5.3)),h=.23+.13*cos(i*3)
  tube(world,0x185769,[x,.12,z],[x,.12+h,z],.1,0,6)
 }
 for(let side of [-1,1]){
   const c=group(world,side*1.36,1.32+side*.1,.012)
   for(let j=0;j<3;j++)ball(c,white,(j-1)*.17,0,0,.178,j===1?.15:.089,.07)
 }
 const river=[]
 for(let j=0;j<25;j++){
  let a=j/25,b=(j+1)/25
  function point(t,s){let x=.23*sin(t*9)+s*(.04+.11*t);return [x,.064+.112*Math.abs(x),.1+1.43*t]}
  river.push(point(a,-1),point(a,1),point(b,1),point(b,1),point(b,-1),point(a,-1))
 }
 tri(world,0x329cdd,...river)
 for(let i=0;i<11;i++){
  let x=-1.7+i*.32,z=.36+sin(i*4)*.21,h=.31+.36*(.5+.5*sin(i*7.5))
  for(let j=1;j<=2;j++)tube(world,j===2?0x56baaa:0x208d88,[x,.18+h*j*.26,z],[x,.18+h*(1+j*.17),z],.19-j*.033,0,7)
 }
 for(let s of [-1,1]){
   box(island,gold,2.08*s,.029,0,.023,.08,2.62)
   for(let i=0;i<6;i++)box(island,gold,s*1.04,.012,-1.15+i*.43,1.96,.012,.026)
 }
 const jet=paper(world,.19,0,1.6,.5)
 jet.name="jet";return (t,k)=>{world.scale.y=.13+.87*k;jet.position.x=sin(t*.79)*1.03;jet.position.y=1.63+.18*sin(t*1.58);jet.rotation.z=.27*cos(t*.79)}
}
function chess(p){
 const board=group(p,0,-.96,0)
 box(board,0x111226,0,-.16,0,3.61,.24,3.61,.08)
 box(board,gold,0,-.15,0,3.621,.024,3.621)
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)box(board,(i+j)%2?0x2847a3:white,(i-2)*.7,0,(j-2)*.7,.699,.078,.699,.012)
 for(let [x,z] of [[1.4,-1.4],[0,-1.4],[-1.4,1.4],[1.4,-.7]]){
  const pawn=group(board,x,.044,z)
  const section=[[.22,0],[.239,.034],[.235,.068],[.205,.096],[.192,.12],[.118,.17],[.082,.29],[.083,.372],[.143,.392],[.155,.426],[.11,.444],[.087,.48]]
  mesh(pawn,white,new T.LatheGeometry(section.map(([x,y])=>new T.Vector2(x,y)),26))
  tube(pawn,gold,[0,.09,0],[0,.119,0],.217,.204,24)
  ball(pawn,white,0,.559,0,.156)
  tube(pawn,gold,[0,.41,0],[0,.426,0],.156,.154,24)
 }
 const h=group(board)
 for(const [y,r,s,d,c] of [[.13,.56,.55,.16,navy],[.24,.56,.51,.065,gold],[.37,.49,.32,.25,blue],[.54,.42,.42,.09,gold]])tube(h,c,[0,y-d/2,0],[0,y+d/2,0],r,s,32)
 h.name='knight'
 const loft=(rings,c)=>{
  const p=[],idx=[],n=24
  rings.forEach(([x,y,w,d,a=0],j)=>{
   for(let i=0;i<n;i++){
    let phi=2*pi*i/n
    p.push(x+cos(phi)*w*cos(a),y+cos(phi)*w*sin(a),sin(phi)*d)
    let u=j*n+i,v=j*n+(i+1)%n
    if(j)idx.push(u-n,u,v,v,v-n,u-n)
   }
  })
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();mesh(h,c,g)
 }
 loft([[0,.54,.4,.4],[0,.6,.43,.4],[-.12,.8,.45,.36],[-.19,1.1,.36,.27],[-.22,1.46,.35,.29],[-.16,1.79,.38,.29],[-.03,2.04,.34,.26],[.08,2.19,.23,.2],[.13,2.22,0,0]],blue)
 loft([[-.12,1.95,0,0],[.08,1.93,.34,.3,.75],[.25,1.9,.35,.27,.8],[.43,1.8,.29,.2,.78],[.72,1.55,.19,.16,.87],[.83,1.44,.194,.176,.91],[.93,1.36,.14,.145,.9],[.97,1.33,0,0,.9]],blue)
 for(let s of [-1,1]){
  tube(h,blue,[.077,2.09,.135*s],[-.04,2.54,s*.22],.145,0,12)
  ball(h,gold,.34,1.97,s*.25,.071,.055,.024)
  ball(h,ink,.35,1.97,s*.27,.033,.04,.018)
  ball(h,navy,.84,1.54,s*.158,.071,.039,.026)
  tube(h,gold,[.12,2.16,s*.23],[.15,1.67,s*.31],.022)
  tube(h,gold,[.14,1.67,s*.31],[.72,1.43,s*.18],.022)
  mesh(h,gold,new T.TorusGeometry(.086,.017,6,18),.14,1.67,s*.32)
  tube(h,gold,[.62,1.36,s*.15],[.86,1.64,s*.14],.024)
 }
 for(let j=0;j<13;j++){
  let a=j*.125,x=-.69*sin(a)-.02,y=1.27+cos(a)*.99
  tube(h,navy,[x+.12,y-.095,0],[x-.17,y-.18,0],.142,.015,9)
 }
 h.scale.setScalar(.86)
 return (t,k)=>{h.position.set(-.7+1.4*k,.8*sin(pi*k),.7*k);h.rotation.z=sin(2*pi*k)*.12}
}
function surat(p){
 const base=group(p,0,-.56,0)
 for(let side of [-1,1]){
  for(let i=0;i<8;i++){
    let h=.61+.55*(.5+.5*cos(i*3.95)),x=side*(.98+i*.138)
    box(base,0x111227,x,h*.5,-1.32,.129,h,.18)
    box(base,gold,x,h,-1.32,.13,.02,.18)
    if(i%3===0)tube(base,steel,[x,h,-1.32],[x,h+.21,-1.32],.01)
  }
  tube(base,white,[-2.14,.409,.38+.305*side],[2.14,.409,.38+.305*side],.012)
 }
 const boat=group(base,-.28,.084,1.17)
 boat.rotation.y=-.36
 box(boat,white,0,0,0,.42,.093,.16,.045)
 box(boat,red,0,.053,0,.29,.052,.109,.02)
 box(boat,navy,0,.108,0,.16,.069,.117,.026)
 for(let s of [-1,1])tube(boat,white,[-.15,-.028,s*.077],[-.6,-.028,s*.19],.014,.004)
 
 box(base,navy,0,-.18,0,4.4,.36,3.1,.16)
 box(base,0x3395db,0,0,0,4.37,.09,3.06,.045)
 for(let s of [-1,1]){
  box(base,0x629e73,s*1.68,.09,0,1,.18,3,.07)
  for(let i=0;i<6;i++){
   const x=s*(1.45+.43*(i%2)),z=-1.22+Math.floor(i/2)*.48,h=.45+.7*(.5+sin(i*8+s)*.5)
   box(base,i%2?0x111227:0x81a9e7,x,h/2+.17,z,.35,h,.37,.025)
   for(let j=.31;j<h+.15;j+=.22)box(base,steel,x,j,z+.189,.364,.012,.022)
  }
  for(let x of [1.42,1.91])for(let z of [.83,1.19]){
   tube(base,0x784223,[x*s,.16,z],[x*s,.48,z],.038)
   ball(base,0x139772,x*s,.53,z,.14,.21,.14)
  }
  const a=s*.83
  for(let z of [.09,.67]){
   tube(base,white,[a,0,z],[a,1.82,.38],.064,.034)
   for(let i=-5;i<=5;i++)if(i)tube(base,white,[a,1.31+Math.abs(i)*.094,.38],[a+i*.158,.355,z],.009)
  }
 }
 box(base,white,0,.28,.38,4.36,.12,.64)
 box(base,ink,0,.347,.38,4.36,.02,.54)
 for(let i=-9;i<=9;i++)box(base,gold,i*.22,.36,.38,.12,.01,.022)
 const cars=[red,sky,gold,white].map((c,i)=>{
  let car=group(base,0,.415,i%2?.51:.25)
  box(car,c,0,0,0,.225,.093,.109,.02);box(car,navy,0,.06,0,.12,.055,.09,.01);return car
 })
 base.name='city';cars.forEach((c,i)=>c.name='car'+i)
 for(let s of [-1,1]){
  for(let i=0;i<9;i++){
    const x=s*(.2+.22*i)
    tube(base,navy,[x,.37,.69],[x,.54,.69],.009)
    ball(base,gold,x,.54,.69,.022)
  }
  for(let j=0;j<30;j++)box(base,0x8dc4ff,s*(.1+.94*(.5+.5*cos(j*5.7))),.048,-1.38+(j%11)*.26,.09+(j%3)*.052,.007,.012)
 }
 for(let c of cars)for(let s of [-1,1])ball(c,ink,s*.064,-.036,.058,.023,.023,.012)
 return (t,k)=>{cars.forEach((c,i)=>c.position.x=((t*.57+i*1.1)%4-2)*(i%2?-1:1));base.rotation.y=k*pi}
}
const brass=0xffc46d,steel=0xcddbf6,gem=0x16cb91,black=0x0b152c
function halo(p,c,r,d,x=0,y=0,z=0,N=72){return mesh(p,c,new T.TorusGeometry(r,d,10,N),x,y,z)}
function jewel(p,r,c){
 let pts=[]
 const n=12
 function v(i,h,R,j){let a=(i+j)*pi*2/n;return [r*cos(a)*R,r*h,r*sin(a)*R]}
 for(let i=0;i<n;i++){
  const A=v(i,.44,.61,0),B=v(i+1,.44,.61,0),C=v(i,.17,.94,.5),D=v(i+1,.17,.94,.5),E=v(i,.02,1,0),F=v(i+1,.02,1,0),G=v(i,-.055,1,0),H=v(i+1,-.055,1,0),I=v(i,-.4,.54,.5),J=v(i+1,-.4,.54,.5)
  pts.push([0,.44*r,0],B,A,A,B,C,B,D,C,A,C,E,C,F,E,C,D,F,E,F,G,F,H,G,G,H,I,H,J,I,I,J,[0,-.78*r,0])
 }
 return tri(p,c,...pts)
}
function ring(p){
 const base=group(p,0,-.22,0)
 const band=mesh(base,brass,new T.TorusGeometry(1,.114,28,132));band.scale.z=1.42
 for(let s of [-1,1]){
  halo(base,brass,1,.038,0,0,s*.135,96)
  for(let i=0;i<10;i++){
   let a=.42+i*.117,q=group(base,s*1.104*sin(a),1.104*cos(a),0)
   q.rotation.z=-s*a
   jewel(q,.069,steel)
   for(let d of [-1,1])ball(q,brass,.053,.018,d*.067,.026)
  }
  for(let d of [-1,1])tube(base,brass,[s*.74,.69,d*.055],[s*.295,1.23,d*.23],.059,.041)
 }
 for(let s of [-1,1])for(let side of [-1,1]){
  let points=Array.from({length:15},(_,i)=>{
   let a=i/14*pi
   return V(s*(.29+.245*cos(a)),1.005+.097*sin(a)-.104*cos(a),side*.12)
  })
  mesh(base,brass,new T.TubeGeometry(new T.CatmullRomCurve3(points),18,.021,8,false))
  for(let j=0;j<26;j++){
   let a=.438+j*.044
   mesh(base,brass,new T.SphereGeometry(.018,7,5),s*1.033*sin(a),1.033*cos(a),side*.154)
  }
 }
 const crown=group(base,0,1.37,0);crown.name='crown'
 jewel(crown,.51,gem).name='stone'
 for(let i=0;i<6;i++){
  let a=(i+.5)*pi/3,x=cos(a),z=sin(a)
  tube(crown,brass,[x*.19,-.37,z*.19],[x*.497,.086,z*.497],.049,.035)
  ball(crown,brass,x*.49,.089,z*.49,.046)
 }
 for(let j=0;j<6;j++){
  let curve=Array.from({length:18},(_,i)=>{
    let a=(j+.5+i/17)*pi/3,r=.405-.075*sin(i*pi/17)
    return V(r*cos(a),-.116-.155*sin(i*pi/17),r*sin(a))
  })
  mesh(crown,brass,new T.TubeGeometry(new T.CatmullRomCurve3(curve),18,.017,7,false))
 }
 for(let [r,h] of [[.39,-.135],[.28,-.274]])halo(crown,brass,r,.028,0,h).rotation.x=pi/2
}
function dial(p,c,x,y,z,r,d){
 const a=tube(p,c,[x,y,z-d*.5],[x,y,z+d*.5],r,r,64)
 return a
}
function watch(p){
 dial(p,steel,0,0,0,1.18,.32)
 dial(p,0x111222,0,0,.175,1.127,.055)
 for(let i=0;i<96;i++){
  let a=i*pi/48
  let knurl=box(p,brass,sin(a)*1.179,cos(a)*1.179,0,.024,.015,.197)
  knurl.rotation.z=-a
 }
 for(let r of [1.077,1.094])halo(p,brass,r,.009,0,0,.219)
 for(let s of [-1,1])dial(p,brass,s*.451,0,.251,.029,.012)
 for(let [r,z,w,c] of [[1.13,.166,.061,brass],[1.034,.215,.012,steel],[.84,.208,.006,brass],[1.151,-.142,.028,brass]])halo(p,c,r,w,0,0,z)
 for(let i=0;i<60;i++){
   const a=i*pi/30,q=group(p);q.rotation.z=a
   const major=i%5===0
   box(q,major?brass:steel,0,.954,.22,major?.051:.012,major?.142:.055,.02)
   if(major)box(q,white,0,.965,.234,.021,.086,.004)
 }
 for(let s of [-1,1]){
   dial(p,0x1d3155,s*.451,0,.209,.246,.012)
   halo(p,brass,.245,.009,s*.451,0,.22,32)
   for(let j=0;j<16;j++)box(p,white,s*.451+.211*sin(j*pi/8),.211*cos(j*pi/8),.224,.013,.014,.011)
   let q=group(p,s*.451,0,.235);q.rotation.z=s*1.04;box(q,brass,0,.081,0,.015,.196,.015)
   tube(p,steel,[s*.34,1.105,0],[s*.34,1.245,0],.072)
 }
 tube(p,brass,[0,1.1,0],[0,1.37,0],.142)
 for(let j=0;j<5;j++)tube(p,brass,[0,1.22+j*.035,0],[0,1.24+j*.035,0],.167)
 halo(p,brass,.274,.038,0,1.56)
 for(let [i,h] of [.62,.83,.95].entries()){
  let q=group(p,0,0,.265+i*.04);q.name='hand'+i
  box(q,i===2?red:brass,0,h*.4,0,i===2?.019:.065,h*1.17,.02)
  if(i!==2)box(q,white,0,h*.57,.016,.03,h*.68,.014)
 }
 dial(p,brass,0,0,.374,.068,.043)
}
function count(p){
 box(p,0x111224,0,-.82,0,3.07,.19,1.84,.08)
 box(p,steel,0,-.91,0,3.02,.06,1.8,.025)
 for(let j=0;j<3;j++)for(let i=0;i<7;i++){
  let q=group(p,(i-3)*.398,-.724,(j-1)*.54);q.name='bar'+(j*7+i)
  box(q,[0x166872,0x21cbad,0xaaefd2][j],0,.5,0,.319,1,.408,.039)
  box(q,0xc6fff1,0,.992,0,.298,.023,.391,.01)
  for(let z of [-.202,.202])for(let x of [-.151,.151])box(q,0x589aaf,x,.5,z,.01,.93,.01)
 }
}
function sign(p){
 for(let i=0;i<3;i++){
  const q=group(p,0,0,i*.067);q.name='doc'+i
  box(q,[0x594db6,0xaa9cfd,0xfffaf4][i],0,0,0,1.89,2.39,.065,.03)
  if(i<2)continue
  let points=Array.from({length:100},(_,k)=>V(-.69+k*.009+.074*sin(k*.35),-.671+.16*sin(k*.28)*Math.exp(-k*.019),.061))
  mesh(q,0x3a29bd,new T.TubeGeometry(new T.CatmullRomCurve3(points),96,.012,6,false)).name='ink'
  let seal=group(q,.58,-.73,.075);seal.name='seal'
  dial(seal,0x5833ed,0,0,0,.206,.044);halo(seal,brass,.17,.014,0,0,.022)
  tube(seal,white,[-.11,0,.034],[-.034,-.073,.034],.018);tube(seal,white,[-.034,-.073,.034],[.101,.078,.034],.018)
 }
 const pen=group(p,.2,-.69,.28);pen.name='pen';pen.rotation.z=-.69
 tri(pen,brass,[0,0,0],[.089,.206,0],[0,.32,.055],[-.089,.206,0],[0,0,0],[0,.32,.055],
  [-.089,.206,0],[0,.32,.055],[-.074,.35,0],[.089,.206,0],[.074,.35,0],[0,.32,.055])
 tri(pen,brass,[-.089,.206,0],[.089,.206,0],[0,0,0],[-.089,.206,0],[0,.32,-.04],[.089,.206,0])
 tube(pen,black,[0,0,.005],[0,.23,.043],.003)
 ball(pen,black,0,.207,.039,.016)
 tube(pen,brass,[0,.287,0],[0,.355,0],.064,.086)
 for(let j=0;j<10;j++)tube(pen,brass,[0,.5+j*.033,0],[0,.506+j*.033,0],.086,.086,24)
 ball(pen,black,0,2.087,0,.102,.074,.102)
 ball(pen,brass,0,1.606,.119,.029)
 
 tube(pen,0x111225,[0,.33,0],[0,2.06,0],.075,.111,40)
 for(let y of [.32,.46,1.47,1.53,2.05])tube(pen,brass,[0,y,0],[0,y+.032,0],y<1?.083:.114)
 box(pen,brass,0,1.826,.111,.038,.439,.025)
}
import fs from 'node:fs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
globalThis.FileReader=class {readAsArrayBuffer(b){b.arrayBuffer().then(v=>{this.result=v;this.onloadend()})}}
for(let build of [ring,watch,count,sign,flight,book,chess,surat]){
 const root=new T.Group(),all=new Map()
 build(root)
 root.traverse(o=>{
  if(!o.isMesh)return
  let m=o.material,g=o.geometry,c=m.color.getHex()
  m.metalness=c===brass||c===steel||c===gold?.94:c===gem?.72:c===black?.6:.14
  m.roughness=c===gem?.055:m.metalness>.4?.183:.42
  if(c===gem||c===steel)m.flatShading=true
  if(!g.attributes.uv){
   const coords=[],pos=g.attributes.position
   for(let i=0;i<pos.count;i++)coords.push(pos.getX(i)*.46+.5,(pos.getY(i)+pos.getZ(i))*.41)
   g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  }
  let uv=g.attributes.uv
  if(c===0x111222||c===0x1d3155){
    let pos=g.attributes.position,r=c===0x111222?1.127:.246
    for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/(r*2),.5+pos.getZ(i)/(r*2))
  }else for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
  m.name=c.toString(16)
  g.clearGroups()
  let key=JSON.stringify([g.attributes.position.array.join(','),g.attributes.normal.array.join(','),uv.array.join(',')])
  if(!all.has(key))all.set(key,g)
  o.geometry=all.get(key)
 })
 const glb=await new GLTFExporter().parseAsync(root,{binary:true})
 const packed=decorate(Buffer.from(glb),build.name)
 fs.writeFileSync((process.env.MODEL_DIR||'../../public/portfolio')+'/'+build.name+'.glb',packed)
}
function decorate(bytes,name){
 const length=bytes.readUInt32LE(12)
 const doc=JSON.parse(bytes.subarray(20,20+length))
 let binary=bytes.subarray(28+length)
 const used={}
 function map(key){
  if(used[key])return used[key]
  const bytes=fs.readFileSync(key+'.jpg')
  const bufferView=doc.bufferViews.push({buffer:0,byteOffset:binary.length,byteLength:bytes.length})-1
  binary=Buffer.concat([binary,bytes,Buffer.alloc((4-bytes.length%4)%4)])
  const source=(doc.images??=[]).push({name:key,mimeType:'image/jpeg',bufferView})-1
  const index=(doc.textures??=[]).push({source})-1
  return used[key]={index}
 }
 for(let m of doc.materials){
  const c=parseInt(m.name,16),p=m.pbrMetallicRoughness
  function surface(key,metal,rough,tint=true){
   p.baseColorTexture=map(key);p.metallicFactor=metal;p.roughnessFactor=rough
   if(tint)p.baseColorFactor=[1,1,1,1]
  }
  if([brass,steel,gold].includes(c)){
   m.normalTexture={...map('brush'),scale:c===steel?.24:.092}
   p.roughnessFactor=c===steel?.21:.143
   if(c===brass)p.baseColorFactor=[1,.65,.303,1]
  }
  if(c===0x111222||c===0x1d3155)surface(c===0x111222?'dial':'register',.24,.38)
  if(c===0x111224)surface('chassis',.55,.29)
  if(c===0x111225){surface('resin',.28,.14);m.normalTexture={...map('brush'),scale:.08}}
  if(c===0x111226)surface('wood',.08,.34)
  if([0x166872,0x21cbad,0xaaefd2].includes(c)){
   surface('ribbed',.33,.17,false)
   m.normalTexture={...map('brush'),scale:.26}
  }
  if(name==='sign'&&c===0xfffaf4)surface('vellum',.01,.76)
  if(name==='chess'&&[blue,white,0x2847a3].includes(c))surface('marble',.18,.24,false)
  if(c===0x3395db){surface('river',.32,.26);m.normalTexture={...map('brush'),scale:.71}}
  if(c===0x111227||c===0x81a9e7)surface('windows',.21,.3)
  if(name==='book'&&[white,navy,0x395bbc].includes(c)||name==='flight'&&[0xffbb39,red,blue,0x427aff].includes(c)){
    surface('linen',.01,.69,false);m.normalTexture={...map('weave'),scale:.51}
  }
 }
 doc.buffers[0].byteLength=binary.length
 let json=Buffer.from(JSON.stringify(doc))
 json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const u=n=>{let b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
 return Buffer.concat([bytes.subarray(0,8),u(28+json.length+binary.length),u(json.length),Buffer.from('JSON'),json,u(binary.length),Buffer.from('BIN\0'),binary])
}
