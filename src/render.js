import {dimensions} from './model.js';
function path(item){const p=new Path2D(),s=item;
 if(s.type==='SHAPE'){const w=s.width,h=s.height;if(s.shapeType==='RECTANGLE')p.rect(0,0,w,h);else if(s.shapeType==='CIRCLE')p.ellipse(0,0,Math.abs(w)/2,Math.abs(h)/2,0,0,Math.PI*2);else if(s.shapeType==='TRIANGLE'){p.moveTo(0,0);p.lineTo(-h/2,h);p.lineTo(h/2,h);p.closePath();}else if(s.shapeType==='HEXAGON'){const r=Math.max(w,h)/2;for(let n=0;n<6;n++){const a=n*Math.PI/3;p[n?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));}p.closePath();}else throw Error('Forma não suportada.');}
 else if(s.type==='LINE'){p.moveTo(s.startPosition.x,s.startPosition.y);p.lineTo(s.endPosition.x,s.endPosition.y);}
 else if(s.type==='CURVE'){
  const pts=s.points,n=pts.length;if(!n)return p;p.moveTo(pts[0].x,pts[0].y);
  const t=s.style.tension||0,closed=s.style.closed;
  const controls=pts.map((b,i)=>{const a=pts[(i+n-1)%n],c=pts[(i+1)%n],d1=Math.hypot(b.x-a.x,b.y-a.y),d2=Math.hypot(c.x-b.x,c.y-b.y),sum=d1+d2||1;return [b.x-t*d1/sum*(c.x-a.x),b.y-t*d1/sum*(c.y-a.y),b.x+t*d2/sum*(c.x-a.x),b.y+t*d2/sum*(c.y-a.y)];});
  for(let i=1;i<n+(closed?1:0);i++){const j=i%n,v=pts[j],a=controls[(i-1)%n],b=controls[j];if(!t||n<3)p.lineTo(v.x,v.y);else if(!closed&&i===1)p.quadraticCurveTo(b[0],b[1],v.x,v.y);else if(!closed&&i===n-1)p.quadraticCurveTo(a[2],a[3],v.x,v.y);else p.bezierCurveTo(a[2],a[3],b[0],b[1],v.x,v.y);}if(closed)p.closePath();
 }
 else if(s.type==='PATH'){
  let x=0,y=0,start=[0,0];for(const [cmd,...a] of s.commands){
   if(cmd===0){p.moveTo(...a);[x,y]=a;start=a;}
   else if(cmd===1){p.lineTo(...a);[x,y]=a;}
   else if(cmd===2){p.quadraticCurveTo(...a);[x,y]=a.slice(-2);}
   else if(cmd===4){p.bezierCurveTo(...a);[x,y]=a.slice(-2);}
   else if(cmd===5){p.closePath();[x,y]=start;}
   else if(cmd===3){const [cx,cy,ex,ey,w]=a;if(w<=0)throw Error('Peso de curva inválido.');const length=Math.hypot(cx-x,cy-y)+Math.hypot(ex-cx,ey-cy),steps=Math.min(8192,Math.max(32,Math.ceil(length*Math.max(Math.abs(s.scale.x),Math.abs(s.scale.y))/2)));for(let k=1;k<=steps;k++){const t=k/steps,u=1-t,d=u*u+2*w*t*u+t*t;p.lineTo((u*u*x+2*w*t*u*cx+t*t*ex)/d,(u*u*y+2*w*t*u*cy+t*t*ey)/d);}[x,y]=[ex,ey];}
   else throw Error('Comando de desenho desconhecido.');
  }
 }
 else throw Error('Tipo não suportado: '+s.type);return p;
}
function bitmap(url){return new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin='anonymous';const t=setTimeout(()=>reject(Error('A imagem demorou a carregar.')),20000);img.onload=()=>{clearTimeout(t);resolve(img);};img.onerror=()=>{clearTimeout(t);reject(Error('Não foi possível acessar uma imagem. Confira o endereço e a permissão da hospedagem.'));};img.src=url;});}
export async function raster(items,bounds,dpi,max){
 const size=dimensions(bounds,max),canvas=document.createElement('canvas');canvas.width=size.width;canvas.height=size.height;const c=canvas.getContext('2d');
 c.scale(size.scale,size.scale);c.translate(-size.x,-size.y);
 for(const item of items){
  if(item.text?.plainText||item.text?.type==='RICH')throw Error('Texto incorporado ainda não pode ser fundido fielmente. Separe esse item da seleção.');
  c.save();c.translate(item.position.x,item.position.y);c.rotate(item.rotation*Math.PI/180);c.scale(item.scale.x,item.scale.y);
  if(item.type==='IMAGE'){
   if(!['image/png','image/jpeg','image/webp'].includes(item.image.mime))throw Error('Use apenas imagens estáticas PNG, JPEG ou WebP.');
   const image=await bitmap(item.image.url),ratio=dpi/item.grid.dpi;c.drawImage(image,-item.grid.offset.x*ratio,-item.grid.offset.y*ratio,item.image.width*ratio,item.image.height*ratio);
  }else{
   const p=path(item),style=item.style;c.lineWidth=style.strokeWidth;c.setLineDash(style.strokeDash||[]);c.lineCap='round';c.lineJoin='round';
   if(style.fillOpacity){c.globalAlpha=style.fillOpacity;c.fillStyle=style.fillColor;c.fill(p,item.fillRule==='evenodd'?'evenodd':'nonzero');}
   if(style.strokeOpacity&&style.strokeWidth){c.globalAlpha=style.strokeOpacity;c.strokeStyle=style.strokeColor;c.stroke(p);}
  }c.restore();
 }
 const blob=await new Promise((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(Error('Falha ao gerar PNG.')),'image/png');}catch{reject(Error('A hospedagem bloqueou a composição da imagem (CORS). Nenhum original foi removido.'));}});
 return {blob,...size};
}
