import * as T from 'three'
import {rng,TAU,noise,mix} from './core.js'

// Ink, paper and landscapes for the framed prints. No network fonts or images.
// The wall art lives in the same visibility group as the furniture.
function panorama(c,r,seed,y=0,h=320){
 c.save();c.translate(0,y)
 c.beginPath();c.rect(0,0,512,h);c.clip()
 const dusk=seed%3===0,pine=seed%3===1
 const gradient=c.createLinearGradient(0,0,0,h)
 gradient.addColorStop(0,dusk?'#884a40':pine?'#526f74':'#538091')
 gradient.addColorStop(.45,dusk?'#ffb55d':'#ead7b4')
 gradient.addColorStop(1,dusk?'#c05133':'#f0c787')
 c.fillStyle=gradient;c.fillRect(0,0,512,h)
 c.fillStyle='#ffe8ab';c.beginPath();c.arc(93+r()*322,h*.31,h*.11,0,TAU);c.fill()
 for(let i=0;i<57;i++){
   const x=r()*520,sy=h*r()*.413
   c.fillStyle='rgba(255,226,189,.24)'
   c.beginPath();c.ellipse(x,sy,3+r()*71,r()*h*.019,-.035,0,TAU);c.fill()
 }
 const colors=dusk?['#cd7660','#ad5342','#783c36','#543131','#29282b']:['#968887','#797581','#4e6267','#374f50','#24393a']
 const line=Array(257).fill(0)
 for(let layer=0;layer<5;layer++){
   const j=seed*.73+layer*3.11
   c.fillStyle=colors[layer];c.beginPath();c.moveTo(0,h)
   for(let i=0;i<=256;i++){
      const m=noise(i*.014,j)*.146+noise(i*.063,j-.36)*.061+noise(i*.179,j+.21)*.027
      const mid=1-Math.abs((i-128)/133)
      const k=.315+.145*layer+mid*.204
      line[i]=(k+m+r()*.013)*h
      c.lineTo(i*2,line[i])
   }
   c.lineTo(512,h);c.closePath();c.fill()
   if(layer<2){
     c.fillStyle='rgba(255,224,183,.62)'
     for(let x=1;x<252;x+=2){
       if(line[x]>h*.464||line[x+2]<line[x])continue
       c.beginPath();c.moveTo(x*2,line[x]);c.lineTo(x*2+5,line[x+2]);c.lineTo(x*2+r()*8,line[x]+h*r()*.109);c.fill()
     }
   }else{
     for(let i=0;i<112;i++){
       const x=Math.floor(r()*256),tx=x*2,ty=line[x],l=h*(.018+r()*(pine?.075:.033))*(layer-1)
       c.beginPath();c.moveTo(tx-l*.133,ty+5);c.lineTo(tx,ty-l);c.lineTo(tx+l*.154,ty+5);c.fill()
     }
   }
   if(layer===3){
     c.fillStyle=dusk?'#f1b566':'#bfd1c0'
     c.beginPath();c.moveTo(257,h*.822);c.lineTo(134,h);c.lineTo(338,h);c.lineTo(285,h*.823);c.fill()
     c.fillStyle=colors[3]
     for(let i=0;i<43;i++)c.fillRect(169+r()*157,h*(.83+r()*.17),3+r()*36,r()*3)
   }
 }
 c.restore()
}
function survey(c,r){
 c.strokeStyle='#ad8358';c.lineWidth=.55
 for(let i=0;i<16;i++){
   c.beginPath();c.moveTo(24+i*31,84);c.lineTo(24+i*31,280);c.stroke()
   c.beginPath();c.moveTo(24,84+i*13);c.lineTo(488,84+i*13);c.stroke()
 }
 c.strokeStyle='#805c33';c.lineWidth=1.4
 for(let i=0;i<138;i++){
   const x=34+420*r(),y=r()*(i%2?63:26)+(i%2?96:241)
   c.beginPath();c.moveTo(x,y+6);c.lineTo(x+8,y-3-r()*7);c.lineTo(x+15,y+6);c.stroke()
 }
 c.strokeStyle='#577988';c.lineWidth=8
 c.beginPath();c.moveTo(24,152);c.bezierCurveTo(223,283,236,85,488,216);c.stroke()
 c.strokeStyle='#7e4226';c.lineWidth=3;c.setLineDash([4,3])
 c.beginPath();c.moveTo(24,253);c.lineTo(85,224);c.lineTo(239,228);c.lineTo(446,146);c.lineTo(484,148);c.stroke();c.setLineDash([])
 for(const [i,x,y] of [['WILLOW',102,207],['COPPER BEND',229,213],['PINE',435,134]]){
   c.fillStyle='#754429';c.beginPath();c.arc(x,y+10,6,0,TAU);c.fill()
   c.fillStyle='#322a20';c.font='bold 15px Georgia,serif';c.fillText(i,x,y)
 }
}
function broadside(c,id,r,seed){
 const dark=id==='depot',ink=dark?'#f0cca0':'#462d21'
 const accent=dark?'#e1ad63':'#803224'
 c.fillStyle=dark?'#273835':'#e9cf97';c.fillRect(0,0,512,320)
 c.strokeStyle=ink
 for(let d of [10,16]){c.lineWidth=d===10?3:1;c.strokeRect(d,d,512-d*2,320-d*2)}
 c.textAlign='center'
 const label=(str,size,y,x=256,col=ink)=>{c.fillStyle=col;c.font='bold '+size+'px Georgia,serif';c.fillText(str,x,y,460)}
 const title={depot:'PACIFIC    EXPRESS',post:'U. S.   MAIL',office:'COPPER   COUNTY',doctor:'PRAIRIE   HERBS',store:'COPPER  BEND  COFFEE',print:'THE   GAZETTE',saddles:'SADDLES   &   TACK'}[id]
 label(title,41,61,256,accent)
 c.fillRect(26,71,460,3)
 if(id==='depot'){
   label('D A I L Y    •    C O P P E R    B E N D',17,102)
   for(const [i,txt] of ['PINE  RIDGE','WILLOW  RANCH','SILVER  MILL','WEST   MAIL'].entries()){
     const y=147+i*41
     label(txt,22,y,180);label(['7.20  AM','10.40  AM','2.10  PM','5.25  PM'][i],23,y,398)
     c.fillRect(34,y+10,444,1)
   }
 }else if(id==='doctor'){
   for(let i=0;i<5;i++){
     const x=79+88*i
     c.strokeStyle='#68613b';c.lineWidth=4
     c.beginPath();c.moveTo(x,269);c.quadraticCurveTo(x-17,224,x,156);c.stroke()
     for(let j=0;j<7;j++){
       const side=j%2?1:-1
       c.fillStyle=j%2?'#70763d':'#9d914d';c.beginPath();c.ellipse(x-4+side*12,235-j*11,8,20,side*.941,0,TAU);c.fill()
     }
     for(let j=0;j<8;j++){
       const t=TAU*j/8
       c.fillStyle=['#ba6948','#f2e1a2','#bc7833'][i%3];c.beginPath();c.ellipse(x+17*Math.cos(t),130+17*Math.sin(t),15,9,t,0,TAU);c.fill()
     }
     c.fillStyle=ink;c.beginPath();c.arc(x,130,11,0,TAU);c.fill();label(String(i+1),17,288,x)
   }
 }else if(id==='office')survey(c,r)
 else{
   c.save();c.beginPath();c.rect(26,82,460,166);c.clip();panorama(c,r,seed,82,166);c.restore()
   label(({post:'DAILY  STAGE   •   WESTBOUND',print:'THE   NEW   LINE   OPENS',store:'FRESH    ROAST    •    25¢',saddles:'HAND   SEWN   •   REPAIRS'})[id],25,287)
 }
}
export function print(room,id,seed,x,y,z,w,h){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320
 const c=canvas.getContext('2d'),r=rng(3381+seed)
 if(id==='art')panorama(c,r,seed)
 else broadside(c,id,r,seed)
 c.globalAlpha=.133
 for(let j=0;j<6173;j++){
   c.fillStyle=j%2?'#f3d9ae':'#503421'
   c.fillRect(r()*512,r()*320,1+r()*4,.7+r()*1.5)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const surface=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x575045})
 const painting=new T.Mesh(new T.PlaneGeometry(w*.886,h*.857),surface)
 painting.position.set(x,y,z+.052);painting.name='Print / '+id
 room.add(painting)
}
