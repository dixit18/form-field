function arrow(ctx,x1,y1,x2,y2,caption,vertical=false){
 ctx.strokeStyle='#617261';ctx.fillStyle='#435344';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 let a=Math.atan2(y2-y1,x2-x1);for(let [x,y,b] of [[x1,y1,a],[x2,y2,a+Math.PI]]){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(b-.58)*7,y+Math.sin(b-.58)*7);ctx.lineTo(x+Math.cos(b+.58)*7,y+Math.sin(b+.58)*7);ctx.closePath();ctx.fill()}
 ctx.font='600 12px DM,Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.save();ctx.translate((x1+x2)/2,(y1+y2)/2);if(vertical)ctx.rotate(-Math.PI/2);let w=ctx.measureText(caption).width+12;ctx.fillStyle='#faf9f2';ctx.fillRect(-w/2,-8,w,16);ctx.fillStyle='#435344';ctx.fillText(caption,0,0);ctx.restore();
}
export function drawPlan(canvas,result,view='plan',exportMode=false){
 const {s,p,left,frontClear,geometricFit}=result;
 const cssW=exportMode?1200:Math.max(300,canvas.clientWidth),cssH=exportMode?850:Math.max(320,canvas.clientHeight),ratio=exportMode?1:Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(cssW*ratio);canvas.height=Math.round(cssH*ratio);let c=canvas.getContext('2d');c.scale(ratio,ratio);c.fillStyle='#faf9f2';c.fillRect(0,0,cssW,cssH);
 const pad=cssW<450?42:55,top=exportMode?100:75,bottom=exportMode?190:82;
 const H=view==='front'?s.height:s.depth,fullW=Math.max(s.width,left+p.width)-Math.min(0,left),minX=Math.min(0,left);
 const scale=Math.max(.01,Math.min((cssW-2*pad)/fullW,(cssH-top-bottom)/Math.max(H,view==='front'?p.height:p.depth+20)));
 const ww=s.width*scale,hh=H*scale;const x=(cssW-fullW*scale)/2-minX*scale,y=top+(cssH-top-bottom-hh)/2;
 const sx=x+left*scale,sw=p.width*scale,sd=p.depth*scale;
 c.textAlign='left';c.font='600 12px DM,Arial';c.fillStyle='#586655';c.fillText(view==='front'?'FRONT ELEVATION':'FLOOR PLAN',pad,30);c.font='12px DM,Arial';c.fillStyle='#7e8376';
 if(cssW>370){c.textAlign='right';c.fillText('All dimensions in mm',cssW-pad,30)}
 c.fillStyle='#ede9dc';c.fillRect(x,y,ww,hh);
 c.lineWidth=1;c.strokeStyle='#c7c5b6';c.strokeRect(x,y,ww,hh);
 if(s.side){c.fillStyle='#d8dcca88';c.fillRect(x,y,Math.min(s.side*scale,ww/2),hh);c.fillRect(x+ww-Math.min(s.side*scale,ww/2),y,Math.min(s.side*scale,ww/2),hh)}
 if(s.obstacle&&s.zoneWidth>0){let ox=x+s.zoneStart*scale,ow=s.zoneWidth*scale;c.fillStyle='#dd9d8052';c.fillRect(ox,y,ow,hh);c.save();c.beginPath();c.rect(ox,y,ow,hh);c.clip();c.strokeStyle='#bb755b77';c.lineWidth=1;for(let i=-hh;i<ow+hh;i+=12){c.beginPath();c.moveTo(ox+i,y);c.lineTo(ox+i-hh,y+hh);c.stroke()}c.restore();if(ow>46){c.font='700 10px DM,Arial';c.fillStyle='#a26048';c.textAlign='center';c.fillText('RESERVED',ox+ow/2,y+15)}}
 const line=geometricFit?'#526e52':'#ac5849';
 if(view==='plan'){let sy=y+20*scale;c.fillStyle=geometricFit?'#b8c7ad':'#d9a695';c.fillRect(sx,sy,sw,sd);c.strokeStyle=line;c.lineWidth=2;c.strokeRect(sx,sy,sw,sd);c.fillStyle='#e6eadf';c.fillRect(sx+3,sy+3,Math.max(0,sw-6),Math.max(0,sd-6));const count=Math.max(3,Math.round(p.width/240)+1);c.fillStyle=line;for(let i=0;i<count;i++)for(let k of [.13,.87]){c.beginPath();c.arc(sx+5+(sw-10)*i/(count-1),sy+sd*k,2.4,0,Math.PI*2);c.fill()}if(sd>19&&sw>70){c.fillStyle=line;c.textAlign='center';c.font='700 11px DM,Arial';c.fillText('HOLD SHELF',sx+sw/2,sy+sd/2+4)}
  if(frontClear>0&&hh-sd-20*scale>25)arrow(c,x+ww*.5,y+sd+20*scale+5,x+ww*.5,y+hh-4,frontClear+' mm',true);
 }else{let base=y+hh,sh=p.height*scale;c.fillStyle=geometricFit?'#b8c7ad33':'#d9a69555';c.fillRect(sx,base-sh,sw,sh);c.strokeStyle=line;c.lineWidth=Math.max(1.5,scale*11);for(let z of [68,535,890]){c.beginPath();c.moveTo(sx,base-z*scale);c.lineTo(sx+sw,base-z*scale);c.stroke()}let n=Math.max(3,Math.round(p.width/240)+1);for(let i=0;i<n;i++){c.beginPath();c.moveTo(sx+4+(sw-8)*i/(n-1),base-4);c.lineTo(sx+4+(sw-8)*i/(n-1),base-sh+4);c.stroke()}arrow(c,sx-12,base-sh,sx-12,base,p.height+' mm',true)}
 arrow(c,x,y-22,x+ww,y-22,s.width+' mm');arrow(c,sx,y+hh+22,sx+sw,y+hh+22,p.width+' mm');arrow(c,x+ww+19,y,x+ww+19,y+hh,H+' mm',true);
 if(!exportMode)return;
 c.fillStyle='#26372b';c.font='700 21px DM,Arial';c.textAlign='left';c.fillText('Hold / Space — planning brief',pad,64);let yy=cssH-128;c.font='700 15px DM,Arial';c.fillText('Room '+s.width+' W × '+s.height+' H × '+s.depth+' D mm',pad,yy);c.font='13px DM,Arial';c.fillStyle='#5d6858';c.fillText('Model '+p.width+' × 900 × 384 mm  |  Left edge '+Math.round(left)+' mm  |  '+result.status,pad,yy+26);c.fillText('Front clearance '+frontClear+' mm; required '+s.front+' mm. '+(p.disputed?'Verify 2284 vs 2294 mm width.':'Standard dimensions from published PDF.'),pad,yy+49);c.fillText('Independent geometric preview only. Verify fit, anchoring, actual stock and price with Casegoods.',pad,yy+72)
}
