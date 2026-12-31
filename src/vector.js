import {KEY} from './model.js';
const types=['LINE','SHAPE','CURVE','PATH'];
export const drawing=i=>types.includes(i.type);
function geometry(i){
 const w=i.width,h=i.height;
 if(i.type==='PATH')return i.commands;
 if(i.type==='LINE')return [[0,i.startPosition.x,i.startPosition.y],[1,i.endPosition.x,i.endPosition.y]];
 if(i.type==='CURVE'){
  if(i.style.tension&&i.points.length>2)return null;
  return [...i.points.map(({x,y},n)=>[n?1:0,x,y]),...(i.style.closed?[[5]]:[])];
 }
 if(i.shapeType==='RECTANGLE')return [[0,0,0],[1,w,0],[1,w,h],[1,0,h],[5]];
 if(i.shapeType==='CIRCLE'){
  const a=w/2,b=h/2,k=Math.SQRT1_2;
  return [[0,a,0],[3,a,b,0,b,k],[3,-a,b,-a,0,k],[3,-a,-b,0,-b,k],[3,a,-b,a,0,k],[5]];
 }
 if(i.shapeType==='TRIANGLE')return [[0,0,0],[1,-h/2,h],[1,h/2,h],[5]];
 if(i.shapeType==='HEXAGON'){
  const r=Math.max(w,h)/2;
  return [...Array.from({length:6},(_,n)=>[n?1:0,r*Math.cos(n*Math.PI/3),r*Math.sin(n*Math.PI/3)]),[5]];
 }
 return null;
}
function part(i){
 const {x,y}=i.scale,s=Math.abs(x),style=i.style;
 const cmds=geometry(i);
 if(!cmds?.length||cmds[0][0]!==0||!s||Math.abs(y)!==s||cmds.some(c=>c.length!==[3,3,5,6,7,1][c[0]]||!c.every(Number.isFinite)||c[0]===3&&c[5]<=0))return null;
 const a=i.rotation*Math.PI/180,c=Math.cos(a),b=Math.sin(a);
 let l=Infinity,t=Infinity,r=-Infinity,d=-Infinity;
 const commands=cmds.map(command=>{
  const v=command.slice();
  for(let n=1;n+1<v.length;n+=2){
   const u=x*v[n],w=y*v[n+1];
   const X=i.position.x+c*u-b*w,Y=i.position.y+b*u+c*w;
   v[n]=X;v[n+1]=Y;l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);d=Math.max(d,Y);
  }return v;
 });
 const paint={fillColor:style.fillColor||'black',fillOpacity:style.fillOpacity??0,strokeColor:style.strokeColor,strokeOpacity:style.strokeOpacity,strokeWidth:style.strokeWidth*s,strokeDash:(style.strokeDash||[]).map(v=>v*s)};
 const pad=paint.strokeWidth+1,rule=i.fillRule||'nonzero';
 return {commands,paint,rule,key:JSON.stringify([paint,rule]),box:[l-pad,t-pad,r+pad,d+pad]};
}
const touches=([l,t,r,b],[x,y,X,Y])=>l<=X&&r>=x&&t<=Y&&b>=y;
export function compose(items,all,id,buildPath){
 const ids=new Set(items.map(i=>i.id)),groups=[];
 let start=0;
 for(const i of all.filter(i=>i.layer===items[0].layer).sort((a,b)=>a.zIndex-b.zIndex)){
  if(!ids.has(i.id)){start=groups.length;continue;}
  const p=part(i);
  let group;
  if(p)for(let k=groups.length-1;k>=start;k--){
   const g=groups[k];
   const outline=g.p?.key===p.key&&p.paint.fillOpacity===0&&p.paint.strokeOpacity===1&&/^#([a-f0-9]{3}|[a-f0-9]{6})$/i.test(p.paint.strokeColor);
   if(!g.p||(!outline&&g.boxes.some(box=>touches(p.box,box))))break;
   if(g.p.key===p.key&&g.commands.length+p.commands.length<=4000){group=g;break;}
  }
  if(group){group.boxes.push(p.box);group.commands.push(...p.commands);group.count++;}
  else groups.push({i,p,boxes:p?[p.box]:[],commands:p?.commands.slice(),count:1});
 }
 if(!groups.length)throw Error('Seleção vazia.');
 const root=crypto.randomUUID(),locked=items.every(i=>i.locked);
 return groups.map(({i,p,commands,count},n)=>{
  let out;
  if(count===1)out=structuredClone(i);
  else{
   const origin=i.position;
   for(const v of commands)for(let j=1;j+1<v.length;j+=2){v[j]-=origin.x;v[j+1]-=origin.y;}
   out=buildPath().position(origin).style(p.paint).fillRule(p.rule).commands(commands).build();
  }
  delete out.attachedTo;delete out.disableAttachmentBehavior;
  Object.assign(out,{id:n?crypto.randomUUID():root,metadata:{[KEY]:id},locked,visible:i.visible,layer:i.layer,zIndex:i.zIndex,disableAutoZIndex:true,name:'Fundir · '+items.length+' desenhos'});
  if(n)out.attachedTo=root;
  return out;
 });
}
