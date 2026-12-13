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
    await p.addInitScript(()=>localStorage.setItem('mcrae-arcade-yahtzee-v1-room','hogwarts'));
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
    await p.locator('#stage[data-blender-room="hogwarts"]').waitFor({timeout:60000});
    const bounds=await canvas.boundingBox();
    await assertLook('hogwarts','spellbound',bounds);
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
    await assertLook('hogwarts','spellbound',bounds);
    assert.deepEqual(await p.evaluate(()=>window.sceneChanges),[]);
    release();
    await p.locator('#stage[data-blender-room="tron"]').waitFor({timeout:60000});
    await assertLook('tron','obsidian',bounds);
    const frames=await p.evaluate(()=>window.sceneChanges);
    assert.ok(frames.length&&frames.every(f=>f.join(',')==='tron,obsidian,tron'),JSON.stringify(frames));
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
    assert.deepEqual(errors,[]);
    console.log('Delayed and failed loads preserve the old room and dice; successful switches are atomic, and obsolete requests cannot replace newer choices.');
  }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
