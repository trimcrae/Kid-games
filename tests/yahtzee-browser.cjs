const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {createReadStream,statSync}=require('node:fs');
const {resolve,sep,extname}=require('node:path');
const root=resolve(__dirname,'..');
const mime={'.svg':'image/svg+xml','.woff2':'font/woff2','.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav'};

function serve(req,res){
  try{
    const {pathname}=new URL(req.url,'http://localhost');
    if(pathname==='/'){res.setHeader('Content-Type','text/html');return res.end('<title>Arcade</title>');}
    const file=resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep)||!statSync(file).isFile())throw Error('not found');
    res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
    createReadStream(file).pipe(res);
  }catch{res.statusCode=404;res.end();}
}

module.exports=async function browserTest(title,test){
  const server=createServer(serve);
  let browser;
  try{
    await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
    const home='http://127.0.0.1:'+server.address().port+'/';
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
    const page=await browser.newPage({viewport:{width:390,height:706},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      // Keep real gameplay and audio, but skip WebGL on software GPUs.
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(key,...args){return /^webgl/.test(key)?null:get.call(this,key,...args);};
    });
    const slot='mcrae-arcade-yahtzee-v1';
    const seed=game=>page.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[slot,game]);
    const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),slot);
    const visit=async kid=>{
      if(page.url()!==home)await page.goto(home);
      await page.evaluate(k=>localStorage.setItem('arcade.kid',k),kid);
      await page.goto(home+'games/yahtzee/');
    };
    await page.goto(home);
    await test({page,visit,seed,saved});
    assert.deepEqual(errors,[]);
    console.log(title+' passed.');
  }catch(e){
    console.error(e);process.exitCode=1;
  }finally{
    server.close();
    await browser?.close();
  }
};
