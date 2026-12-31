export const KEY='io.github.oizus0.fundir/backup';
export function collect(selected,all,vector=false){
 const ids=new Set(selected);let change=true;while(change){change=false;for(const i of all)if(i.attachedTo&&ids.has(i.attachedTo)&&!ids.has(i.id)){ids.add(i.id);change=true;}}
 const items=all.filter(i=>ids.has(i.id));
 const found=new Set(items.map(i=>i.id));
 const missing=selected.filter(id=>!found.has(id));
 if(missing.length)throw Error('A cena compartilhada não retornou '+missing.length+' de '+selected.length+' itens selecionados. Confira se há itens locais ou já removidos.');
 if(items.length<2)throw Error('Selecione pelo menos dois objetos.');
 if(items.some(i=>i.attachedTo&&!ids.has(i.attachedTo)))throw Error('Selecione também o objeto ao qual esse anexo está preso.');
 if(items.some(i=>i.metadata?.[KEY]))throw Error('Desfaça a fusão anterior antes de fundir novamente.');
 if(!vector&&new Set(items.map(i=>i.layer)).size>1)throw Error('Selecione objetos de uma mesma camada. Isso evita alterar a sobreposição com outras peças.');
 if(!vector&&new Set(items.map(i=>i.visible)).size>1)throw Error('Não misture objetos visíveis e ocultos na mesma fusão.');
 // An unselected item between selected z-indices cannot retain its stacking relationship.
 const low=Math.min(...items.map(i=>i.zIndex)),high=Math.max(...items.map(i=>i.zIndex));
 if(!vector&&all.some(i=>!ids.has(i.id)&&i.layer===items[0].layer&&i.zIndex>low&&i.zIndex<high))throw Error('Há peças não selecionadas entre estas peças na ordem de sobreposição. Inclua-as ou ajuste a ordem primeiro.');
 return structuredClone(items.sort((a,b)=>a.zIndex-b.zIndex));
}
// Item fields have no ordering. Path commands and points do.
function equal(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 if(Array.isArray(a))return a.length===b.length&&a.every((x,i)=>equal(x,b[i]));
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
}
export function difference(before,after){
 const map=new Map(after.map(i=>[i.id,i]));
 for(const item of before){
  const next=map.get(item.id),label=item.name||item.id;
  if(!next)return 'O item “'+label+'” não está mais na cena.';
  for(const key of new Set([...Object.keys(item),...Object.keys(next)])){
   if(key==='lastModified'||key==='lastModifiedUserId')continue;
   if(!equal(item[key],next[key]))return 'O campo “'+key+'” mudou em “'+label+'”.';
  }
 }
 return '';
}
export const unchanged=(before,after)=>!difference(before,after);
export function dimensions(bounds,max){const pad=8,w=bounds.width+pad*2,h=bounds.height+pad*2;if(!Number.isFinite(w*h)||w<=0||h<=0)throw Error('Dimensões inválidas.');const scale=Math.min(2,max/w,max/h);return {x:bounds.min.x-pad,y:bounds.min.y-pad,width:Math.ceil(w*scale),height:Math.ceil(h*scale),scale};}
export function missingOriginals(record,all){const existing=new Map(all.map(i=>[i.id,i]));for(const item of record.items)if(existing.has(item.id)&&!unchanged([item],[existing.get(item.id)]))throw Error('Um identificador original já está em uso. Nada foi sobrescrito.');return record.items.filter(i=>!existing.has(i.id));}
