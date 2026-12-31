const clone=x=>structuredClone(x);const w=window;
w.items=clone(w.initialItems||[]);w.selection=w.items.map(i=>i.id);w.meta={};w.messages=[];w.menus=[];
const builder=initial=>new Proxy({data:initial},{get(o,k){if(k==='build')return ()=>clone(o.data);return value=>{o.data[k]=value;return builder(o.data);};}});
export const buildImage=(image,grid)=>builder({id:crypto.randomUUID(),type:'IMAGE',image,grid,rotation:0,scale:{x:1,y:1},visible:true,locked:false,metadata:{}});
export const buildImageUpload=file=>builder({file});
export default {isAvailable:true,onReady:fn=>fn(),room:{id:'room'},player:{id:'gm',getRole:async()=>w.role||'GM',getSelection:async()=>w.selection,select:async ids=>w.selection=ids},notification:{show:async m=>w.messages.push(m)},contextMenu:{create:async m=>w.menus.push(m)},scene:{local:{getItems:async ids=>clone((w.locals||[]).filter(i=>!ids||ids.includes(i.id)))},isReady:async()=>true,getMetadata:async()=>clone(w.meta),setMetadata:async m=>Object.assign(w.meta,m),grid:{getDpi:async()=>150},items:{getItems:async ids=>{
 const items=clone(ids?w.items.filter(i=>ids.includes(i.id)):w.items);
 if(ids)w.requested=ids;if(!ids&&w.partialReads>0){w.partialReads--;return items.slice(1);} if(w.missingOnce){w.missingOnce=false;return items.slice(1);}
 if(w.shuffle)for(const item of items){item.lastModified=crypto.randomUUID();item.position=Object.fromEntries(Object.entries(item.position).reverse());}
 if(w.rotateAt&&!--w.rotateAt)items[0].rotation+=15;
 return items;
},getItemBounds:async()=>({min:{x:0,y:0},max:{x:200,y:100},width:200,height:100}),addItems:async items=>w.items.push(...clone(items)),deleteItems:async ids=>{if(w.failDelete){w.failDelete=false;throw Error('Falha simulada');}w.items=w.items.filter(i=>!ids.includes(i.id));}}},assets:{uploadImages:async uploads=>{const u=uploads[0];w.upload=u;const bitmap=await createImageBitmap(u.file);w.download={name:u.name,image:{url:URL.createObjectURL(u.file),mime:'image/png',width:bitmap.width,height:bitmap.height}};bitmap.close();},downloadImages:async()=>w.cancel?[]:[w.download]}};

export const buildPath=()=>builder({type:'PATH',rotation:0,scale:{x:1,y:1}});
