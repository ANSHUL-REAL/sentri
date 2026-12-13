'use strict';
function inspectLink(input) {
  if(input.length>8192)return {title:'Address too long',lines:['Limit 8,192 characters. Nothing was checked.']};
  const raw = input.trim();
  const invalid = {title:'Cannot check this address', lines:['Paste one complete web address. Only HTTP and HTTPS links are supported.']};
  if (!raw || /[\s\\\u0000-\u001f\u007f]/u.test(raw)) return invalid;
  const hasScheme=/^https?:\/\//i.test(raw);
  if (!hasScheme && (/^[a-z][\w+.-]*:/i.test(raw) || raw.startsWith('/'))) return invalid;
  let url;
  try { url=new URL(hasScheme?raw:'https://'+raw); } catch {return invalid;}
  const host=url.hostname.replace(/\.$/,'');
  const ip=/^\d+(\.\d+){3}$/.test(host)||host.startsWith('[');
  if(!ip && (!host.includes('.') || host.split('.').some(x=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(x)) || host.length>253))return invalid;
  const flags=[];
  let path=url.pathname;
  try{path=decodeURIComponent(path);}catch{flags.push('Unusual URL encoding. Check the address carefully.');}
  if(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(raw+path))flags.push('Invisible or directional characters can hide part of this address.');
  if(!hasScheme) flags.push('No protocol supplied. HTTPS was assumed for parsing.');
  if(url.protocol==='http:') flags.push('HTTP does not encrypt this connection.');
  if(url.username||url.password||raw.split('://').pop().split(/[/?#]/)[0].includes('@')) flags.push('Text before @ can disguise the destination.');
  if(ip) flags.push('Numeric address instead of a site name.');
  if(host.includes('xn--')) flags.push('Internationalised domain. Compare its spelling carefully.');
  if(/(^|\.)(bit\.ly|t\.co|tinyurl\.com|is\.gd|cutt\.ly|rb\.gy|shorturl\.at|goo\.gl|ow\.ly)$/.test(host))flags.push('Short link. Its final destination is hidden.');
  if(url.port)flags.push('Nonstandard port '+url.port+'.');
  if(host.split('.').length>4) flags.push('Many subdomains. Check the entire host name.');
  const download=/\.(apk|exe|scr|msi|bat|cmd|js|jar|xapk)(?:$|[?#])/i;
  if(download.test(path)||download.test(url.href))flags.push('May download an app or executable.');
  if([...url.searchParams.values()].some(v=>/^(https?:)?\/\//i.test(v)))flags.push('Contains another destination in its parameters.');
  return {title:flags.length?'Review before opening':'No obvious URL warnings',lines:['Host · '+host,...flags,'Offline structure check only. Sentri did not open the link, verify ownership, follow redirects or check live reputation.']};
}
function inspectText(input) {
  if(input.length>8192)return {title:'Message too long',lines:['Check sections of up to 8,192 characters each. Nothing was checked.']};
  const rules=[
    [/\b(?:otp|pin|cvv)\b|(?:^|[^a-z])otp(?=\d)|\b(?:one[\s-]*time|login|verification|security|sign[\s-]*in|authentication)[\s-]*(?:pass(?:word|code)?|code)\b|\bpass[\s-]*(?:word|code)s?\b|पासवर्ड|ओटीपी/i,'Mentions codes or credentials. Never send them to the sender.'],
    [/\b(?:urgent(?:ly)?|immediately|expir(?:e[sd]?|ing|y)|suspend(?:ed)?|suspension|blocked|arrest(?:ed)?|disconnect(?:ed|ion)?)\b|तुरंत|बंद हो/i,'Pressure or threats. Pause and verify independently.'],
    [/kyc|pan card|aadhaar|केवाईसी/i,'Identity verification. Use the official app directly.'],
    [/prize|lottery|reward|cashback|refund|इनाम|लॉटरी/i,'Money or prize offer. Verify it before responding.'],
    [/\b(?:install|reinstall)\b|\.apk|screen shar|remote access|anydesk/i,'App installation or screen access request.'],
    [/upi:|pay now|transfer money|processing fee|भुगतान/i,'Payment request. Confirm the recipient independently.']
  ];
  const lines=rules.filter(([r])=>r.test(input)).map(([,s])=>s);
  const links=input.match(/https?:\/\/[^\s]+/gi)||[];
  if(links.length) lines.push('Web links found · '+links.length+'. Check each address separately.');
  return {title:lines.length?'Review these clues':'No matching phrases',lines:[...lines,'Offline keyword check in English and some Hindi. It can miss scams or flag legitimate messages.']};
}
if(typeof module!=='undefined')module.exports={inspectLink,inspectText};
if(typeof document!=='undefined') {
 const modal=document.createElement('dialog');
 modal.id='inspect';
 modal.innerHTML='<button class="btn sm" id="inspectClose">Close</button><div class="eyebrow">Offline check</div><h2></h2><p></p><textarea autocomplete="off" spellcheck="false" aria-label="Input to check"></textarea><button id="evaluateInput" class="btn pri"></button><section aria-live="polite" aria-atomic="true" tabindex="-1"></section><button class="btn" hidden id="editCheck">Edit and recheck</button>';
 document.body.append(modal);
 const q=s=>modal.querySelector(s),box=q('textarea'),action=q('#evaluateInput'),result=q('section');
 const edit=q('#editCheck'),intro=q('p');
 let mode,serial=0;
 function inputView(){
   result.replaceChildren();edit.hidden=true;
   intro.hidden=action.hidden=false;box.hidden=mode==='apk';modal.scrollTop=0;
 }
 edit.onclick=()=>{inputView();box.focus();};
 const show=({title,lines})=>{
   result.replaceChildren();
   [title,...lines].forEach((line,i)=>{const el=document.createElement(i?'p':'h3');el.textContent=line;result.append(el);});
   if(mode!=='apk'){
     box.hidden=intro.hidden=action.hidden=true;edit.hidden=false;
     result.dataset.tone=title.startsWith('No ')?'neutral':'review';
     result.focus({preventScroll:true});modal.scrollTop=0;
   }
 };
 q('#inspectClose').onclick=()=>modal.close();
 modal.onclose=()=>{serial++;box.value='';inputView();};
 box.oninput=()=>result.replaceChildren();
 document.querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>{
   mode=b.dataset.inspect;
   const [h,p,label]={link:['Check a link','Paste an address to reveal its host and warning signs. Nothing is opened or uploaded.','Check link'],text:['Scam message check','Paste a suspicious message. Remove passwords and personal codes first. Text stays on this device.','Check message'],apk:['Check an APK','Select a local Android package up to 256 MB. Sentri checks it without installing or uploading it.','Choose APK']}[mode];
   inputView();delete result.dataset.tone;q('h2').textContent=h;intro.textContent=p;
   box.hidden=mode==='apk';box.placeholder=mode==='link'?'https://example.com':'Paste message here';
   action.disabled=false;action.textContent=label;modal.showModal();
 });
 action.onclick=async()=>{
   if(mode!=='apk'){
     if(!box.value.trim()){result.textContent=mode==="link"?"Enter a web address first.":"Enter a message first.";box.focus();return;}
     show(mode==='link'?inspectLink(box.value):inspectText(box.value));return;
   }
   const id=++serial;
   action.disabled=true;result.textContent='Waiting for the file…';
   try{
     const r=await window.TGGuard.inspectFile();
     if(id!==serial)return;
     if(r.cancelled){result.replaceChildren();return;}
     const sensitive=r.permissions.filter(x=>/^android\.permission\.(CAMERA|RECORD_AUDIO|.*LOCATION|.*SMS|.*CONTACTS|.*CALL_LOG|SYSTEM_ALERT_WINDOW|REQUEST_INSTALL_PACKAGES|MANAGE_EXTERNAL_STORAGE|READ_PHONE_STATE|QUERY_ALL_PACKAGES)$/.test(x));
     show({title:r.match?'Monitoring list match':!r.certs.length?'Signer unavailable':sensitive.length?'Review requested access':'No listed indicators found',
       lines:[r.pkg+' · '+(r.version||'unknown version'),r.match?'Echap list · '+r.match.name+' by '+r.match.match:'No match on the bundled Echap list.',
       'Sensitive permissions requested · '+(sensitive.map(x=>x.slice(19).replaceAll('_',' ')).join(', ')||'None on this checklist'),
       'File SHA-256 · '+r.hash,'Compare this hash with one published by the developer. Permissions are requests. This check does not analyse app behaviour or prove safety.']});
   }catch(e){if(id===serial)result.textContent=window.TGNative.available?e.message:'APK inspection requires Sentri for Android.';}
   finally{if(id===serial)action.disabled=false;}
 };
}
