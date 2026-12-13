/* An IR transmitter is unrelated to what the rear camera can see.
 * Check for two localised optical responses to a known IR remote. */
function irResponse(off,on) {
  const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
  const a=median(off.map(s=>s.peak)),base=median(off.map(s=>s.mean));
  return on.filter(s=>s.peak>a+38 && s.peak>68 && Math.abs(s.mean-base)<16 && s.fraction<.07).length>=3;
}
if(typeof module!=='undefined')module.exports=irResponse;
if(typeof window!=='undefined')window.SentriIR=(()=>{
  let modal,render,stream,token=0,id='';
  const $=s=>document.querySelector(s);
  try{id=localStorage.getItem('sentri.ir.camera')||'';}catch{}
  const ready=()=>!!(id&&navigator.mediaDevices?.getUserMedia);
  function persist(value){
    id=value;
    try{localStorage.setItem('sentri.ir.camera',value);}catch{}
    $('#irState').textContent=ready()?'Enabled':'Hidden';
    render();
  }
  function stop(){
    stream?.getTracks().forEach(t=>t.stop());stream=null;
    $('#irVideo').srcObject=null;$('#irView').hidden=true;
  }
  function close(){
    if(!modal?.open)return false;
    token++;stop();modal.close();return true;
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  function open(){
    $('#irInfo').textContent='Use a working infrared TV remote, not a Bluetooth remote. In dim light, point its emitter at the rear camera from about 15 cm away. Keep both still. Night vision stays hidden unless both checks pass.';
    $('#irGo').disabled=false;$('#irGo').textContent='Start camera test';$('#irDisable').hidden=!ready();
    modal.showModal();
  }
  async function run(){
    const v=$('#irVideo'),msg=$('#irInfo'),b=$('#irGo'),n=++token,active=()=>n===token&&modal.open;
    b.disabled=true;persist('');$('#irDisable').hidden=true;
    try{
      const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:'environment'}},audio:false});
      if(!active()){s.getTracks().forEach(t=>t.stop());return;}
      stream=s;v.srcObject=s;$('#irView').hidden=false;
      if(!await TGSensors.Camera.firstFrame(v,active))return;
      const device=s.getVideoTracks()[0].getSettings().deviceId;
      if(!device)throw Error('Cannot identify this camera.');
      const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d',{willReadFrequently:true});
      async function measure(cue){
        msg.textContent=cue;b.textContent=cue;
        await wait(1400);
        const frames=[];
        for(let i=0;i<18;i++){
          if(!active()||s.getVideoTracks()[0].readyState!=='live')throw Error('Test stopped');
          const w=Math.min(v.videoWidth,v.videoHeight);
          ctx.drawImage(v,(v.videoWidth-w)/2,(v.videoHeight-w)/2,w,w,0,0,128,128);
          const p=ctx.getImageData(0,0,128,128).data;
          let peak=0,mean=0,count=0;
          for(let j=0;j<p.length;j+=4){
            const x=(j/4)%128,y=Math.floor(j/512),l=(p[j]+p[j+1]+p[j+2])/3;
            mean+=l;if(l>135)count++;
            if(Math.hypot(x-64,y-64)<32)peak=Math.max(peak,(p[j]+p[j+2])/2);
          }
          frames.push({peak,mean:mean/16384,fraction:count/16384});
          await wait(77);
        }
        return frames;
      }
      for(let round=0;round<2;round++){
        const off=await measure('Centre remote · release button');
        const on=await measure('Hold a remote button now');
        if(!active())return;
        if(!irResponse(off,on)){
          msg.textContent='No clear response. Night vision remains hidden. Check the remote, dim the room and retry.';return;
        }
      }
      persist(device);$('#irDisable').hidden=false;
      msg.textContent='Two responses detected. Night vision is enabled for this camera. A glow alone cannot identify a camera.';
    }catch(e){if(active())msg.textContent='Could not finish the camera test. Check rear camera access and retry.';}
    finally{if(active()){stop();b.disabled=false;b.textContent='Test again';}}
  }
  function init(fn){
    render=fn;modal=document.createElement('dialog');modal.id='irCheck';
    modal.innerHTML='<button class="btn sm" id="irClose">Close</button><h2>Test infrared</h2><div id="irView" hidden><video id="irVideo" playsinline muted></video></div><p id="irInfo" role="status"></p><button id="irGo" class="btn pri"></button><button id="irDisable" class="btn">Hide night vision</button>';
    document.body.append(modal);
    $('#testIR').onclick=open;$('#irClose').onclick=close;$('#irGo').onclick=run;
    $('#irState').textContent=ready()?'Enabled':'Hidden';
    $('#irDisable').onclick=()=>{persist('');close();};
    modal.oncancel=e=>{e.preventDefault();close();};
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)close();});
    if(ready())navigator.mediaDevices.enumerateDevices().then(list=>{
      if(list.some(t=>t.kind==='videoinput'&&t.deviceId)&&!list.some(t=>t.deviceId===id))persist('');
    }).catch(()=>{});
  }
  return {init,open,ready,device:()=>id,close,clear:()=>persist('')};
})();
