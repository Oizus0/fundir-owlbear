import {KEY,collect} from './model.js';
import {drawing,compose} from './vector.js';

const special=new Set(['FOG','CONTROL','POINTER','RULER','POST_PROCESS','POPOVER']);
function protectedItem(i){
 return special.has(i.layer)||(!drawing(i)&&i.type!=='IMAGE')||i.metadata?.[KEY]||
  Object.keys(i.metadata||{}).some(k=>k.startsWith('com.battle-system.smoke'));
}

export function plan(selection,all,locals=[]){
 const byId=new Map(all.map(i=>[i.id,i])),children=new Map();
 for(const i of all)if(i.attachedTo){
  if(!children.has(i.attachedTo))children.set(i.attachedTo,[]);
  children.get(i.attachedTo).push(i.id);
 }
 const picked=new Set(selection);
 for(const id of picked){
  if(!byId.has(id))throw Error('Um item selecionado saiu da cena. Tente novamente.');
  for(const child of children.get(id)||[])picked.add(child);
 }
 // Keep the entire attachment chain intact when removing a parent could delete a protected child.
 const keep=new Set(locals.map(i=>i.attachedTo).filter(id=>picked.has(id)));
 for(const id of picked){
  const i=byId.get(id);
  if(protectedItem(i)||(i.attachedTo&&!picked.has(i.attachedTo)))keep.add(id);
 }
 for(const id of keep){
  const parent=byId.get(id)?.attachedTo;
  if(picked.has(parent))keep.add(parent);
  for(const child of children.get(id)||[])keep.add(child);
 }
 const ids=[...picked].filter(id=>!keep.has(id));
 if(ids.length<2)throw Error('Restaram menos de dois desenhos ou imagens disponíveis. Itens técnicos, fusões anteriores e seus vínculos foram preservados.');
 const items=collect(ids,all,true);
 const groups=new Map();
 for(const i of items){
  const key=JSON.stringify([i.layer,i.visible]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(i);
 }
 return {items,groups:[...groups.values()],skipped:keep.size};
}

export function linked(groups,all,id,buildPath){
 const out=[];
 for(const group of groups){
  const paths=group.filter(drawing);
  if(paths.length)out.push(...compose(paths,all,id,buildPath));
  for(const image of group.filter(i=>i.type==='IMAGE')){
   const copy=structuredClone(image);
   delete copy.attachedTo;delete copy.disableAttachmentBehavior;
   out.push({...copy,id:crypto.randomUUID(),metadata:{[KEY]:id},disableAutoZIndex:true});
  }
 }
 const root=out.find(i=>!i.attachedTo&&i.visible&&!i.locked)||out.find(i=>!i.attachedTo&&i.visible)||out[0];
 for(const i of out)if(i!==root){
  i.attachedTo=root.id;
  i.disableAttachmentBehavior=['VISIBLE','LOCKED'];
 }
 return [root,...out.filter(i=>i!==root)];
}
