import {createServer} from 'vite';import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {resolve} from 'node:path';
const server=await createServer({configFile:false,root:process.cwd(),resolve:{alias:{'@owlbear-rodeo/sdk':resolve('tests/mock-sdk.js')}},server:{host:'127.0.0.1',port:5196}});await server.listen();
const browser=await chromium.launch({channel:'msedge',headless:true});
const base={type:'SHAPE',shapeType:'RECTANGLE',width:90,height:90,position:{x:0,y:0},rotation:0,scale:{x:1,y:1},visible:true,locked:true,layer:'DRAWING',style:{fillColor:'#ff0000',fillOpacity:.5,strokeWidth:0,strokeOpacity:0},metadata:{'life/value':{hp:8},'initiative/value':12},lastModified:'original'};
try{
 const page=await browser.newPage({viewport:{width:420,height:760}});const originals=[{...base,id:'a',zIndex:1},{...base,id:'b',zIndex:2,position:{x:100,y:0},style:{...base.style,fillColor:'#0000ff'}}];
 await page.addInitScript(items=>window.initialItems=items,originals);await page.goto('http://127.0.0.1:5196/?background=1');
 await page.waitForFunction(()=>window.menus.length===2);await page.locator('#merge').click();await page.waitForFunction(()=>window.items.length===1);
 assert.equal(await page.evaluate(()=>window.items[0].type),'IMAGE');
 const pixels=await page.evaluate(async()=>{const bmp=await createImageBitmap(window.upload.file),c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);return [Array.from(ctx.getImageData(30,30,1,1).data),Array.from(ctx.getImageData(1,1,1,1).data)];});assert.ok(pixels[0][0]>240&&pixels[0][3]>120&&pixels[0][3]<135);assert.equal(pixels[1][3],0);
 await page.locator('#undo').click();await page.waitForFunction(()=>window.items.length===2);assert.deepEqual(await page.evaluate(()=>window.items),originals);
 await page.evaluate(()=>window.cancel=true);await page.locator('#merge').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('cancelada'));assert.deepEqual(await page.evaluate(()=>window.items),originals);
 await page.evaluate(()=>{window.cancel=false;window.failDelete=true;});await page.locator('#merge').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Fusão interrompida'));
 await page.locator('summary').click();await page.locator('#recover').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Fusão desfeita'));assert.deepEqual(await page.evaluate(()=>window.items),originals);
 await page.screenshot({path:'test-results/painel.png',fullPage:true});console.log('PASS: fusão PNG, alfa, metadados, IDs, desfazer, cancelamento e recuperação após falha.');
}finally{await browser.close();await server.close();}
