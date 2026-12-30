// Original surface artwork. Run offline in a browser with Canvas2D.
function paint(){
 const output={}
 let state=1471
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 let c=document.createElement("canvas"),g=c.getContext("2d"),N
 const {sin,cos,PI}=Math
 function begin(n,col){c.width=c.height=N=n;g.fillStyle=col;g.fillRect(0,0,n,n)}
 function save(name,q=.89){output[name]=c.toDataURL("image/jpeg",q).split(',')[1]}
 function line(x,y,X,Y,col,w=1){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
 function arc(x,y,r,col,w=1){g.beginPath();g.arc(x,y,r,0,PI*2);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function label(t,x,y,size,col,font='serif',align='center'){g.fillStyle=col;g.font=size+'px '+font;g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y)}
 function grain(level){
  const a=g.getImageData(0,0,N,N)
  for(let i=0;i<a.data.length;i+=4){let v=(rand()-.5)*level;for(let j=0;j<3;j++)a.data[i+j]+=v}
  g.putImageData(a,0,0)
 }
 const ivory='#ffe4b1',gold='#c49962',dark='#192956'
 begin(1024,'#071329')
 for(let i=0;i<3200;i++){
   let a=i*.001964
   line(512,512,512+510*cos(a),512+510*sin(a),'rgba(116,171,207,'+(.035+rand()*.3*(.5+.5*cos(3*a)))+')')
 }
 for(let j=0;j<140;j++){
  g.beginPath()
  for(let i=0;i<=300;i++){
   const a=i*PI/150,r=214+95*sin(9*a+j*.046)+j*.49
   g.lineTo(512+r*cos(a),512+r*sin(a))
  }
  g.strokeStyle='#bac8d731';g.lineWidth=.75;g.stroke()
 }
 for(let r of [466,462,393,388,300,297,152,148])arc(512,512,r,gold,1.7)
 for(let i=0;i<300;i++){
  let a=i*PI/150
  line(512+455*cos(a),512+455*sin(a),512+448*cos(a),512+448*sin(a),ivory,1.1)
 }
 for(let i=1;i<=12;i++){
  let a=i*PI/6
  label(i,512+343*sin(a),515-343*cos(a),49,ivory)
 }
 label('C L O C K B O O K',512,304,23,ivory)
 label('S U R A T',512,338,14,gold,'sans-serif')
 label('D • P',512,721,32,ivory)
 label('A U T O M A T I C',512,760,12,gold,'sans-serif')
 grain(9);save('dial',.85)
 begin(256,'#071831')
 for(let j=1;j<128;j+=3)arc(128,128,j,'#70859866',1.3)
 for(let j=0;j<12;j++){
  let a=j*PI/6
  label(j?j*5:60,128+81*sin(a),128-81*cos(a),18,ivory)
 }
 save('register')
 begin(1024,'#f3e8d4')
 g.strokeStyle='#967243';g.strokeRect(52,43,920,938);g.strokeRect(58,49,908,926)
 for(let j=0;j<95;j++){
  g.beginPath()
  for(let i=0;i<=380;i++){
   let a=i*PI/190,r=221+46*cos(12*a+j*.065)+.6*j
   g.lineTo(512+1.15*r*cos(a),518+.81*r*sin(a))
  }
  g.strokeStyle='#ac874022';g.stroke()
 }
 label('D O V A L I D S I G N',512,115,25,dark,'sans-serif')
 label('Agreement',512,200,92,dark)
 line(110,258,914,258,'#a18045',2)
 label('Nº  0 0 4',110,286,19,dark,'serif','left')
 label('D I G I T A L   C O P Y',914,286,16,dark,'sans-serif','right')
 for(let i=0;i<3;i++){
  let y=351+i*135
  label(['I.   Scope of work','II.   Terms of delivery','III.   Acceptance'][i],110,y,25,dark,'serif','left')
  for(let j=0;j<4;j++){
   let x=110
   while(x<(j===3?600:865)){
    let w=15+rand()*47
    line(x,y+28+j*16,x+w,y+28+j*16,'#4d4f61',4);x+=w+6
   }
  }
 }
 line(112,874,660,874,dark,2);label('A U T H O R I Z E D    S I G N A T U R E',112,905,16,dark,'sans-serif','left')
 for(let r of [98,104,110])arc(827,825,r,'#9e784a',2)
 grain(12);save('vellum',.83)
 begin(512,'#24283c')
 for(let j=0;j<2000;j++){
  let x=rand()*512,y=rand()*512
  line(x,y,x+rand()*62,y+rand()*1.6,'#b5a27522')
 }
 for(let j=0;j<6;j++){
  let y=40+j*82
  line(0,y,512,y,'#e3a36355',1)
  for(let i=0;i<32;i++)line(i*16,y,i*16,y+(i%4?6:15),'#e1ae7caa',1.3)
 }
 save('chassis')
 begin(256,'#fff')
 for(let j=0;j<256;j++){
  let v=100+j*.54+20*cos(j*.55)
  g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(0,255-j,256,1)
 }
 for(let i=0;i<14;i++)line(0,i*18,256,i*18,'#f3ffff',1.6)
 for(let i=0;i<8;i++)line(i*32,0,i*32,256,'#ffffff4a',2)
 save('ribbed')
 begin(256,'#fff')
 for(let i=0;i<256;i++){
  line(i,0,i,256,'rgba(44,39,32,'+rand()*.22+')')
  for(let j=0;j<256;j+=8)line(i,j,i+4,j+4,'#76655633')
 }
 grain(22);save('linen')
 begin(512,'#102953')
 for(let j=0;j<190;j++){
  g.beginPath()
  for(let i=0;i<=512;i+=2)g.lineTo(i,j*3+13*sin(i*.018+sin(j*.041))+6*cos(i*.052+j*.085)+rand()*1.7)
  g.strokeStyle=j%21?'#5a91c054':'#e8b271bf';g.lineWidth=rand()*2.5;g.stroke()
 }
 grain(10);save('resin')
 begin(256,'#124863')
 for(let j=0;j<630;j++){
  let x=rand()*256,y=rand()*256
  line(x,y,x+rand()*23,y+rand()*3,'rgba(102,205,241,'+rand()*.53+')',1.2)
 }
 save('river')
 begin(128,'#264361')
 for(let j=0;j<8;j++)for(let i=0;i<6;i++){
  g.fillStyle=rand()<.22?'#ffdd94':rand()<.5?'#4f7091':'#1b354e'
  g.fillRect(i*21+2,j*16+2,17,12)
 }
 save('windows')
 begin(512,'#532f23')
 for(let j=0;j<730;j++){
  g.beginPath()
  for(let i=0;i<=512;i+=4)g.lineTo(i,j*.72+5*sin(i*.03+sin(j*.018))+10*cos(i*.009+j*.025)+rand()*1.5)
  g.strokeStyle='rgba(231,171,91,'+rand()*.38+')';g.lineWidth=rand()*2.2;g.stroke()
 }
 save('wood')
 begin(512,'#faf6e8')
 for(let j=0;j<32;j++){
  g.beginPath();let y=rand()*512
  for(let i=0;i<=512;i++)g.lineTo(i,y+sin(i*.023+j)*18+sin(i*.13+j)*4+i*.4+rand()*3)
  g.strokeStyle='#513d2838';g.lineWidth=rand()*3;g.stroke()
 }
 grain(17);save('marble')
 begin(512,'#7f7fff')
 for(let j=0;j<2200;j++){
  let x=rand()*512,y=rand()*512
  line(x,y,x+rand()*235,y+rand()*2,'rgba(129,'+(rand()>.5?173:79)+',252,.62)',1)
 }
 save('brush',.85)
 begin(256,'#7f7fff')
 for(let i=0;i<256;i++){
  for(let j=0;j<256;j++){
   g.fillStyle='rgb('+(128+22*sin(i*1.57))+','+(128+24*cos(j*1.57))+',252)'
   g.fillRect(i,j,1,1)
  }
 }
 save('weave',.98)
 return output
}
