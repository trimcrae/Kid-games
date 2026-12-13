const assert=require('node:assert/strict');
const browserTest=require('./yahtzee-browser.cjs');

browserTest('Recorded impacts, selected music loops, independent switches and saved mute settings',async ({page,visit})=>{
  await page.addInitScript(()=>{
    // Trace the actual response bytes through decoding to each source node.
    const files=new WeakMap(),nodes=new WeakMap();
    const {arrayBuffer}=Response.prototype,{decodeAudioData}=BaseAudioContext.prototype;
    const {start,stop}=AudioBufferSourceNode.prototype;
    const log=window.audioLog={decoded:[],sources:[]};
    Response.prototype.arrayBuffer=async function(){
      const bytes=await arrayBuffer.call(this);
      if(this.url)files.set(bytes,new URL(this.url).pathname.split('/').pop());
      return bytes;
    };
    BaseAudioContext.prototype.decodeAudioData=async function(bytes,...args){
      const file=files.get(bytes);
      const buffer=await decodeAudioData.call(this,bytes,...args);
      files.set(buffer,file);
      log.decoded.push(file);
      return buffer;
    };
    AudioBufferSourceNode.prototype.start=function(...args){
      start.apply(this,args);
      const source={file:files.get(this.buffer),loop:this.loop,seconds:this.buffer?.duration,stopped:false};
      nodes.set(this,source);
      log.sources.push(source);
    };
    AudioBufferSourceNode.prototype.stop=function(...args){
      stop.apply(this,args);
      const source=nodes.get(this);
      if(source)source.stopped=true;
    };
  });
  const click=id=>page.locator('#'+id).click();
  const switches=async (master,dice,music)=>{
    for(const [id,on] of Object.entries({'quick-sound':master,sound:dice,music})){
      assert.equal(await page.locator('#'+id).getAttribute('aria-pressed'),String(on),id);
    }
  };
  const roomMusic=async file=>page.waitForFunction(name=>audioLog.sources.some(
    s=>s.file===name&&s.loop&&!s.stopped&&s.seconds>0),file);
  const decodedMusic=()=>page.evaluate(()=>[...new Set(audioLog.decoded.filter(file=>file?.endsWith('.mp3')))]);
  const diceHits=()=>page.evaluate(()=>audioLog.sources.filter(s=>s.file==='dice.wav'&&!s.loop&&s.seconds>0).length);
  const roll=async()=>{
    await click('roll');
    await page.locator('#stage[data-can-hold=true]').waitFor();
  };

  await visit('all');
  await page.locator('.enter').click();
  await switches(true,true,true);
  await roomMusic('christmas.mp3');
  assert.deepEqual(await decodedMusic(),['christmas.mp3']);
  const before=await diceHits();
  await roll();
  assert.ok(await diceHits()>before,'a roll should play a decoded dice recording');

  await click('settings-open');
  await click('sound');
  await switches(true,false,true);
  await click('settings-close');
  const muted=await diceHits();
  await roll();
  assert.equal(await diceHits(),muted,'dice were disabled');
  await click('settings-open');
  await click('sound');
  await click('music');
  await switches(true,true,false);
  await click('music');
  await page.locator('#room-choice').selectOption('walnut');
  await click('settings-close');
  await roomMusic('walnut.mp3');
  await page.waitForFunction(()=>!audioLog.sources.some(s=>s.file==='christmas.mp3'&&!s.stopped));
  assert.deepEqual(await decodedMusic(),['christmas.mp3','walnut.mp3']);

  await click('quick-sound');
  await switches(false,false,false);
  await page.reload();
  await page.locator('#game').waitFor();
  await switches(false,false,false);
  await click('quick-sound');
  await switches(true,true,true);
  await roomMusic('walnut.mp3');
  assert.deepEqual(await decodedMusic(),['walnut.mp3']);

  // Previous builds only saved a single on/off preference.
  await page.evaluate(()=>{localStorage.clear();localStorage.setItem('mcrae-yahtzee-sfx','off');});
  await page.reload();
  await page.locator('.enter').click();
  await switches(false,false,false);
});
