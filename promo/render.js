/* records promo/index.html frame by frame and encodes H.264 MP4 in the browser (WebCodecs + mp4-muxer) */
const {chromium}=require('playwright-core');const fs=require('fs');const FPS=30,OUT=process.argv[2];
(async()=>{const b=await chromium.launch({channel:'chrome'});
  const p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto('http://localhost:5177/promo/index.html');
  await p.evaluate(()=>document.fonts.ready);await p.waitForLoadState('networkidle');
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
  const D=await p.evaluate(()=>DURATION),N=Math.round(D*FPS);
  /* the encoder runs in a second browser: a page left in the background stops updating its animations */
  const b2=await chromium.launch({channel:'chrome'});const e=await b2.newPage();await e.goto('http://localhost:5177/manifest.webmanifest');await e.addScriptTag({path:__dirname+'/node_modules/mp4-muxer/build/mp4-muxer.js'});
  await e.evaluate(({FPS})=>{const M=window.Mp4Muxer;window.mux=new M.Muxer({target:new M.ArrayBufferTarget(),video:{codec:'avc',width:1920,height:1080,frameRate:FPS},fastStart:'in-memory'});
    window.enc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:x=>{window.err=String(x)}});
    enc.configure({codec:'avc1.640028',width:1920,height:1080,bitrate:9e6,framerate:FPS,latencyMode:'quality'});window.n=0;
    window.add=async(b64,i)=>{const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const bmp=await createImageBitmap(new Blob([bin],{type:'image/jpeg'}));
      const f=new VideoFrame(bmp,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:i%(FPS*2)===0});f.close();bmp.close();
      while(enc.encodeQueueSize>8)await new Promise(r=>setTimeout(r,5));return window.err||''}},{FPS});
  const t0=Date.now();
  for(let i=0;i<N;i++){await p.evaluate(t=>seek(t),i/FPS);const buf=await p.screenshot({type:'jpeg',quality:92});const er=await e.evaluate(([b,i])=>add(b,i),[buf.toString('base64'),i]);if(er)throw new Error(er);
    if(i%150===0)console.log('frame',i,'/',N,((Date.now()-t0)/1000).toFixed(0)+'s')}
  const size=await e.evaluate(async()=>{await enc.flush();mux.finalize();window.out=new Uint8Array(mux.target.buffer);return out.length});
  const fd=fs.openSync(OUT,'w');for(let o=0;o<size;o+=4e6){const b64=await e.evaluate(([o])=>{let s='';const c=out.subarray(o,o+4e6);for(let k=0;k<c.length;k+=0x8000)s+=String.fromCharCode.apply(null,c.subarray(k,k+0x8000));return btoa(s)},[o]);fs.writeSync(fd,Buffer.from(b64,'base64'))}
  fs.closeSync(fd);console.log('done',OUT,(size/1e6).toFixed(1)+'MB',N,'frames',((Date.now()-t0)/1000).toFixed(0)+'s');await b.close();await b2.close()})().catch(x=>{console.error(x);process.exit(1)});
