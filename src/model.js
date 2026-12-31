export const KEY='io.github.oizus0.fundir/backup';
export function collect(selected,all,vector=false){
 const ids=new Set(selected);let change=true;while(change){change=false;for(const i of all)if(i.attachedTo&&ids.has(i.attachedTo)&&!ids.has(i.id)){ids.add(i.id);change=true;}}
 const items=all.filter(i=>ids.has(i.id));
 if(selected.some(id=>!items.some(i=>i.id===id)))throw Error('A seleção mudou. Selecione os objetos novamente.');
 if(items.length<2)throw Error('Selecione pelo menos dois objetos.');
 if(items.some(i=>i.attachedTo&&!ids.has(i.attachedTo)))throw Error('Selecione também o objeto ao qual esse anexo está preso.');
 if(items.some(i=>i.metadata?.[KEY]))throw Error('Desfaça a fusão anterior antes de fundir novamente.');
 if(new Set(items.map(i=>i.layer)).size>1)throw Error('Selecione objetos de uma mesma camada. Isso evita alterar a sobreposição com outras peças.');
 if(new Set(items.map(i=>i.visible)).size>1)throw Error('Não misture objetos visíveis e ocultos na mesma fusão.');
 // An unselected item between selected z-indices cannot retain its stacking relationship.
 const low=Math.min(...items.map(i=>i.zIndex)),high=Math.max(...items.map(i=>i.zIndex));
 if(!vector&&all.some(i=>!ids.has(i.id)&&i.layer===items[0].layer&&i.zIndex>low&&i.zIndex<high))throw Error('Há peças não selecionadas entre estas peças na ordem de sobreposição. Inclua-as ou ajuste a ordem primeiro.');
 return structuredClone(items.sort((a,b)=>a.zIndex-b.zIndex));
}
export function unchanged(before,after){const map=new Map(after.map(i=>[i.id,i]));return before.every(i=>JSON.stringify(i)===JSON.stringify(map.get(i.id)));}
export function dimensions(bounds,max){const pad=8,w=bounds.width+pad*2,h=bounds.height+pad*2;if(!Number.isFinite(w*h)||w<=0||h<=0)throw Error('Dimensões inválidas.');const scale=Math.min(2,max/w,max/h);return {x:bounds.min.x-pad,y:bounds.min.y-pad,width:Math.ceil(w*scale),height:Math.ceil(h*scale),scale};}
function comparable(item){const value=structuredClone(item);delete value.lastModified;delete value.lastModifiedUserId;return JSON.stringify(value);}
export function missingOriginals(record,all){const existing=new Map(all.map(i=>[i.id,i]));for(const item of record.items)if(existing.has(item.id)&&comparable(existing.get(item.id))!==comparable(item))throw Error('Um identificador original já está em uso. Nada foi sobrescrito.');return record.items.filter(i=>!existing.has(i.id));}
