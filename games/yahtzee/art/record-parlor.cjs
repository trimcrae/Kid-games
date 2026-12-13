// Run node games/yahtzee/art/record-parlor.cjs after changing the parlor art or
// choreography. Needs Chromium and FFmpeg with libx264.
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const {copyFileSync,mkdtempSync,readFileSync,rmSync}=require("node:fs");
const {createServer}=require("node:http");
const {tmpdir}=require("node:os");
const {join}=require("node:path");

const fps=30, total=32*fps, width=1480, height=720;
const names=["parlor","firelight","walker","cat","reindeer","sleigh"];

async function record(){
  const profile=mkdtempSync(join(tmpdir(),"parlor-"));
  const mp4=join(profile,"parlor-loop.mp4");
  let browser,frames=0;
  const encoder=spawn("ffmpeg",[
    "-y","-hide_banner","-loglevel","warning","-stats",
    "-f","rawvideo","-pix_fmt","rgba","-s",width+"x"+height,"-r",String(fps),"-i","pipe:0",
    // Preserve the canvas's display RGB levels when the browser converts YUV back to RGB.
    "-vf","scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p",
    "-color_range","tv","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",
    "-an","-c:v","libx264","-threads","3","-crf","22","-g",String(total),
    "-bsf:v","h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1","-movflags","+faststart",
    mp4
  ],{stdio:["pipe","ignore","inherit"]});
  const done=once(encoder,"close");
  // Send raw pixels locally, one frame at a time. No animation clock, temporary
  // image sequence or lossy intermediate codec is involved.
  const server=createServer((req,res)=>{
    if(req.method==="POST" && req.url==="/frame"){
      req.pipe(encoder.stdin,{end:false});
      req.on("end",()=>{
        res.end();
        if(++frames===total)encoder.stdin.end();
      });
    }else if(req.url==="/error"){
      req.on("data",error=>console.error(error.toString()));
      req.on("end",()=>{res.end();encoder.kill("SIGKILL");});
    }else if(req.url==="/"){
      res.end(`<!doctype html><script>(${render})(${JSON.stringify({fps,total,width,height,names})})
        .catch(error=>fetch("/error",{method:"POST",body:error.stack}))</script>`);
    }else if(req.url==="/room-motion.mjs"){
      res.setHeader("Content-Type","text/javascript");
      res.end(readFileSync(join(__dirname,"../room-motion.mjs")));
    }else if(names.some(name=>req.url==="/"+name+".webp")){
      res.setHeader("Content-Type","image/webp");
      res.end(readFileSync(join(__dirname,"rooms",req.url)));
    }else res.writeHead(404).end();
  });
  try{
    server.listen(0,"127.0.0.1");
    await once(server,"listening");
    browser=spawn(process.env.CHROMIUM || "chromium",[
      "--headless","--disable-gpu","--user-data-dir="+profile,
      "http://127.0.0.1:"+server.address().port
    ],{stdio:"ignore"});
    browser.on("error",error=>{console.error(error);encoder.kill("SIGKILL");});
    browser.on("exit",()=>{if(frames!==total)encoder.kill("SIGKILL");});
    const [code]=await done;
    if(code!==0 || frames!==total)throw new Error("FFmpeg exited with "+code);
    copyFileSync(mp4,join(__dirname,"rooms/parlor-loop.mp4"));
  }finally{
    server.close();
    if(encoder.exitCode===null)encoder.kill("SIGKILL");
    if(browser?.kill())await once(browser,"close");
    rmSync(profile,{recursive:true,force:true,maxRetries:4});
  }
}

async function render({fps,total,width,height,names}){
  const {parlor}=await import("/room-motion.mjs");
  const art={};
  await Promise.all(names.map(async name=>{
    const image=new Image();
    image.src=name+".webp";
    await image.decode();
    art[name]=image;
  }));
  // Match the live moonlight tint in loadArt().
  const walker=new OffscreenCanvas(art.walker.width,art.walker.height);
  const tint=walker.getContext("2d");
  tint.drawImage(art.walker,0,0);
  tint.globalCompositeOperation="source-atop";
  tint.fillStyle="#2039627a";
  tint.fillRect(0,0,walker.width,walker.height);
  art.walker=walker;

  // Cache the still at 2x for the exact [230,80,740,360] roomMotion crop.
  const base=new OffscreenCanvas(width,height);
  const background=base.getContext("2d");
  background.setTransform(2,0,0,2,-460,-160);
  background.drawImage(art.parlor,0,0,1200,1000);
  const ctx=new OffscreenCanvas(width,height).getContext("2d",{willReadFrequently:true});
  for(let frame=0;frame<total;frame++){
    ctx.drawImage(base,0,0);
    ctx.save();
    ctx.setTransform(2,0,0,2,-460,-160);
    parlor(ctx,frame/fps,art,{scale:.62});
    ctx.restore();
    const body=ctx.getImageData(0,0,width,height).data;
    const res=await fetch("/frame",{method:"POST",body});
    if(!res.ok)throw new Error("Could not send frame "+frame);
  }
}

record().catch(error=>{console.error(error);process.exitCode=1;});
