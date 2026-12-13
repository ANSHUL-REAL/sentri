'use strict';
function previewUPI(raw){
  const fail=msg=>{throw Error(msg);};
  if(raw.length>4096)fail('Payment link exceeds 4,096 characters. Nothing was checked.');
  if(!/^upi:\/\/pay\?/i.test(raw.trim())||/[\u0000-\u001f\u007f]/.test(raw))fail('Expected a standard upi://pay payment QR or link.');
  const u=new URL(raw.trim()),items={};
  if(raw.includes('#') || /%(?![0-9a-f]{2})/i.test(raw))fail('Unexpected fragment. Request a fresh payment QR.');
  for(const [name,val] of u.searchParams){
    const key=name.toLowerCase();
    if(!/^[a-z0-9_.-]+$/i.test(name))fail('Ambiguous payment field. Ask for a fresh QR.');
    if(!['pa','pn','am','cu','tn'].includes(key)){
      items.extra=true;continue;
    }
    if(Object.hasOwn(items,key)||/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufffd]/u.test(val))fail('Ambiguous payment details. Ask for a new QR.');
    items[key]=val;
  }
  if(!/^[a-z0-9._-]{2,256}@[a-z0-9.-]{2,80}$/i.test(items.pa||''))fail('Missing or unexpected UPI ID format.');
  if(items.cu!==undefined && items.cu!=='INR')fail('Unexpected currency. This preview supports INR only.');
  if(items.am!==undefined && (!/^\d{1,12}(\.\d{1,2})?$/.test(items.am)||Number(items.am)<=0))fail('Unexpected amount. Check directly with the recipient.');
  items.warnings=[];
  if(!items.am)items.warnings.push('Amount is not set. Check what you are being asked to pay.');
  if(!items.pn?.trim())items.warnings.push('The QR does not include a recipient name.');
  if(items.extra)items.warnings.push('This QR contains extra fields that this offline check does not validate.');
  if(/\b(refund|cashback|reward|receive|prize|kyc|otp|pin|urgent|collect|lottery)\b/i.test([items.pn,items.tn].join(' ')))
    items.warnings.push('Check for a misleading request: payment instructions mention a reward, refund, security code or urgency.');
  return items;
}
if(typeof module!=='undefined')module.exports=previewUPI;
if(typeof window!=='undefined')window.SentriLife=(()=>{
  const cap=window.Capacitor;
  const native=window.TGNative.available ?
    (typeof cap.registerPlugin==='function' ? cap.registerPlugin('SentriLife') : cap.Plugins?.SentriLife) : null;
  const $=s=>document.querySelector(s);
  let api,modal,content,timer,due=0,unlocked=false,busy=false,cam,token=0,permission=false;
  const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('sentri.'+k))??d;}catch{return d;}};
  const write=(k,v)=>localStorage.setItem('sentri.'+k,JSON.stringify(v));
  const enabled=()=>read('vault',false),locked=()=>enabled()&&!unlocked;
  function screen(id){
    const sensitive=['report','history'].includes(id);
    if(!sensitive){
      unlocked=false;
      if(enabled()){
        $('#historyList')?.replaceChildren();
        $('#report')?.replaceChildren();
        if($('#lockerN'))$('#lockerN').textContent='';
      }
    }
    if(native)native.secure({on:enabled()&&sensitive}).catch(()=>{});
  }
  async function authenticate(){
    if(!native){api.toast('Device verification requires Sentri on Android.');return false;}
    if(busy)return false;
    busy=true;
    try{await native.unlock();return true;}catch(e){api.toast(e.message);return false;}finally{busy=false;}
  }
  async function access(){
    if(!locked())return true;
    const verified=await authenticate();
    if (!verified || document.hidden) return false;
    unlocked=true;return true;
  }
  const labels={journey:['Journey Guardian','i-pin'],circle:['Family circle','i-phone'],medical:['Medical card','i-shield'],upi:['UPI QR check','i-scan'],vault:['Privacy vault','i-lock']};
  function stopCam(){cam?.getTracks().forEach(t=>t.stop());cam=null;}
  function close(){
    if(!modal?.open)return false;
    stopCam();token++;modal.close();content.replaceChildren();return true;
  }
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
  const btn=(id,title,primary=false)=>'<button type="button" class="btn '+(primary?'pri':'')+'" id="'+id+'">'+title+'</button>';
  const field=(id,label,value='',type='text',max=120)=>'<label class="field"><span>'+label+'</span><input autocomplete="off" type="'+type+'" maxlength="'+max+'" id="'+id+'" value="'+esc(value)+'"></label>';
  function listen(id,fn){
    $('#'+id).onclick=async e=>{
      const b=e.currentTarget;b.disabled=true;$('#lifeError').textContent='';
      try{await fn();}catch(error){if(modal.open)$('#lifeError').textContent=error.message||'Try again.';}
      finally{b.disabled=false;}
    };
  }
  const remaining=()=>Math.ceil((due-Date.now())/1000);
  function tick(){
    const s=remaining(),left=s<=0?'Check in now':Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s';
    document.querySelectorAll('[data-due]').forEach(n=>n.textContent=due?left:'Journey Guardian');
    if($('#countJourney'))$('#countJourney').textContent=left;
    if(due&&s<=0&&!permission&&!document.hidden){permission=true;api.toast('Journey reminder • Time to check in');}
  }
  async function setDue(next){
    if(!native)throw Error('Use the Android app for background reminders.');
    const current=token,tripPanel=$('#beginTrip')||$('#arrived');
    due=(await native.timer({due:next,interval:Math.max(0,next-Date.now())})).due;permission=false;tick();
    if(current!==token||!modal.open||!tripPanel?.isConnected)return false;
    journey();return true;
  }
  async function precision(){
    const label=$('#precisionStatus');
    if(!native||!label)return;
    try {
      const r=await native.precision({});
      if(!label.isConnected)return;
      label.textContent=r.exact?'Precise alarms allowed':'Approximate timing · Android may delay your reminder.';
      $('#alarmAccess').hidden=r.exact;
    }catch{label.textContent='Alarm timing unavailable.';}
  }
  function journey(){
    content.innerHTML='<p>Set a reminder to check in. Only your phone gets the alert. Android can delay it. No one is contacted automatically.</p>'+
      (due?'<h3 id="countJourney"></h3><p>Due '+esc(new Date(due).toLocaleString())+'</p>'+btn('arrived','I arrived · finish',true)+btn('later','Add 10 minutes')+btn('endTrip','Cancel journey'):
      field('tripTime','Journey time in minutes','30','number')+btn('beginTrip','Start journey',true))+btn('shareTrip','Check in with family');
    if(due){
      listen('arrived',async()=>{if(await setDue(0))circle('I arrived safely.');});
      listen('later',()=>setDue(Math.max(due,Date.now())+600000));
      listen('endTrip',()=>setDue(0));
    }else listen('beginTrip',()=>{
      const n=Number($('#tripTime').value);
      if(!Number.isInteger(n)||n<1||n>1440)throw Error('Enter 1 to 1,440 minutes.');
      return setDue(Date.now()+n*60000);
    });
    if(native){
      content.insertAdjacentHTML('beforeend','<p id="precisionStatus" role="status"></p><button class="btn" id="alarmAccess" hidden>Allow precise alarms</button>');
      listen('alarmAccess',()=>native.precision({request:true}));
      precision();
    }
    listen('shareTrip',()=>circle(due?'I’m on my way. Please check on me if you haven’t heard from me by '+new Date(due).toLocaleString()+'.':'I’m on my way.'));
    tick();
  }
  async function circle(message='I’m safe. How are you?'){
    $('#lifeTitle').textContent='Family circle';
    const id=token;
    content.textContent='Opening…';
    let members;
    try{await SentriStorage.personalReady;members=await SentriStorage.privateRead('circle',[]);}
    catch{if(id===token)content.textContent='Could not unlock the circle. Existing data was kept.';return;}
    if(id!==token)return;
    content.innerHTML='<p>Ask before adding someone. Check-ins open a private SMS draft for one person. No background tracking or automatic sending.</p>'+
      (members.length?field('circleMsg','Your check-in',message,'text',320):'')+
      members.map((m,i)=>'<div class="lifeMember"><b>'+esc(m.name)+'</b><small>'+esc(m.phone)+'</small>'+btn('sms'+i,'Draft SMS')+btn('remove'+i,'Remove')+'</div>').join('')+
      field('familyName','Name','','text',36)+field('familyPhone','Mobile number','','tel',20)+
      '<label class="lifeConsent"><input id="consent" type="checkbox"> This person agreed to check-ins.</label>'+btn('addFamily','Add to circle',true);
    members.forEach((m,i)=>{
      listen('sms'+i,()=>{
        const text=$('#circleMsg').value.trim();if(!text)throw Error('Enter a message.');
        if(native)return native.draftCheckIn({phone:m.phone,body:text});
        location.href=window.TGSafety.smsUri([m.phone],text);
      });
      listen('remove'+i,async()=>{await SentriStorage.privateWrite('circle',members.filter((_,j)=>i!==j));if(id===token)circle($('#circleMsg').value);});
    });
    listen('addFamily',async()=>{
      const name=$('#familyName').value.trim(),phone=$('#familyPhone').value.replace(/[ ()-]/g,'');
      if(!name||!/^\+?\d{7,15}$/.test(phone))throw Error('Enter a name and a valid phone number.');
      if(!$('#consent').checked)throw Error('Confirm their permission first.');
      if(members.some(m=>m.phone===phone))throw Error('Already in your circle.');
      await SentriStorage.privateWrite('circle',[...members,{name,phone}]);if(id===token)circle($('#circleMsg')?.value||message);
    });
  }
  async function medical(edit=false){
    const id=token;
    content.textContent='Opening…';
    let data;
    try{await SentriStorage.personalReady;data=await SentriStorage.privateRead('medical',null);}
    catch{if(id===token)content.textContent='Could not open the medical card. Existing data was kept.';return;}
    if(id!==token)return;
    const keys=['Name','Blood group','Allergies','Conditions','Medicines','Emergency contact'];
    content.innerHTML='<p>Stored on this phone. Anyone who can open Sentri can view this card. It is not on the lock screen.</p>';
    if(!data||edit){
      content.innerHTML+=keys.map((key,i)=>field('med'+i,key,data?.[i])).join('')+btn('saveMedical','Save card',true);
      listen('saveMedical',async()=>{
        const values=keys.map((_,i)=>$('#med'+i).value.trim());
        if(!values.some(Boolean))throw Error('Fill in at least one field.');
        await SentriStorage.privateWrite('medical',values);if(id===token)medical();
      });
    }else{
      content.innerHTML+='<div class="medicalCard"><b>EMERGENCY INFORMATION</b>'+keys.map((k,i)=>data[i]?'<small>'+k+'</small><strong>'+esc(data[i])+'</strong>':'').join('')+'</div><p>Self-reported information. Confirm with a healthcare professional.</p>'+btn('editMedical','Edit card')+btn('delMedical','Delete card');
      listen('editMedical',()=>medical(true));listen('delMedical',()=>{if(confirm('Delete this medical card?')){localStorage.removeItem('sentri.medical');medical();}});
    }
  }
  function vault(){
    content.innerHTML='<p>Require a biometric or your Android screen lock when reopening History and saved evidence. The vault locks when you leave the app or return home.</p><p>Live scan results, your medical card and exported files are outside this lock. Android encrypts the saved evidence independently of this screen lock.</p>'+
       btn('lockToggle',enabled()?'Turn off vault lock':'Enable vault lock',true)+btn('openHistory','Open history');
    listen('lockToggle',async()=>{
      const before=token,verified=await authenticate();
      if(token!==before || !modal.open)return;
      if(!verified){ $('#lifeError').textContent='Verification incomplete. Check your Android screen lock.';return;}
      write('vault',!enabled());unlocked=false;api.renderRecent();api.protectSync();screen(document.body.dataset.tab);vault();
      if(enabled()&&document.body.dataset.tab==='history'){close();api.show('home');}
    });
    listen('openHistory',()=>{close();api.show('history');});
  }
  function upi(){
    content.innerHTML='<div id="payInputs"><p>Scan a payment QR, choose a screenshot or paste a UPI link. No payment app opens. Nothing is uploaded.</p><video muted playsinline hidden id="payCam"></video>'+
      btn('scanUPI','Scan QR with camera',true)+'<input hidden id="payFile" type="file" accept="image/*">'+btn('upiImage','Choose QR image')+
      field('upiLink','UPI link','','text',4096)+btn('upiCheck','Preview payment')+'</div><div id="payResult" tabindex="-1" role="status"></div><button class="btn" id="newUPI" hidden>Check another QR or link</button>';
    const result=$('#payResult'),video=$('#payCam');
    // Keep the full pasted value so a trailing field is never silently dropped.
    $('#upiLink').removeAttribute('maxlength');
    $('#upiLink').addEventListener('paste',e=>{
      const value=e.clipboardData?.getData('text/plain');
      if(value && /[\r\n]/.test(value)){
        e.preventDefault();$('#upiLink').value='';reset();
        result.textContent='Paste a single uninterrupted UPI link.';
      }
    });
    let run=0;
    const reset=()=>{run++;stopCam();video.srcObject=null;video.hidden=true;$('#scanUPI').textContent='Scan QR with camera';result.textContent='';$('#lifeError').textContent='';};
    const inputs=$('#payInputs'),again=$('#newUPI');
    again.onclick=()=>{
      reset();$('#upiLink').value='';again.hidden=true;inputs.hidden=false;
      $('#scanUPI').focus({preventScroll:true});modal.scrollTop=0;
    };
    function preview(value){
      reset();
      try{
        const p=previewUPI(value);
        inputs.hidden=true;again.hidden=false;
        result.innerHTML='<h3>'+(p.warnings.length?'Review this request':'Payment preview')+'</h3>'+
          '<small>Recipient UPI ID</small><strong>'+esc(p.pa)+'</strong>'+
          '<div class="payFacts"><div><small>Amount</small><strong>'+(p.am?'&#8377;'+esc(p.am):'Not specified')+'</strong></div>'+
          '<div><small>Name (unverified)</small><strong>'+esc(p.pn||'Missing')+'</strong></div></div>'+
          '<p><b>Paying sends money.</b> Never enter a UPI PIN to receive money.</p>'+
          p.warnings.map(w=>'<p class="payFlag">'+esc(w)+'</p>').join('')+
          (p.tn?'<small>Payment note</small><strong>'+esc(p.tn)+'</strong>':'')+
          '<p>Confirm the ID and amount independently. This offline preview cannot verify ownership or detect all scams.</p>';
      }catch(e){result.textContent=e.message;}
      result.focus({preventScroll:true});modal.scrollTop=inputs.hidden?0:modal.scrollHeight;
    }
    const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
    function decode(source,w,h,limit){
      const k=Math.min(1,limit/Math.max(w,h));c.width=Math.round(w*k);c.height=Math.round(h*k);
      ctx.drawImage(source,0,0,c.width,c.height);
      return window.jsQR(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data;
    }
    listen('upiCheck',()=>preview($('#upiLink').value));
    $('#upiLink').oninput=reset;
    listen('upiImage',()=>{reset();$('#payFile').click();});
    $('#payFile').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      const gen=run;result.textContent='Reading QR on this device...';
      try{
        if(file.size>20*1024*1024)throw Error('Choose a smaller QR image.');
        let raw;
        try{
          const bmp=await createImageBitmap(file);
          try{raw=decode(bmp,bmp.width,bmp.height,1600);}finally{bmp.close();}
        }catch{
          const url=URL.createObjectURL(file);
          try{
            const img=new Image();img.src=url;await img.decode();
            raw=decode(img,img.naturalWidth,img.naturalHeight,1600);
          }finally{URL.revokeObjectURL(url);}
        }
        if(gen!==run||!result.isConnected)return;
        if(raw)preview(raw);else result.textContent='No readable QR. Try a closer, sharper image.';
      }catch{if(gen===run&&result.isConnected)result.textContent=file.size>20*1024*1024?'Choose an image under 20 MB.':'Cannot read this image. Try a screenshot or paste the UPI link.';}
      finally{
        if(e.target.files[0]===file)e.target.value='';
        if(gen===run&&result.isConnected)modal.scrollTop=modal.scrollHeight;
      }
    };
    listen('scanUPI',async()=>{
      if(cam){reset();return;}
      reset();const gen=run,id=token;
      const current=()=>gen===run&&id===token&&modal.open&&result.isConnected;
      const failure=e=>{
        if(!current())return;
        reset();result.textContent=window.TGSensors.Camera.cameraMessage(e,window.TGNative.available)+' Choose a QR image or paste the link instead.';
        modal.scrollTop=modal.scrollHeight;
      };
      let stream;
      try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});}
      catch(e){failure(e);return;}
      if(gen!==run||id!==token||!modal.open){stream.getTracks().forEach(t=>t.stop());return;}
      if(document.hidden){stream.getTracks().forEach(t=>t.stop());return;}
      stream.getVideoTracks()[0]?.addEventListener('ended',()=>{
        if(cam===stream&&current())failure({name:'NotReadableError'});
      },{once:true});
      cam=stream;video.srcObject=cam;video.hidden=false;$('#scanUPI').textContent='Stop scanning';
      try{if(!await window.TGSensors.Camera.firstFrame(video,()=>current()&&cam===stream))return;}catch(e){failure(e);return;}
      const poll=()=>{
        if(cam!==stream||!modal.open)return;
        if(video.readyState>=2){
          let value;
          try{value=decode(video,video.videoWidth,video.videoHeight,830);}catch{reset();result.textContent='Camera image unavailable. Choose a QR image or paste the link.';return;}
          if(value){preview(value);return;}
        }
        setTimeout(poll,210);
      };poll();
    });
  }
  function init(callbacks){
    api=callbacks;
    modal=document.createElement('dialog');modal.id='life';
    modal.innerHTML='<button id="lifeClose" class="btn sm">Close</button><div class="eyebrow">Sentri · Safety</div><h2 id="lifeTitle"></h2><section></section><p role="alert" id="lifeError"></p>';
    document.body.append(modal);content=modal.querySelector('section');
    $('#lifeClose').onclick=close;
    modal.oncancel=e=>{e.preventDefault();close();};
    const tiles=Object.entries(labels).map(([key,[label,icon]])=>'<button data-life="'+key+'"><svg><use href="#'+icon+'"/></svg><span '+(key==='journey'?'data-due':'')+'>'+label+'</span></button>').join('');
    $('#lifeHome').innerHTML=$('#lifeTools').innerHTML=tiles;
    document.querySelectorAll('[data-life]').forEach(b=>b.onclick=()=>{
      const key=b.dataset.life;
      $('#lifeTitle').textContent=labels[key][0];$('#lifeError').textContent='';
      ({journey,circle,medical,upi,vault})[key]();modal.showModal();modal.scrollTop=0;
    });
    if(native?.addListener)native.addListener('reminder',r=>{
      due=r.due;tick();
      const present=()=>{
        if(document.hidden){document.addEventListener('visibilitychange',present,{once:true});return;}
        if(!due || due!==r.due)return;
        // Leave current scans, emergency tools and unsaved edits in place.
        if(modal.open||document.querySelector('dialog[open],.sheet-modal:not([hidden])')||
           !['home','tools','history','settings'].includes(document.body.dataset.tab)){
          api.toast('Journey reminder • Open Journey Guardian to check in.');return;
        }
        $('#lifeHome [data-life="journey"]').click();
      };
      present();
    });
    if(native)native.timer({}).then(r=>{due=r.due;tick();if(modal.open && due && $('#tripTime'))journey();}).catch(()=>{});
    timer=setInterval(tick,1000);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){
        if(cam)close();
        if(enabled()){
          unlocked=false;
          if(['history','report'].includes(document.body.dataset.tab)){close();api.show('home');}
        }
      }else {tick();precision();}
    });
  }
  return {init,screen,enabled,locked,access,close};
})();

