import {test} from 'node:test';import assert from 'node:assert/strict';
import {collect,missingOriginals,unchanged,dimensions,KEY} from '../src/model.js';
const shape=(id,z)=>({id,type:'SHAPE',position:{x:1,y:2},scale:{x:1,y:1},rotation:30,layer:'DRAWING',visible:true,zIndex:z,metadata:{'extension/hp':{value:35,initiative:8}},lastModified:'old'});
test('coleção inclui anexos e preserva metadados sem alterar originais',()=>{const a=shape('a',1),b={...shape('b',2),attachedTo:'a'};const result=collect(['a'],[a,b]);assert.deepEqual(result,[a,b]);result[0].metadata['extension/hp'].value=0;assert.equal(a.metadata['extension/hp'].value,35);});
test('bloqueia mistura de visibilidade e sobreposição impossível',()=>{const a=shape('a',1),b=shape('b',3);assert.throws(()=>collect(['a','b'],[a,{...b,visible:false}]));assert.throws(()=>collect(['a','b'],[a,shape('c',2),b]));assert.throws(()=>collect(['a','b'],[a,{...b,metadata:{[KEY]:'old'}}]));});
test('detecta alterações concorrentes e conflitos no desfazer',()=>{const a=shape('a',1),b=shape('b',2);assert.equal(unchanged([a],[{...a,rotation:90}]),false);assert.throws(()=>missingOriginals({items:[a]},[{...a,rotation:90}]));assert.deepEqual(missingOriginals({items:[a,b]},[{...a,lastModified:'new'}]),[b]);});
test('resolução é limitada e proporções preservadas',()=>{const b={min:{x:-10,y:8},width:20000,height:5000};const d=dimensions(b,4096);assert.equal(d.width,4096);assert.ok(d.height<1100);assert.equal(d.x,-18);});

test('ignora ordem de chaves e registros de edição, mas protege metadados e traçados',()=>{
 const a={...shape('a',1),commands:[[0,1,2],[1,3,4]]};
 const b={...a,position:{y:2,x:1},lastModified:'new',lastModifiedUserId:'gm'};
 assert.ok(unchanged([a],[b]));
 assert.deepEqual(missingOriginals({items:[a]},[b]),[]);
 assert.ok(!unchanged([a],[{...b,commands:[...b.commands].reverse()}]));
 assert.ok(!unchanged([a],[{...b,metadata:{lastModified:'new'}}]));
 assert.throws(()=>collect(['a','b'],[a]),/1 de 2/);
});
