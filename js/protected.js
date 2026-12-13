/* Record encryption for the Android build. Binary photo bytes follow a length-prefixed
 * UTF-8 JSON header. The store and record ID are authenticated as additional data. */
window.SentriStorage=(()=>{
  const native=window.TGNative.available;
  const plugin=native?(window.Capacitor.registerPlugin?.('SentriLife')||window.Capacitor.Plugins.SentriLife):null;
  let keyPromise,tail=Promise.resolve();
  const utf=new TextEncoder(),text=new TextDecoder();
  const keyField=store=>store==='recordings'?'name':'id';
  function key(){
    if(!keyPromise)keyPromise=plugin.storageKey().then(async result=>{
      const raw=Uint8Array.from(atob(result.value),x=>x.charCodeAt(0));
      try{return await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
      finally{raw.fill(0);}
    }).catch(e=>{keyPromise=null;throw e;});
    return keyPromise;
  }
  function queue(fn){
    const r=tail.then(fn);tail=r.catch(()=>{});return r;
  }
  const params=(store,id,iv)=>({name:'AES-GCM',iv,additionalData:utf.encode(JSON.stringify([1,store,id]))});
  async function seal(store,record){
    if(!native)return record;
    const field=keyField(store),id=record[field],{blob,...rest}=record;
    const head=utf.encode(JSON.stringify([rest,blob?.type||'']));
    const bytes=new Uint8Array(4+head.length+(blob?.size||0));
    new DataView(bytes.buffer).setUint32(0,head.length);
    bytes.set(head,4);
    if(blob)bytes.set(new Uint8Array(await blob.arrayBuffer()),4+head.length);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    try{return {[field]:id,enc:1,iv,data:await crypto.subtle.encrypt(params(store,id,iv),await key(),bytes)};}
    finally{bytes.fill(0);}
  }
  async function unseal(store,row){
    if(!row.enc)return row;
    const k=await key();
    const bytes=await crypto.subtle.decrypt(params(store,row[keyField(store)],row.iv),k,row.data);
    const len=new DataView(bytes).getUint32(0);
    const [record,mime]=JSON.parse(text.decode(new Uint8Array(bytes,4,len)));
    if(bytes.byteLength>4+len)record.blob=new Blob([new Uint8Array(bytes,4+len)],{type:mime});
    return record;
  }
  let problem=false;
  function warn(){
    problem=true;
    const label=document.querySelector('#storageState');
    if(label)label.textContent='Some saved data could not be protected or read. Keep the app installed and retry.';
    const banner=document.querySelector('#storageWarning');
    if(banner)banner.hidden=false;
  }
  // Writes are serialized with migration. Never overwrite a row that cannot be decrypted.
  function attach(db){
    const read=(s,id)=>db.run('readonly',o=>o.get(id),s);
    const save=async(s,r)=>{const row=await seal(s,r);await db.run('readwrite',o=>o.put(row),s);};
    const update=(s,r)=>queue(()=>save(s,r)).then(()=>true,()=>{warn();return false;});
    const remove=(s,id)=>queue(()=>db.run('readwrite',o=>o.delete(id),s));
    const all=s=>queue(async()=>{
      const records=await db.run('readonly',o=>o.getAll(),s),out=[];
      for(const row of records)try{out.push(await unseal(s,row));}catch{warn();}
      return out;
    }).catch(()=>{warn();return [];});
    db.put=rec=>update('evidence',rec);
    db.putScan=rec=>update('scans',rec);
    db.putRec=rec=>update('recordings',rec);
    db.all=()=>all('evidence');
    db.allRecs=()=>all('recordings');
    db.allScans=async()=>(await all('scans')).sort((a,b)=>b.time.localeCompare(a.time));
    db.del=id=>remove('evidence',id);
    db.delScan=id=>remove('scans',id);
    db.updateSignal=(id,sig)=>queue(async()=>{
      const row=await read('evidence',id);
      if(row)await save('evidence',{...await unseal('evidence',row),sig});
    });
    db.note=(id,note)=>queue(async()=>{
      const row=await read('evidence',id);
      if(!row)throw Error('Photo removed');
      const rec=await unseal('evidence',row);
      await save('evidence',{...rec,note});
    });
    if(native)queue(async()=>{
      await key();
      for(const store of ['evidence','scans','recordings']){
        const ids=await db.run('readonly',o=>o.getAllKeys(),store);
        for(const id of ids){
          const row=await read(store,id);
          if(row&&!row.enc)await save(store,row);
        }
      }
      if(!problem)document.querySelector('#storageState').textContent='Encrypted on this phone · AES-256-GCM';
    }).catch(warn);
  }
  // Medical and circle records are persisted only after authentication of the new ciphertext.
  async function privateRead(id,d){
    const name='sentri.'+id;
    const value=JSON.parse(localStorage.getItem(name)||'null');
    if(value==null)return d;
    if(!value.enc){
      if(native)await privateWrite(id,value);
      return value;
    }
    const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
    const row=await unseal('personal',{id,enc:1,iv:decode(value.iv),data:decode(value.data)});
    return row.value;
  }
  async function privateWrite(id,value){
    let stored=value;
    if(native){
      const pack=await seal('personal',{id,value});
      await unseal('personal',pack);
      const encode=buf=>btoa(Array.from(new Uint8Array(buf),n=>String.fromCharCode(n)).join(''));
      stored={enc:1,iv:encode(pack.iv),data:encode(pack.data)};
    }
    localStorage.setItem('sentri.'+id,JSON.stringify(stored));
  }
  const personalReady=native?Promise.all(['circle','medical'].map(k=>privateRead(k,null))).catch(warn):Promise.resolve();
  return {attach,personalReady,privateRead,privateWrite};
})();
