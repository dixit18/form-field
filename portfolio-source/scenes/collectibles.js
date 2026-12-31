import * as T from 'three'
const {sin,PI}=Math
export function collectible(i,model,get){
 if(i===2){
  model.scale.setScalar(7.8)
  model.position.y=-.64
  const knight=get('piece_knight_white_01'),pawn=get('piece_pawn_black_02')
  const square=.05788
  function stand(name,x,z,size){
   const p=get(name)
   p.position.set(x*square,.0174,z*square);p.scale.setScalar(size)
  }
  stand('piece_king_white',-2.5,-1.5,1.28)
  stand('piece_king_black',2.5,-2.5,1.23)
  stand('piece_rook_black_01',2.5,2.5,1.3)
  stand(pawn.name,.5,.5,1.15)
  knight.traverse(m=>{
   if(!m.isMesh)return
   m.material=m.material.clone()
   m.material.color.setHex(0x1960d9)
   m.material.roughness=.32
   m.material.metalness=.24
  })
  knight.scale.setScalar(2.13);knight.rotation.y=1.48
  return (t,k,reveal)=>{
   knight.position.set((-1.5+2*k)*square,.0174+.107*sin(k*PI)+.075*reveal,(-.5+k)*square)
   knight.rotation.z=.18*sin(k*PI*2)
   const hit=T.MathUtils.smoothstep(k,.58,.98)
   pawn.position.x=(.5+4.35*hit)*square
   pawn.position.y=.0174+.058*sin(hit*PI)
   pawn.rotation.z=-hit*PI*.48
   pawn.scale.setScalar(1.15*(1-hit))
   pawn.visible=hit<.995
  }
 }
 if(i===5){
  model.scale.setScalar(44);model.position.y=-.32;model.rotation.z=.23
  const hour=get('pocket_watch_hand_hours'),minute=get('pocket_watch_hand_minutes'),second=get('pocket_watch_hand_secondes')
  return (t,k,reveal,still)=>{
   const seconds=Date.now()/1000+19800-3600*reveal
   hour.rotation.z=2.57-2*PI*(seconds%43200)/43200
   minute.rotation.z=-.954-2*PI*(seconds%3600)/3600
   second.rotation.z=.518-2*PI*(seconds%60)/60
   model.rotation.z=.23+.23*reveal+.025*sin(t)
  }
 }
 if(i!==6)return
 model.scale.setScalar(5.35);model.position.y=-1.31
 const lid=get('classic_laptop_screen')
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=416
 const ctx=canvas.getContext('2d')
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const screen=new T.Mesh(new T.PlaneGeometry(.445,.363),new T.MeshBasicMaterial({map}))
 screen.position.set(0,.2416,.007)
 lid.add(screen)
 let last=-1
 return (t,k,reveal)=>{
  lid.rotation.x=-.13+1.31*reveal
  if(Math.floor(t*12)+Math.round(reveal*60)*100000===last)return
  last=Math.floor(t*12)+Math.round(reveal*60)*100000
  ctx.fillStyle='#070f27';ctx.fillRect(0,0,512,416)
  ctx.font='bold 47px Arial';ctx.fillStyle='#e8f4ff';ctx.fillText('Metricwise',30,72)
  ctx.fillStyle='#56f0c4';ctx.beginPath();ctx.arc(460,54,10,0,PI*2);ctx.fill()
  for(let j=0;j<3;j++){
   ctx.fillStyle='#243757';ctx.fillRect(32,126+90*j,444,2)
  }
  ctx.beginPath()
  for(let j=0;j<14;j++){
   const y=374-(73+11*j-sin(j*1.38+t*.85)*31)*T.MathUtils.smoothstep(1-reveal,0,.45+.04*j)
   ctx.fillStyle='#326fe1';ctx.fillRect(32+32*j,y,23,374-y)
   ctx.lineTo(43+32*j,y-27)
  }
  ctx.strokeStyle='#82e9ff';ctx.lineWidth=6;ctx.stroke();map.needsUpdate=true
 }
}
