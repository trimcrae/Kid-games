const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {createReadStream,statSync}=require('node:fs');
const {resolve,sep,extname}=require('node:path');
const root=resolve(__dirname,'..');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
const server=createServer((req,res)=>{
  try{
    const {pathname}=new URL(req.url,'http://localhost');
    if(pathname==='/'){res.setHeader('Content-Type','text/html');return res.end('<title>Arcade</title>');}
    const file=resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep)||!statSync(file).isFile())throw Error('not found');
    res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
    createReadStream(file).pipe(res);
  }catch{res.statusCode=404;res.end();}
});

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const home='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({viewport:{width:390,height:706},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(key,...args){return /^webgl/.test(key)?null:get.call(this,key,...args);};
    });
    const visit=async kid=>{
      await page.goto(home);
      await page.evaluate(k=>localStorage.setItem('arcade.kid',k),kid);
      await page.goto(home+'games/yahtzee/');
    };
    const names=page.locator('#names input');
    const save=()=>page.locator('#players button[type=submit]').click();
    const turn=async name=>{
      await page.locator('#game').waitFor();
      assert.equal(await page.locator('#turn').textContent(),name+"'s turn");
      assert.ok((await page.locator('#score-player').textContent()).startsWith(name+' · '));
    };

    // A game from before profiles has a banked score and one held die.
    const legacy={v:1,players:[{name:'Guest',scores:{chance:17},extras:0}],active:0,
      dice:[1,2,3,4,6],held:[false,false,false,false,true],rolls:1,turns:1,handoff:false};
    await page.goto(home);
    await page.evaluate(s=>localStorage.setItem('mcrae-arcade-yahtzee-v1',JSON.stringify(s)),legacy);
    await visit('cory');
    await page.locator('#edit').waitFor();
    assert.match(await page.locator('#edit').innerText(),/Cory/);
    await page.locator('#count input[value="2"]').check();
    await page.locator('#edit').click();
    assert.equal(await names.first().inputValue(),'Cory');
    await names.nth(1).fill('Sam');
    await save();
    await page.locator('.enter').click();
    await turn('Cory');
    await page.locator('#edit-turn').click();
    await names.first().fill('Alex');
    await save();
    await turn('Alex');

    await visit('jeannie');
    await page.locator('#edit').waitFor();
    assert.match(await page.locator('#edit').innerText(),/Jeannie/);
    await page.locator('.enter').click();
    await turn('Jeannie');
    await visit('cory');
    await turn('Alex');
    await page.locator('#edit-turn').click();
    assert.equal(await names.nth(1).inputValue(),'Sam');
    await names.first().fill('Discard me');
    await page.keyboard.press('Escape');
    await turn('Alex');

    await visit('all');
    await turn('Guest');
    await page.locator('#settings-open').click();
    await page.locator('#edit-settings').click();
    assert.equal(await names.first().inputValue(),'Guest');
    await names.first().fill('Morgan');
    await save();
    await turn('Morgan');
    await page.reload();
    await turn('Morgan');
    assert.equal(await page.locator('#live-total').textContent(),'17');
    assert.equal(await page.locator('#dice button').last().getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);
    console.log('Profile names, separate saved games, multiplayer edits and the shared game passed.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
