function wireChallenge({saveOut, toast}) {
  const dialog = document.createElement('dialog');
  dialog.id = 'spot';
  dialog.innerHTML = '<button class="btn sm" id="spotClose">Close</button><div class="eyebrow">Sentri · Practice</div><h2>Spot the cameras</h2><p role="status"></p><canvas width="900" height="900" hidden aria-label="Illustrated gadget wall. Tap the two cameras."></canvas><div class="btns"><button class="btn pri wide" id="spotStart">Start · 15s</button><button class="btn" id="spotShare" hidden>Share puzzle</button><button class="btn wide" id="spotAI" hidden>Scan the reference video</button></div>';
  document.body.append(dialog);
  const get = s => dialog.querySelector(s);
  const start = get('#spotStart'), share = get('#spotShare'), ai = get('#spotAI'), status = get('p');
  const board = get('canvas'), ctx = board.getContext('2d');
  const scene = document.createElement('canvas');
  scene.width = scene.height = 900;
  let timer, deadline, hits, taps, score;
  const targets = [];
  function puzzle() {
    const g = scene.getContext('2d'), dark = '#17191d', light = '#fff6e2';
    const colors = ['#fb5049','#ffcb48','#66c6b6','#f9e6c7','#8ba9e0'];
    const rect = (x,y,w,h,r,col) => {g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();};
    const dot = (x,y,r,col) => {g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
    const rand = n => Math.floor(Math.random()*n);
    targets.length=0;
    const first=rand(15), second=21+rand(15);
    rect(0,0,900,900,0,dark);
    for(let i=0;i<36;i++){
      const x=i%6*150+75,y=Math.floor(i/6)*150+75;
      g.save();g.translate(x,y);g.rotate((rand(7)-3)*.06);
      const col=colors[rand(colors.length)];
      const camera=i===first||i===second;
      if(camera) targets.push([x,y]);
      const type=camera?0:1+rand(5);
      if(type===0){
        rect(-27,-48,54,26,7,col);rect(-55,-34,110,76,13,col);
        dot(0,4,31,dark);dot(0,4,23,light);dot(0,4,17,dark);dot(6,-3,5,light);dot(42,-20,5,dark);
      }else if(type===1){
        rect(-42,-56,84,112,14,col);dot(0,17,30,dark);dot(0,17,18,col);dot(0,-29,13,dark);
      }else if(type===2){
        rect(-51,-50,102,100,18,col);dot(0,0,39,dark);dot(0,0,31,light);
        rect(-4,-24,8,28,3,dark);rect(-4,-4,25,8,3,dark);
      }else if(type===3){
        rect(-55,-36,110,78,11,col);dot(-20,4,25,dark);
        for(let k=-16;k<29;k+=12)rect(14,k,30,6,3,dark);
        rect(-36,-48,72,8,4,col);
      }else if(type===4){
        rect(-34,-58,68,116,14,col);rect(-26,-48,52,78,7,dark);dot(0,43,7,dark);
      }else{
        rect(-53,-45,106,81,12,col);rect(-44,-36,88,52,6,dark);
        dot(-22,-10,14,col);dot(22,-10,14,col);rect(-31,23,62,6,3,dark);
      }
      g.restore();
    }
  }
  document.querySelector('#challenge').onclick = () => {
    clearInterval(timer);
    board.hidden = share.hidden = ai.hidden = true;
    start.hidden = false;
    start.classList.add('wide');
    start.textContent = 'Start · 15s';
    status.textContent = 'Two cameras. Three taps. Find the two camera icons among the gadgets.';
    dialog.showModal();
  };
  get('#spotClose').onclick = () => dialog.close();
  dialog.onclose = () => clearInterval(timer);
  ai.onclick = () => { dialog.close(); document.querySelector('#heroSample').click(); };
  function ring(x,y,color,r=55) {
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 15; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.stroke();
  }
  function tick() {
    const left = Math.max(0,deadline-performance.now());
    if (left && hits.size < 2 && taps < 3) {
      status.textContent = Math.ceil(left/1000)+'s left · '+hits.size+'/2 found · '+(3-taps)+' taps left';
      return;
    }
    clearInterval(timer);
    score = hits.size+'/2 in '+((15000-left)/1000).toFixed(1)+'s';
    status.textContent = score + (hits.size === 2 ? ' · Both spotted!' : ' · Yellow shows what you missed.');
    targets.forEach(([x,y],i) => ring(x,y,hits.has(i) ? '#65ffbd' : '#ffcf38'));
    start.hidden = share.hidden = ai.hidden = false;
    start.classList.remove('wide');
    start.textContent = 'Play again';
  }
  start.onclick = () => {
    puzzle();
    hits = new Set(); taps = 0;
    ctx.drawImage(scene,0,0);
    board.hidden = false;
    start.hidden = share.hidden = ai.hidden = true;
    deadline = performance.now()+15000;
    tick(); timer = setInterval(tick,100);
  };
  board.onclick = e => {
    if (!start.hidden || performance.now() >= deadline) return;
    const rect = board.getBoundingClientRect();
    const x = (e.clientX-rect.left)*900/rect.width, y = (e.clientY-rect.top)*900/rect.height;
    const i = targets.findIndex(([a,b]) => Math.hypot(x-a,y-b)<68);
    if (hits.has(i)) return;
    taps++;
    if (i<0) ring(x,y,'#ff4050',24);
    else { hits.add(i); ring(...targets[i],'#65ffbd'); }
    tick();
  };
  share.onclick = async () => {
    // Only the illustrated puzzle and score are used. Never copy the live preview.
    const card = document.createElement('canvas');
    card.width=1000; card.height=1250;
    const c=card.getContext('2d');
    c.fillStyle='#faf8f5'; c.fillRect(0,0,1000,1250);
    c.fillStyle='#ed3048'; c.font='bold 42px sans-serif'; c.fillText('SENTRI   /   15 SECOND CHALLENGE',50,80);
    c.fillStyle='#111'; c.font='bold 72px sans-serif'; c.fillText('Spot both cameras.',50,178);
    c.drawImage(scene,50,220);
    c.font='bold 46px sans-serif'; c.fillText('I got '+score+'. Your turn!',50,1200);
    try {
      const blob = await new Promise(resolve=>card.toBlob(resolve));
      const name='sentri-challenge.png';
      if (window.TGNative.available) await window.TGNative.share('Sentri challenge','Can you spot both cameras in 15 seconds?', [{blob,name}]);
      else await saveOut(blob,name,'image');
    } catch { status.textContent='Could not share the puzzle. Try again.'; }
  };
}
