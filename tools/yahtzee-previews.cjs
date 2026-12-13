// From the repo root, with the static site served locally and tests deps installed:
// CHROMIUM_PATH=/usr/bin/chromium node tools/yahtzee-previews.cjs http://localhost:3000/
const {writeFileSync}=require("node:fs");
const {chromium}=require(require.resolve("playwright-core",{paths:[__dirname+"/../tests"]}));

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:["--disable-gpu","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:720,height:306}});
    await page.goto(new URL("games/yahtzee/",process.argv[2]).href);
    // Use the actual table and shader code with a fixed crop, without the HUD.
    await page.addStyleTag({content:`
      body, .room, .game { margin:0!important; padding:0!important }
      .mast, .turnplate, .console, #tip {display:none!important}
      .game {min-height:0!important}
      .stage {width:706px; height:272px; margin:34px auto 0}
    `});
    await page.click(".enter");
    const webp=await page.evaluate(async()=>{
      const select=document.querySelector("#room-choice"),stage=document.querySelector("#stage");
      const sheet=document.createElement("canvas"),ctx=sheet.getContext("2d");
      sheet.width=720;sheet.height=306*select.length;
      for(const option of select.options){
        select.value=option.value;
        select.dispatchEvent(new Event("change"));
        const start=performance.now();
        while(stage.dataset.blenderRoom!==option.value||stage.getAttribute("aria-busy")==="true"){
          if(performance.now()-start>30000)throw Error("Missing room: "+option.value);
          await new Promise(requestAnimationFrame);
        }
        // Redraw and copy within one frame, before WebGL clears its buffer.
        window.dispatchEvent(new Event("resize"));
        await new Promise(requestAnimationFrame);
        ctx.drawImage(document.querySelector("#scene"),0,306*option.index,720,306);
      }
      return sheet.toDataURL("image/webp",.86);
    });
    if(!webp.startsWith("data:image/webp"))throw Error("WebP required");
    writeFileSync("games/yahtzee/art/tables.webp",Buffer.from(webp.split(",")[1],"base64"));
  }finally{await browser.close();}
})();
