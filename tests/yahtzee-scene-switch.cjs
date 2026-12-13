const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {createReadStream,statSync}=require('node:fs');
const {resolve,sep,extname}=require('node:path');
const root=resolve(__dirname,'..');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
const server=createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    const f=resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
    if(!f.startsWith(root+sep)||!statSync(f).isFile())throw Error('missing');
    res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');
    createReadStream(f).pipe(res);
  }catch{res.statusCode=404;res.end();}
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:1366,height:900}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{if(!localStorage.getItem('mcrae-arcade-yahtzee-v1-room'))localStorage.setItem('mcrae-arcade-yahtzee-v1-room','christmas');});
    const stage=p.locator('#stage'),canvas=p.locator('#scene');
    const assertLook=async (room,skin,bounds)=>{
      assert.deepEqual(await stage.evaluate(el=>[el.dataset.blenderRoom,el.dataset.look,el.dataset.room,el.dataset.skin]),[room,room,room,skin]);
      assert.equal(await p.locator('.table-backdrop').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
      assert.deepEqual(await canvas.boundingBox(),bounds);
    };
    const choose=async id=>{
      await p.locator('#settings-open').click();
      await p.locator('#room-choice').selectOption(id);
      await p.locator('#settings-close').click();
    };
    await p.goto('http://127.0.0.1:'+server.address().port+'/games/yahtzee/');
    await p.getByRole('button',{name:/Enter the room/}).click();
    await p.locator('#stage[data-blender-room="christmas"]').waitFor({timeout:60000});
    const bounds=await canvas.boundingBox();
    await assertLook('christmas','holly',bounds);
    assert.equal(await p.locator('.parlor-light').count(),1);
    assert.equal(await p.locator('.parlor-light').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    assert.equal(await p.locator('#dice').isVisible(),false,'No empty hold rack before the first roll');
    const screenshot=process.env.YAHTZEE_VISUAL_PROOF;
    if(screenshot)await p.screenshot({path:screenshot,timeout:45000});
    const observe=()=>p.evaluate(()=>{
      const stage=document.querySelector('#stage');
      window.sceneChanges=[];
      window.sceneObserver?.disconnect();
      window.sceneObserver=new MutationObserver(()=>window.sceneChanges.push(
        [stage.dataset.blenderRoom,stage.dataset.skin,document.body.dataset.blenderRoom]));
      window.sceneObserver.observe(stage,{attributes:true,attributeFilter:['data-blender-room','data-skin']});
    });
    let release,request;
    const gate=new Promise(r=>release=r);
    const incoming=new Promise(r=>request=r);
    await p.route('**/art/rooms/tron.room.gz*',async r=>{request();await gate;await r.continue();});
    await observe();
    await choose('tron');await incoming;
    await assertLook('christmas','holly',bounds);
    assert.deepEqual(await p.evaluate(()=>window.sceneChanges),[]);
    release();
    await p.locator('#stage[data-blender-room="tron"]').waitFor({timeout:60000});
    await assertLook('tron','obsidian',bounds);
    assert.equal(await p.locator('.parlor-light').count(),0,'The old room must release its animation layer');
    const frames=await p.evaluate(()=>window.sceneChanges);
    assert.ok(frames.length&&frames.every(f=>f.join(',')==='tron,obsidian,tron'),JSON.stringify(frames));
    // Reload a saved game while its modeled room is deliberately delayed.
    // No temporary illustration, old tray, or stale roll button can paint.
    let reveal,loading;
    const loadingGate=new Promise(r=>reveal=r);
    const loadingNow=new Promise(r=>loading=r);
    await p.unroute('**/art/rooms/tron.room.gz*');
    await p.route('**/art/rooms/tron.room.gz*',async r=>{loading();await loadingGate;await r.continue();});
    let boot,bootRequest;
    const bootGate=new Promise(r=>boot=r);
    const bootPending=new Promise(r=>bootRequest=r);
    await p.route('**/aurora.mjs?v=*',async r=>{bootRequest();await bootGate;await r.continue();});
    await p.reload({waitUntil:'commit'});
    await bootPending;
    await p.waitForFunction(()=>[...document.styleSheets].some(sheet=>sheet.href?.includes('themes.css')));
    assert.equal(await p.locator('.table-backdrop').evaluate(el=>getComputedStyle(el).backgroundImage),'none','saved game first paint flashed the default room');
    assert.equal(await p.locator('#game').isVisible(),false,'game showed before restoring the saved state');
    boot();
    await loadingNow;
    await p.locator('#room-loading').waitFor({state:'visible'});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.ok(await p.locator('#roll').isDisabled());
    assert.equal(await p.locator('.table-backdrop').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
    for(const part of ['#scene','.flat-table','#flight-layer'])
      assert.equal(await stage.locator(part).evaluate(el=>getComputedStyle(el).visibility),'hidden');
    reveal();
    await p.locator('body:not([data-room-loading]) #stage[data-blender-room="tron"]').waitFor({timeout:60000});
    await assertLook('tron','obsidian',bounds);
    assert.ok(!(await p.locator('#roll').isDisabled()));
    // An unavailable asset should not replace the room with either the
    // legacy plate or a blank frame, or leave the dice falsely recolored.
    await p.route('**/art/rooms/christmas.room.gz*',r=>r.abort());
    await observe();
    await choose('christmas');
    await p.getByText('That room couldn’t load. Kept the current room.').waitFor();
    assert.equal(await p.locator('#room-choice').inputValue(),'tron');
    await assertLook('tron','obsidian',bounds);
    assert.deepEqual(await p.evaluate(()=>window.sceneChanges),[]);
    let releaseObsolete,obsoleteRequested;
    const obsoleteGate=new Promise(r=>releaseObsolete=r);
    const obsoletePending=new Promise(r=>obsoleteRequested=r);
    await p.route('**/art/rooms/minecraft.room.gz*',async r=>{obsoleteRequested();await obsoleteGate;await r.continue();});
    await choose('minecraft');await obsoletePending;
    await choose('pokemon');
    await p.locator('#stage[data-blender-room="pokemon"]').waitFor({timeout:60000});
    const lateResponse=p.waitForResponse(r=>r.url().includes('/minecraft.room.gz'));
    releaseObsolete();await (await lateResponse).finished();
    await assertLook('pokemon','pikachu',bounds);
    // The room geometry and live shading must work without either Cycles map.
    await p.route('**/art/rooms/*.webp*',r=>r.abort());
    await choose('walnut');
    await p.locator('#stage[data-blender-room="walnut"]').waitFor({timeout:60000});
    await assertLook('walnut','amber',bounds);
    assert.ok(await p.locator('#roll').isEnabled());
    assert.deepEqual(errors,[]);
    console.log('Delayed and failed loads preserve the old room and dice; successful switches are atomic, and obsolete requests cannot replace newer choices.');
  }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
