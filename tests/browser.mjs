import {createServer} from 'vite';import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {resolve} from 'node:path';
const server=await createServer({configFile:false,root:process.cwd(),resolve:{alias:{'@owlbear-rodeo/sdk':resolve('tests/mock-sdk.js')}},server:{host:'127.0.0.1',port:5196}});await server.listen();
const browser=await chromium.launch({channel:'msedge',headless:true});
const base={type:'SHAPE',shapeType:'RECTANGLE',width:90,height:90,position:{x:0,y:0},rotation:0,scale:{x:1,y:1},visible:true,locked:true,layer:'DRAWING',style:{fillColor:'#ff0000',fillOpacity:.5,strokeWidth:0,strokeOpacity:0},metadata:{'life/value':{hp:8},'initiative/value':12},lastModified:'original'};
try{
 const page=await browser.newPage({viewport:{width:420,height:760}});const originals=[{...base,id:'a',zIndex:1},{...base,id:'b',zIndex:2,position:{x:100,y:0},style:{...base.style,fillColor:'#0000ff'}}];
 await page.addInitScript(items=>window.initialItems=items,originals);await page.goto('http://127.0.0.1:5196/?background=1');
 await page.waitForFunction(()=>window.menus.length===2);
 await page.evaluate(()=>{window.items[1].style.fillColor='#ff0000';for(const i of window.items)Object.assign(i.style,{strokeWidth:6,strokeColor:'#162536',strokeOpacity:.8,strokeDash:[8,4]});window.items[1].rotation=90;window.items[1].position.x=220;});
 await page.locator('#merge').click();await page.waitForFunction(()=>window.items.length===1);
 const path=await page.evaluate(()=>window.items[0]);assert.equal(path.type,'PATH');assert.equal(path.commands.filter(c=>c[0]===0).length,2);assert.deepEqual(path.commands[6],[1,220,90]);assert.equal(path.style.fillOpacity,.5);assert.equal(path.style.strokeWidth,6);assert.equal(path.style.strokeOpacity,.8);assert.deepEqual(path.style.strokeDash,[8,4]);assert.equal(path.style.strokeColor,'#162536');
 await page.locator('#undo').click();await page.waitForFunction(()=>window.items.length===2);
 await page.evaluate(arr=>{window.items=arr;window.items[1].position.x=30;},originals);
 await page.locator('#merge').click();await page.waitForFunction(()=>window.items.some(i=>i.attachedTo));
 assert.equal(await page.evaluate(()=>window.upload===undefined&&window.items[1].attachedTo===window.items[0].id),true);
 await page.locator('#undo').click();await page.waitForFunction(()=>window.items[0].id==='a');
 await page.evaluate(arr=>{window.items=arr;const c=document.createElement('canvas');c.width=c.height=90;const ctx=c.getContext('2d');ctx.fillStyle='rgba(255,0,0,.5)';ctx.fillRect(0,0,90,90);Object.assign(window.items[0],{type:'IMAGE',image:{url:c.toDataURL(),width:90,height:90,mime:'image/png'},grid:{dpi:150,offset:{x:0,y:0}}});},originals);
 originals[0]=await page.evaluate(()=>window.items[0]);
 await page.locator('#merge').click();await page.waitForFunction(()=>window.items.length===1);
 assert.equal(await page.evaluate(()=>window.items[0].type),'IMAGE');
 const pixels=await page.evaluate(async()=>{const bmp=await createImageBitmap(window.upload.file),c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);return [Array.from(ctx.getImageData(30,30,1,1).data),Array.from(ctx.getImageData(1,1,1,1).data)];});assert.ok(pixels[0][0]>240&&pixels[0][3]>120&&pixels[0][3]<135);assert.equal(pixels[1][3],0);
 await page.locator('#undo').click();await page.waitForFunction(()=>window.items.length===2);assert.deepEqual(await page.evaluate(()=>window.items),originals);
 await page.evaluate(()=>window.cancel=true);await page.locator('#merge').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('cancelada'));assert.deepEqual(await page.evaluate(()=>window.items),originals);
 await page.evaluate(()=>{window.cancel=false;window.failDelete=true;});await page.locator('#merge').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Fusão interrompida'));
 await page.locator('summary').click();await page.locator('#recover').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Fusão desfeita'));assert.deepEqual(await page.evaluate(()=>window.items),originals);
 await page.screenshot({path:'test-results/painel.png',fullPage:true});console.log('PASS: contorno, rotação, vínculos, fusão PNG, alfa, metadados, IDs, desfazer, cancelamento e recuperação após falha.');
}finally{await browser.close();await server.close();}
