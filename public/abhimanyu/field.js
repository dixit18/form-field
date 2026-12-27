const screenArt=$('canvas'),c=screenArt.getContext('2d'),tau=Math.PI*2;
let w,h,sky,lastFrame=0;
function resize(){
 w=innerWidth;h=innerHeight;let scale=Math.min(1.6,devicePixelRatio);
 screenArt.width=w*scale;screenArt.height=h*scale;c.scale(scale,scale);
 sky=c.createRadialGradient(w*.5,h*.32,0,w*.5,h*.32,Math.max(w,h)*.66);
 ['#944314','#54240e','#230e07','#0f0604'].forEach((x,i)=>sky.addColorStop(i/3,x))
}
resize();addEventListener('resize',resize);
const sparks=Array.from({length:135},()=>[Math.random(),Math.random(),Math.random()**3]);
const soldiers=[];
for(let ring=1;ring<=7;ring++){
 for(let row=0;row<3;row++){
 let count=ring*30+28;
 for(let i=0;i<count;i++)soldiers.push([ring*4+row*.67+Math.random()*.17,i/count-.5,ring,i%19===0&&row===1,Math.random()])
 }
}
function unit(flag,lit){
 let s=document.createElement('canvas');s.width=50;s.height=80;let a=s.getContext('2d');
 a.fillStyle='#19090190';a.beginPath();a.ellipse(18,75,17,4,0,0,tau);a.fill();
 a.fillStyle=lit?'#ffc16b':'#cf7335';a.fillRect(29,9,1.6,62);
 a.beginPath();a.moveTo(30,1);a.lineTo(27,13);a.lineTo(33,13);a.fill();
 if(flag){a.fillStyle='#ea3c13';a.beginPath();a.moveTo(29,11);a.lineTo(2,8);a.lineTo(11,17);a.lineTo(2,20);a.lineTo(29,24);a.fill()}
 a.fillStyle='#230c07';a.strokeStyle=lit?'#ffdc8a':'#e88539';a.lineWidth=2;
 a.beginPath();a.moveTo(11,74);a.lineTo(16,45);a.lineTo(25,44);a.lineTo(31,74);a.fill();a.stroke();
 for(let [x,y,r] of [[20,39,6],[16,56,10],[16,56,3]]){a.beginPath();a.arc(x,y,r,0,tau);a.fill();a.stroke()}
 return s
}
let sprites=[unit(false,false),unit(false,true),unit(true,true)];
function drawField(t){
 let k=reduced?1:Math.min(1,(performance.now()-entered)/2000);
 angle+=(turn-angle)*(reduced?1:.075);
 let gap=page===4?.38:.38*(1-k)**3;
 let f=Math.min(w*1.31,h*1.37),cy=h*(w<h?.31:.37);
 let distance=page===4?85+14*k:99,tilt=.54,army=[];
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 for(let [r,b,j,flag,v] of soldiers){
 let a=b*(tau-gap)+Math.PI+angle+Math.sin(t*.36+j)*.057;
 let z=r*Math.cos(a),p=f/(distance-z*.84),x=w/2+r*Math.sin(a)*p,y=cy+z*p*tilt;
 if(x<-20||x>w+20)continue;
 army.push([x,y,p,flag?2:v>.44?1:0,v])
 }
 army.sort((a,b)=>a[1]-b[1]);
 for(let [x,y,p,i,v] of army){let size=p*(2.35+.38*v)*(i===2?1.55:1);c.drawImage(sprites[i],x-size*.26,y-size*.93,size*.625,size)}
 let glow=c.createRadialGradient(w/2,cy,0,w/2,cy,35);
 glow.addColorStop(0,'#fffad8');glow.addColorStop(.13,'#ffbd36');glow.addColorStop(1,'#ff681200');c.fillStyle=glow;c.fillRect(w/2-35,cy-35,70,70);
 c.strokeStyle='#ffdb90';c.beginPath();c.ellipse(w/2,cy,15+3*Math.cos(t*3),9,0,0,tau);c.stroke();
 c.font='bold 10px Arial';c.textAlign='center';c.fillStyle='#ffdc96';c.fillText('ABHIMANYU',w/2,cy-24);
}
function render(ms){
 requestAnimationFrame(render);
 if(ms-lastFrame<(reduced?120:30))return;
 lastFrame=ms;let t=reduced?0:ms/1000;c.clearRect(0,0,w,h);
 if(page===4||page===5)drawField(t);
 c.globalCompositeOperation='lighter';
 for(let [x,y,v] of sparks){
 let a=(x*w+t*(5+v*15)+w)%w,b=h-((y*h+t*(7+v*30))%h);
 c.fillStyle='rgba(255,139,39,'+(.34+.26*Math.sin(t*2+x*66))+')';
 c.beginPath();c.ellipse(a,b,.55+v,1+v*2,.55,0,tau);c.fill()
 }
 c.globalCompositeOperation='source-over'
}
requestAnimationFrame(render)
