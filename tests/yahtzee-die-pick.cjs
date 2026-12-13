const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {createReadStream,readFileSync,statSync}=require('node:fs');
const {resolve,sep,extname}=require('node:path');
const root=resolve(__dirname,'..');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'};
const server=createServer((req,res)=>{
  try{
    const u=new URL(req.url,'http://localhost'), file=resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep)||!statSync(file).isFile())throw Error();
    res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
    if(u.pathname.endsWith('/aurora-tray.mjs')){
      let src=readFileSync(file,'utf8');
      // Project the visible scoring face. The center of the solid can be
      // occluded by an adjacent die. Keep native input and raycasts intact.
      const marker='  return {settle,playPhysics,';
      assert.ok(src.includes(marker));
      src=src.replace(marker,`  canvas.testRoomTextures=()=>[model.userData.salonMap, model.userData.probe]
        .map(t=>[t?.image?.width,t?.image?.height]);
      canvas.testDieCenters=()=>cubes.map(({group:g})=>{
        const r=canvas.getBoundingClientRect(),p=g.position.clone().addScaledVector(up,size/2).project(cam);
        return {visible:g.visible,x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};
      });
`+marker);
      res.end(src);
    }else createReadStream(file).pipe(res);
  }catch{res.statusCode=404;res.end();}
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const viewports=[{name:'desktop',width:1366,height:900},{name:'phone',width:390,height:706}];
    for(const {name,width,height} of viewports.filter(v=>!process.env.YAHTZEE_TEST_MODE||v.name===process.env.YAHTZEE_TEST_MODE)){
      const mobile=name==='phone',page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?3:1});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      const room=process.env.YAHTZEE_TEST_ROOM||'walnut';
      await page.addInitScript(room=>{
        localStorage.setItem('mcrae-yahtzee-motion','reduced');
        localStorage.setItem('mcrae-arcade-yahtzee-v1-room',room);
      },room);
      await page.goto('http://127.0.0.1:'+server.address().port+'/games/yahtzee/');
      await page.getByRole('button',{name:/Enter the room/}).click();
      await page.waitForFunction(()=>Boolean(document.querySelector('#scene').testDieCenters));
      await page.locator(`#stage[data-blender-room="${room}"]`).waitFor({timeout:60000});
      assert.equal(await page.locator('.table-backdrop').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
      assert.ok(await page.locator('#scene').evaluate(el=>el.getBoundingClientRect().width>=innerWidth-2));
      if(room==='walnut'||room==='christmas'){
        const sizes=await page.locator('#scene').evaluate(c=>c.testRoomTextures());
        assert.deepEqual(sizes,[[2592,2160],[768,384]],'Matching Cycles projection and panoramic reflection probe');
      }
      await page.locator('#roll').click();
      await page.waitForFunction(()=>document.querySelector('#roll').textContent==='Reroll dice',{},{timeout:60000});
      const boxes=()=>page.locator('#scene').evaluate(c=>c.testDieCenters());
      const clickable=await boxes();
      const visibleAt=await page.evaluate(d=>document.elementFromPoint(d.x,d.y)?.id,clickable[0]);
      assert.equal(visibleAt,'scene','a different layer covers the die');
      const click=async ({x,y})=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y);
      const inRack=page.locator('#dice [data-slot="0"]');
      if(!mobile){
        const {x,y}=clickable[0];
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(x+20,y);await page.mouse.move(x,y);await page.mouse.up();
        assert.equal(await inRack.getAttribute('aria-pressed'),'false','a drag did not count as a hold');
      }
      await click(clickable[0]);
      assert.equal(await inRack.getAttribute('aria-pressed'),'true',name+' visible die did not move into the rack');
      const post=await boxes();
      assert.equal(post[0].visible,false,name+' die remains in tray');
      // The former position cannot accidentally target a hidden mesh.
      await click(clickable[0]);
      assert.equal(await inRack.getAttribute('aria-pressed'),'true');
      await inRack.click();
      assert.equal(await inRack.getAttribute('aria-pressed'),'false','rack button still releases');
      assert.equal((await boxes())[0].visible,true);
      assert.deepEqual(errors,[]);
      console.log(name+': native '+(mobile?'touchscreen tap':'mouse click')+' on the top face held it, then rack button released it');
      await page.close();
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
