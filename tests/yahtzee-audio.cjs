const assert=require('node:assert/strict');
const browserTest=require('./yahtzee-browser.cjs');

browserTest('Recorded impacts, room music on reload, independent switches and saved mute settings',async ({page,visit,saved})=>{
  await page.addInitScript(()=>{
    // Trace the actual response bytes through decoding to each source node.
    const files=new WeakMap(),nodes=new WeakMap();
    const {arrayBuffer}=Response.prototype,{decodeAudioData}=BaseAudioContext.prototype;
    const {start,stop}=AudioBufferSourceNode.prototype;
    const {connect}=AudioNode.prototype;
    const log=window.audioLog={decoded:[],sources:[]};
    // Measure after the mixer. A source can start successfully at zero volume.
    AudioNode.prototype.connect=function(target,...args){
      const result=connect.call(this,target,...args);
      if(target===this.context.destination){
        log.output??=this.context.createAnalyser();
        connect.call(this,log.output);
      }
      return result;
    };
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
    assert.equal(await page.locator('#sfx-volume').isEnabled(),dice);
    assert.equal(await page.locator('#music-volume').isEnabled(),music);
  };
  const levels=async (dice,music)=>{
    assert.equal(await page.locator('#sfx-volume').inputValue(),String(dice));
    assert.equal(await page.locator('#music-volume').inputValue(),String(music));
  };
  const roomMusic=async file=>page.waitForFunction(name=>audioLog.sources.some(
    s=>s.file===name&&s.loop&&!s.stopped&&s.seconds>0),file);
  const audible=()=>page.waitForFunction(()=>{
    const {output}=audioLog;
    const samples=new Float32Array(output.fftSize);
    output.getFloatTimeDomainData(samples);
    return samples.some(sample=>Math.abs(sample)>.001);
  },null,{timeout:10000});
  const decodedMusic=()=>page.evaluate(()=>[...new Set(audioLog.decoded.filter(file=>file?.endsWith('.mp3')))]);
  const diceHits=()=>page.evaluate(()=>audioLog.sources.filter(s=>s.file==='dice.wav'&&!s.loop&&s.seconds>0).length);
  const roll=async()=>{
    await click('roll');
    await page.locator('#stage[data-can-hold=true]').waitFor();
  };

  await visit('all');
  await page.locator('.enter').click();
  await switches(true,true,true);
  await levels(75,60);
  await roomMusic('christmas.mp3');
  await audible();
  assert.deepEqual(await decodedMusic(),['christmas.mp3']);
  const before=await diceHits();
  await roll();
  assert.ok(await diceHits()>before,'a roll should play a decoded dice recording');

  await click('settings-open');
  await page.locator('#music-volume').press('ArrowRight');
  await levels(75,65);
  await page.locator('#sfx-volume').press('ArrowLeft');
  await levels(70,65);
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
  await levels(70,65);
  await click('quick-sound');
  await switches(true,true,true);
  await levels(70,65);
  await roomMusic('walnut.mp3');
  assert.deepEqual(await decodedMusic(),['walnut.mp3']);

  // A saved game skips the Enter button. Start the Great Hall soundtrack
  // without requiring a roll or a trip through the sound settings.
  await page.setViewportSize({width:1280,height:800});
  await click('settings-open');
  await page.locator('#room-choice').selectOption('hogwarts');
  await click('settings-close');
  await roomMusic('hogwarts.mp3');
  const turn=await saved();
  await page.reload();
  await page.locator('#game').waitFor();
  await switches(true,true,true);
  await levels(70,65);
  await page.waitForFunction(()=>Boolean(audioLog.output),null,{timeout:10000});
  // Turn guidance must stay free of audio prompts even when autoplay is blocked.
  assert.doesNotMatch(await page.locator('#tip').textContent(),/start (sound|audio)/i);
  try{
    // resume() can complete after the room and the audio context are ready.
    await page.waitForFunction(()=>audioLog.output.context.state==='running',null,{timeout:1500});
  }catch(error){
    if(error.name!=='TimeoutError')throw error;
    assert.doesNotMatch(await page.locator('#tip').innerText(),/start (sound|audio)/i);
    // Some browsers require another gesture. Touch empty felt, never a die.
    const box=await page.locator('#stage').boundingBox();
    await page.touchscreen.tap(box.x+box.width/2,box.y+10);
  }
  await roomMusic('hogwarts.mp3');
  await audible();
  assert.deepEqual(await decodedMusic(),['hogwarts.mp3']);
  assert.equal(await diceHits(),0);
  assert.deepEqual(await saved(),turn);

  // Previous builds only saved a single on/off preference.
  await page.evaluate(()=>{localStorage.clear();localStorage.setItem('mcrae-yahtzee-sfx','off');});
  await page.reload();
  await page.locator('.enter').click();
  await switches(false,false,false);
});
