const {chromium}=require('playwright-core');
const {createServer}=require('node:http');
const {createReadStream,statSync}=require('node:fs');
const {resolve,extname,sep}=require('node:path');
const assert=require('node:assert/strict');
const root=resolve(__dirname,'..');
const mime={'.mjs':'text/javascript','.html':'text/html','.css':'text/css'};
const server=createServer((req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    const file=resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep)||!statSync(file).isFile())throw Error();
    res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
    createReadStream(file).pipe(res);
  }catch{res.statusCode=404;res.end();}
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url=process.env.VEGAN_LIVE_URL||'http://127.0.0.1:'+server.address().port+'/games/vegan-meal-planner/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true});
  try{
    for(const width of [1440,390]){
      const page=await browser.newPage({viewport:{width,height:width===1440?1000:844},hasTouch:width<600,isMobile:width<600,deviceScaleFactor:1});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&/\/(?:vegan-meal-planner|assets\/css)\//.test(r.url()))errors.push(r.status()+' '+r.url());});
      await page.goto(url);
      await page.locator('.recipe').first().waitFor();
      assert.equal(await page.locator('.recipe').count(),12);
      assert.match(await page.locator('#results-count').innerText(),/12 of 33/);
      await page.locator('#more-recipes').click();
      assert.equal(await page.locator('.recipe').count(),24);
      const filter=page.locator('#recipe-filter'), search=page.locator('#recipe-search');
      await filter.selectOption('Breakfast');
      assert.equal(await page.locator('.recipe').count(),6);
      await search.fill('blueberry');
      assert.equal(await page.locator('.recipe').count(),1);
      await page.getByText('Ingredients & directions · serves 6').click();
      assert.equal(await page.getByText('2 cups rolled oats',{exact:true}).isVisible(),true);
      await page.getByRole('checkbox',{name:'Blueberry baked oatmeal'}).check();
      await filter.selectOption('All recipes');await search.fill('apple cinnamon');
      await page.getByRole('checkbox',{name:'Apple cinnamon overnight oats'}).check();
      assert.equal(await page.getByText('4 cups rolled oats',{exact:true}).isVisible(),true);
      await page.getByRole('checkbox',{name:'4 cups rolled oats'}).check();
      await page.reload();
      await filter.selectOption('Selected');
      assert.equal(await page.locator('.recipe').count(),2);
      assert.equal(await page.getByRole('checkbox',{name:'4 cups rolled oats'}).isChecked(),true);
      await page.getByLabel('Servings for Blueberry baked oatmeal').fill('12');
      await page.getByLabel('Servings for Blueberry baked oatmeal').press('Tab');
      assert.equal(await page.getByRole('checkbox',{name:'6 cups rolled oats'}).isChecked(),false,'changed amount should clear a stale checkmark');
      const fit=await page.evaluate(()=>({
        w:innerWidth,scroll:document.documentElement.scrollWidth,
        recipes:document.querySelector('#recipes').getBoundingClientRect().top,
        groceries:document.querySelector('#groceries').getBoundingClientRect().top
      }));
      assert.ok(fit.scroll<=fit.w+1,'horizontal overflow');
      if(width===1440)assert.ok(Math.abs(fit.recipes-fit.groceries)<1,'desktop should show both panels side by side');
      await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:'/tmp/vegan-library-'+width+'.png'});
      await page.locator('#add-shortcut').click();
      await page.getByLabel('Recipe name').fill('Browser test soup');
      await page.getByLabel('Ingredients, one per line').fill('1 cup rolled oats');
      await page.getByRole('button',{name:'Save and select recipe'}).click();
      assert.equal(await filter.inputValue(),'My recipes');
      assert.equal(await page.getByRole('checkbox',{name:'Browser test soup'}).isChecked(),true);
      await page.reload();await filter.selectOption('My recipes');
      assert.equal(await page.getByRole('checkbox',{name:'Browser test soup'}).isChecked(),true);
      page.once('dialog',d=>d.accept());
      await page.getByRole('button',{name:'Delete recipe'}).click();
      assert.equal(await page.getByRole('checkbox',{name:'Browser test soup'}).count(),0);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
  console.log('Meal Planner: desktop and phone library browsing, serving totals, checkmarks, and custom recipe saves/deletion verified.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
