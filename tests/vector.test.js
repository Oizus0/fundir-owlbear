import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../src/vector.js';
const builder=()=>({position(){return this},style(s){this.paint=s;return this},fillRule(){return this},commands(v){this.data=v;return this},build(){return {type:'PATH',commands:this.data,style:this.paint}}});
const make=(n,opacity=1)=>({id:String(n),layer:'DRAWING',type:'PATH',commands:[[0,0,0],[1,30,30]],position:{x:n,y:0},scale:{x:1,y:1},rotation:0,style:{strokeWidth:4,strokeColor:'#000',strokeOpacity:opacity,fillOpacity:0},zIndex:n});
test('Mil contornos opacos iguais preservam os mil traçados',()=>{
 const items=Array.from({length:1000},(_,n)=>make(n));
 const result=compose(items,items,'backup',builder);
 assert.equal(result.length,1);assert.equal(result[0].commands.length,2000);assert.equal(result[0].style.strokeWidth,4);
});
test('Sobreposição translúcida e desenho intercalado mantêm partes separadas',()=>{
 for(const opacity of [.5,1]){
 const items=[make(1,opacity),make(3,opacity)];
 const parts=compose(items,opacity===1?[...items,make(2)]:items,'backup',builder);
 assert.equal(parts.length,2);assert.equal(parts[1].attachedTo,parts[0].id);
 }
});
