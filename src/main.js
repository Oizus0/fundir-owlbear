import OBR,{buildPath,buildImage,buildImageUpload} from '@owlbear-rodeo/sdk';
import {KEY,collect,difference,unchanged,missingOriginals} from './model.js';
import {plan,linked} from './layers.js';
import {drawing} from './vector.js';
import {raster} from './render.js';
import {save,load,records} from './storage.js';
const SCENE='io.github.oizus0.fundir/scene';let busy=false,bus;
const background=new URLSearchParams(location.search).has('background');
const $=id=>document.getElementById(id),say=s=>{$('status').textContent=s;bus?.postMessage({status:s});};
$('resolution').value=localStorage.getItem('fundir/resolution')||'4096';
$('resolution').onchange=()=>localStorage.setItem('fundir/resolution',$('resolution').value);
async function sceneKey(){if(!await OBR.scene.isReady())throw Error('Abra uma cena.');const m=await OBR.scene.getMetadata();if(m[SCENE])return m[SCENE];const id=crypto.randomUUID();await OBR.scene.setMetadata({[SCENE]:id});return id;}
async function checkScene(id){if(!await OBR.scene.isReady()||(await OBR.scene.getMetadata())[SCENE]!==id)throw Error('A cena mudou. Volte à cena original para continuar.');}
async function run(fn){if(busy)return;await navigator.locks.request('fundir/'+OBR.room.id,{ifAvailable:true},async lock=>{if(!lock){say('Uma operação já está em andamento.');return;}busy=true;$('merge').disabled=$('undo').disabled=true;try{if(await OBR.player.getRole()!=='GM')throw Error('Apenas o GM pode fundir ou restaurar.');await fn();}catch(e){console.error(e);say(e.message);void OBR.notification.show(e.message,'ERROR');}finally{busy=false;const gm=await OBR.player.getRole()==='GM';$('merge').disabled=$('undo').disabled=!gm;}});}
async function restore(record){
 await checkScene(record.scene);let all=await OBR.scene.items.getItems();
 const generated=new Set(record.generated||[record.mergedId]);
 const present=all.filter(i=>generated.has(i.id));
 if(present.some(i=>i.metadata?.[KEY]!==record.id)||all.some(i=>generated.has(i.attachedTo)&&!generated.has(i.id)))throw Error('Há vínculos novos ou conflitantes. Confira os anexos antes de desfazer.');
 const missing=missingOriginals(record,all);
 if(record.items.some(i=>i.attachedTo&&!record.items.some(j=>j.id===i.attachedTo)&&!all.some(j=>j.id===i.attachedTo)))throw Error('Um objeto pai não está mais nesta cena.');
 if(missing.length)await OBR.scene.items.addItems(structuredClone(missing));
 await checkScene(record.scene);all=await OBR.scene.items.getItems();
 if(record.items.some(i=>!all.some(j=>j.id===i.id)))throw Error('A restauração ficou incompleta. O backup foi mantido; tente recuperar novamente.');
 if(present.length)await OBR.scene.items.deleteItems(present.map(i=>i.id));
 await save({...record,status:'restored'});await OBR.player.select(record.items.map(i=>i.id));say('Fusão desfeita. Objetos, identificadores, metadados e anexos restaurados na posição original.');
}
async function readSelection(selection,scene){
 const shared=OBR.scene.items;
 let all=await shared.getItems();
 let index=new Set(all.map(i=>i.id));
 if(selection.every(id=>index.has(id)))return all;
 await new Promise(resolve=>setTimeout(resolve,180));
 await checkScene(scene);
 all=await shared.getItems();
 index=new Set(all.map(i=>i.id));
 const missing=selection.filter(id=>!index.has(id));
 if(!missing.length)return all;
 // Never build a composite from a partial scene if shared reads disagree.
 const direct=await shared.getItems(missing);
 if(direct.length){
  await checkScene(scene);
  all=await shared.getItems();
  index=new Set(all.map(i=>i.id));
  if(selection.every(id=>index.has(id)))return all;
  throw Error('A leitura por ID e a lista da cena divergem. Nenhum original foi removido. Reabra a cena e tente novamente.');
 }
 const local=await OBR.scene.local.getItems(missing);
 await checkScene(scene);
 const kept=selection.filter(id=>index.has(id));
 const counts=missing.length+' de '+selection.length+' ficaram de fora ('+local.length+' locais, '+(missing.length-local.length)+' não encontrados).';
 if(kept.length<2)throw Error(counts+' Selecione pelo menos dois itens compartilhados.');
 await OBR.player.select(kept,true);
 const message=counts+' Nada foi fundido. Clique em Fundir novamente para usar os '+kept.length+' selecionados.';
 say(message);
 await OBR.notification.show(message,'INFO');
 return null;
}
async function merge(ids){
 const selection=[...new Set(ids||await OBR.player.getSelection()||[])];
 const scene=await sceneKey();
 const all=await readSelection(selection,scene);
 if(!all)return;
 const {items,groups,skipped}=plan(selection,all,await OBR.scene.local.getItems());
 const active=items.map(i=>i.id);
 const note=skipped?' Itens preservados fora da fusão: '+skipped+'.':'';
 if(groups.length>1||items.every(drawing)){
  const id=crypto.randomUUID(),outputs=linked(groups,all,id,buildPath);
  const generated=outputs.map(o=>o.id),record={version:1,id,scene,createdAt:Date.now(),items,status:'inserting',mergedId:generated[0],generated};
  await checkScene(scene);
  const current=await OBR.scene.items.getItems();
  const change=difference(items,current);
  if(change)throw Error(change+' Nenhum desenho foi removido.');
  if(plan(active,current,await OBR.scene.local.getItems()).items.length!==items.length)throw Error('Os anexos mudaram. Nenhum desenho foi removido.');
  await save(record);await checkScene(scene);
  await OBR.scene.items.addItems(outputs);
  await checkScene(scene);
  const after=await OBR.scene.items.getItems(),index=new Map(after.map(i=>[i.id,i]));
  const changed=difference(items,after);
  if(generated.some(k=>index.get(k)?.metadata?.[KEY]!==id)||changed||plan(active,after,await OBR.scene.local.getItems()).items.length!==items.length)throw Error((changed||'Não foi possível confirmar a fusão e seus anexos.')+' Use Recuperar operação interrompida.');
  record.status='removing';await save(record);
  await checkScene(scene);
  try{await OBR.scene.items.deleteItems(items.map(i=>i.id));}catch{throw Error('Use Recuperar operação interrompida para restaurar os desenhos.');}
  record.status='merged';await save(record);
  await OBR.player.select(generated,true);
  const message=items.length+(items.every(drawing)?' desenhos':' itens')+' → '+outputs.length+(outputs.length===1?' desenho composto.':' partes vinculadas.')+note;say(message);void OBR.notification.show(message,'INFO');return;
 }
 collect(active,all);
 say(`Compondo ${items.length} objetos…`);
 const dpi=await OBR.scene.grid.getDpi(),bounds=await OBR.scene.items.getItemBounds(items.map(i=>i.id));
 const result=await raster(items,bounds,dpi,Number(localStorage.getItem('fundir/resolution')||4096));
 const id=crypto.randomUUID(),name='Fundir '+id.slice(0,8);
 // Durable backup must be committed before any original can be removed.
 const record={version:1,id,scene,createdAt:Date.now(),items,status:'prepared',mergedId:crypto.randomUUID()};await save(record);
 say('Escolha uma pasta para salvar a imagem. Depois, selecione a imagem “'+name+'” na biblioteca.');
 await OBR.assets.uploadImages([buildImageUpload(new File([result.blob],name+'.png',{type:'image/png'})).name(name).build()],'PROP');
 const choices=await OBR.assets.downloadImages(false,name,'PROP');
 if(choices.length!==1||choices[0].name.replace(/\.png$/i,'')!==name){say('Fusão cancelada. Os originais continuam intactos.');return;}
 await checkScene(scene);const fresh=await OBR.scene.items.getItems();if(!unchanged(items,fresh)||plan(active,fresh,await OBR.scene.local.getItems()).items.length!==items.length)throw Error('Um original mudou enquanto a imagem era salva. Nada foi removido; tente fundir novamente.');
 const chosen=choices[0];
 const fused=buildImage(chosen.image,{dpi,offset:{x:0,y:0}}).id(record.mergedId).name('Fusão · '+items.length+' objetos').position({x:result.x,y:result.y}).scale({x:result.width/result.scale/chosen.image.width,y:result.height/result.scale/chosen.image.height}).layer(items[0].layer).zIndex(Math.max(...items.map(i=>i.zIndex))).visible(items[0].visible).locked(items.every(i=>i.locked)).metadata({[KEY]:id}).build();
 fused.disableAutoZIndex=true;record.fused=fused;record.status='inserting';await save(record);
 await OBR.scene.items.addItems([fused]);await checkScene(scene);
 const inserted=await OBR.scene.items.getItems();if(!inserted.some(i=>i.id===fused.id)||!unchanged(items,inserted)||plan(active,inserted,await OBR.scene.local.getItems()).items.length!==items.length){
   await OBR.scene.items.deleteItems([fused.id]);throw Error('A cena mudou durante a fusão. Os originais foram mantidos.');
 }
 record.status='removing';await save(record);
 try{await OBR.scene.items.deleteItems(items.map(i=>i.id));await checkScene(scene);const remaining=await OBR.scene.items.getItems();if(items.some(i=>remaining.some(j=>j.id===i.id)))throw Error('Remoção incompleta.');}
 catch(e){say('A operação foi interrompida. Use Recuperar operação interrompida nesta cena. O backup está salvo.');throw Error('Fusão interrompida: '+e.message+' Use o botão de recuperação.');}
 record.status='merged';await save(record);await OBR.player.select([fused.id]);say(`${items.length} objetos fundidos. Selecione a imagem e clique em Desfazer fusão para restaurá-los. Exporte o backup para guardá-lo fora deste navegador.`+note);
}
async function undo(ids){const selection=ids||await OBR.player.getSelection()||[];const selected=await OBR.scene.items.getItems(selection);const merged=selected.filter(i=>i.metadata?.[KEY]);if(!merged.length||new Set(merged.map(i=>i.metadata[KEY])).size!==1)throw Error('Selecione uma fusão.');const record=await load(merged[0].metadata[KEY]);if(!record)throw Error('Este navegador não tem os originais. Importe o backup exportado pelo GM que fez a fusão.');if(merged.some(i=>!(record.generated||[record.mergedId]).includes(i.id)))throw Error('Selecione a fusão original, não uma cópia.');await restore(record);}
$('merge').onclick=()=>run(()=>merge());$('undo').onclick=()=>run(()=>undo());
$('recover').onclick=()=>run(async()=>{const scene=await sceneKey();const pending=(await records()).filter(r=>r.scene===scene&&['inserting','removing'].includes(r.status)).sort((a,b)=>b.createdAt-a.createdAt);if(!pending.length)throw Error('Não há operação interrompida nesta cena.');await restore(pending[0]);});
$('export').onclick=async()=>{try{const blob=new Blob([JSON.stringify({fundir:1,records:await records()})],{type:'application/json'}),a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='fundir-backups.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}catch(e){say(e.message);}};
$('import').onclick=()=>$('file').click();$('file').onchange=()=>run(async()=>{const file=$('file').files[0];if(!file)return;if(file.size>100*1024*1024)throw Error('Backup maior que 100 MB.');const data=JSON.parse(await file.text());if(data.fundir!==1||!Array.isArray(data.records))throw Error('Backup inválido.');for(const r of data.records){if(r.version!==1||typeof r.id!=='string'||typeof r.scene!=='string'||!Array.isArray(r.items)||r.items.some(i=>typeof i.id!=='string'||!i.position||!i.metadata))throw Error('Registro inválido.');}for(const r of data.records)if(!await load(r.id))await save(r);say('Backups importados. Selecione a imagem fundida para desfazer.');});
if(OBR.isAvailable)OBR.onReady(async()=>{
 bus=new BroadcastChannel('fundir/status/'+OBR.room.id+'/'+OBR.player.id);bus.onmessage=e=>{if(e.data.status)$('status').textContent=e.data.status;};
 const gm=await OBR.player.getRole()==='GM';$('merge').disabled=$('undo').disabled=!gm;say(gm?'Selecione os objetos no tabuleiro.':'Somente o GM pode fundir objetos.');
 if(!background)return;
 const icon=new URL('../icon.svg',import.meta.url).href;
 await OBR.contextMenu.create({id:'io.github.oizus0.fundir/merge',icons:[{icon,label:'Fundir',filter:{min:2,roles:['GM']}}],onClick:c=>run(()=>merge(c.items.map(i=>i.id)))});
 await OBR.contextMenu.create({id:'io.github.oizus0.fundir/undo',icons:[{icon,label:'Desfazer fusão',filter:{min:1,roles:['GM'],every:[{key:['metadata',KEY],operator:'!=',value:undefined}]}}],onClick:c=>run(()=>undo(c.items.map(i=>i.id)))});
});
