  // ---------- PEPMAS.EXE: the welcome window during Pepmas (the scene itself: /pepmas/scene.js, shared with /pepmas) ----------
  var pmSceneP = null;
  function loadPepmasScene() {
    if (window.PepmasScene) return Promise.resolve(window.PepmasScene);
    if (!pmSceneP) pmSceneP = new Promise(function (res, rej) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'pepmas/scene.css?v=20261227fuse'; document.head.appendChild(css);
      var sc = document.createElement('script'); sc.src = BASE + 'pepmas/scene.js?v=20261230nye'; sc.onload = function () { res(window.PepmasScene); }; sc.onerror = function () { pmSceneP = null; rej(new Error('scene')); }; document.head.appendChild(sc);
    });
    return pmSceneP;
  }
  // the last call for the free ebooks (Scrypt Family Giveaway; games.scrypt_settings closes it 26 Dec 04:00 UTC). The words
  // follow the clock: days left, then "Last day", then nothing
  function bookBar() {
    var left = Date.UTC(2026, 11, 26, 4) - Date.now(); if (left <= 0) return '';
    var d = Math.floor(left / 86400000), h = Math.floor(left / 3600000);
    return '<div class="pmx-bar pmx-book pms"><img src="img/dogecoin-tricks.jpg" alt="Cover of Dogecoin Tricks" width="40" height="60"><p><b>' + (d < 1 ? 'Last day to win a free ebook!' : 'Last call: win a free ebook!') +
      '<em>⏳ ' + (d >= 2 ? d + ' days left' : d === 1 ? '1 day left' : h >= 1 ? h + ' h left' : 'minutes left') + '</em></b><i>Dogecoin Tricks</i> by chromatic, 16 copies. Answer one question, sign up, done.</p>' +
      '<a class="pms-btn is-hot" href="' + SCRYPT_URL + '#enter" target="_blank" rel="noopener">Enter the draw ↗</a></div>';
  }
  function pepmasApp() {
    try { localStorage.setItem('pondos-pepmas26', '1'); } catch (e) {}
    var again = false; try { again = localStorage.getItem(WEL_KEY) === 'always'; } catch (e) {}
    return openApp('welcome', 'PEPMAS.EXE', 'pep-logo', function (A) {
      A.host.classList.add('pmx-win');
      // on a computer the whole window sits above the taskbar, with no scroll bar for a few pixels: it moves up,
      // and if the screen is still too short its content is drawn a little smaller (owner, 2026-12-06)
      var fitPm = function () {
        var host = A.host;
        if (!host.isConnected || innerWidth <= 760 || host.classList.contains('is-max') || host.classList.contains('is-sized')) return;
        var barEl = document.querySelector('header.top .bar'), floor = barEl ? barEl.getBoundingClientRect().top : innerHeight - 40;
        var room = floor - 8;
        A.body.style.zoom = '';
        host.style.overflow = 'hidden'; host.style.maxHeight = 'none';
        var h = host.offsetHeight;
        if (h > room) { A.body.style.zoom = String(Math.max(0.6, Math.floor((room - 34) / (h - 34) * 1000) / 1000)); h = host.offsetHeight; }
        if (h > room) { host.style.overflow = ''; host.style.maxHeight = room + 'px'; h = room; }
        var t = Math.max(4, Math.min(parseFloat(host.style.top) || 50, floor - 4 - h));
        host.style.top = t + 'px'; host.style.setProperty('--app-top', t + 'px');
      };
      addEventListener('resize', fitPm);
      A.body.innerHTML = '<div class="pmx-host"><p class="pmx-load">' + (NYE ? '🎆 Lighting the fuse…' : '❄ Warming up the cocoa…') + '</p></div>' +
        '<div class="pmx-bar pmx-guide pms"><img src="img/gm-041.webp" alt="Pepe waving hello" width="96" height="64"><p><b>First time here?</b>The Great Book of Pond Awareness explains (almost) everything. Games, free PEP, every odd little icon.</p><button type="button" class="pms-btn is-hot" data-w="guide">📖 Open the book</button></div>' +
        bookBar() +
        '<div class="pmx-foot pms"><label><input type="checkbox"' + (again ? ' checked' : '') + '> Show at every visit</label>' +
        '<span><a class="pms-btn" href="' + BASE + 'pepmas/" target="_blank" rel="noopener">📊 Every payout</a><button type="button" class="pms-btn" data-w="pep">🐸 What is PEP?</button><button type="button" class="pms-btn" data-w="x">✕ Close</button></span></div>';
      loadPepmasScene().then(function (P) {
        if (!A.host.isConnected) return;
        var m = P.mount(A.body.querySelector('.pmx-host'), { join: function () { A.close(); lanParty(); } });
        A.stop = m.stop;
        var calS = A.body.querySelector('.pms-cal');
        A.body.querySelectorAll('.pmx-guide, .pmx-book').forEach(function (b) { if (calS) calS.parentNode.insertBefore(b, calS); });
        fitPm();
        if (window.ResizeObserver) { var ro = new ResizeObserver(function () { requestAnimationFrame(fitPm); }); ro.observe(A.body.querySelector('.pmx-host')); var st0 = A.stop; A.stop = function () { ro.disconnect(); if (st0) st0(); }; }
        pepmasStats().then(function (d) { m.stats(d); }, function () {});
      }, function () { A.body.querySelector('.pmx-load').textContent = 'The snow is late. Close this and open LAN Party for today\'s drop.'; });
      A.body.querySelector('.pmx-foot').addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var w = b.getAttribute('data-w');
        A.close(); if (w === 'pep') location.href = 'which-pepecoin.html';
      });
      A.body.querySelector('.pmx-guide [data-w="guide"]').addEventListener('click', function () { guideApp(); });
      A.body.querySelector('.pmx-foot input').addEventListener('change', function (e) { try { localStorage.setItem(WEL_KEY, e.target.checked ? 'always' : 'seen'); } catch (err) {} });
    }, 700);
  }
  // first visit to the desktop: a short pause after the boot so the desktop is there first
  if (PAGE === 'index' && mainEl && !location.hash && PEPMAS_ON) {
    var pmNow = false;
    try { pmNow = !localStorage.getItem('pondos-pepmas26') || localStorage.getItem(WEL_KEY) === 'always'; if (!localStorage.getItem(WEL_KEY)) localStorage.setItem(WEL_KEY, 'seen'); } catch (e) {}
    if (pmNow) { bootWin = true; setTimeout(function () { if (!apps.welcome) pepmasApp(); }, 1200); }
  } else if (PAGE === 'index' && mainEl && !location.hash) {
    var welNow = false;
    try {
      var wv = localStorage.getItem(WEL_KEY);
      if (wv === 'always') welNow = true;
      else if (!wv) {
        var known = false;
        for (var wi = 0; wi < localStorage.length; wi++) if (/^(pondos-|pepgry|phw-|pk-|wp-|sp-)/.test(localStorage.key(wi) || '')) { known = true; break; }
        if (known) localStorage.setItem(WEL_KEY, 'seen'); else welNow = true;
      }
    } catch (e) {}
    if (welNow) { bootWin = true; setTimeout(function () { if (!apps.welcome) welcomeApp(); }, 1200); }
  }
  // "Show tips when PondOS starts" (off unless the fren ticks it): instead of any start-up balloon
  if (PAGE === 'index' && mainEl && !location.hash && !bootWin && tipStore(TIP_START) === '1') { bootWin = true; setTimeout(function () { if (!apps.tips) tipsApp(); }, 1500); }
  function openFromNote(url) {
    var h = '';
    try { h = new URL(url, location.href).hash; } catch (e) { return; }
    var m;
    if (h === '#lan') lanParty();
    else if ((m = /^#gazette(?:=([0-9]{1,4}))?$/.exec(h))) frogMail(m[1] ? 'gz' + m[1] : 'gz');
    else if ((m = /^#pondvote(?:=([0-9]{1,6}|arcade))?$/.exec(h))) frogMail('votes' + (m[1] ? '=' + m[1] : ''));
    else if ((m = /^#lilies(?:=([0-9a-f-]{36}))?$/i.exec(h))) liliesApp(m[1]);
    else if ((m = /^#curling(?:=([0-9a-f-]{36}))?$/i.exec(h))) curlingApp(m[1]);
    else if ((m = /^#golf(?:=([0-9a-f-]{36}))?$/i.exec(h))) golfApp(m[1]);
    else if (h === '#king') pondKingApp();
    else if (h === '#notify') notifyApp();
  }
  // /meme/#lanpoll (the Vote button on /pepmas): LAN Party with the Pepmas Eve poll unfolded
  if (PAGE === 'index' && mainEl && location.hash === '#lanpoll') setTimeout(pePollOpen, 0);
  if (mainEl && 'serviceWorker' in navigator) {
    if (PAGE === 'index' && (location.hash === '#lan' || location.hash === '#notify')) setTimeout(function () { openFromNote(location.hash); }, 0);
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.type === 'pondos-open' && typeof e.data.url === 'string') openFromNote(e.data.url);
    });
    navigator.serviceWorker.getRegistration('./').then(function (r) {
      if (!r) return;
      // PondOS is open: the number on the app icon goes back to 0
      var clear = function () { if (!document.hidden && r.active) r.active.postMessage({ type: 'clear' }); };
      clear(); document.addEventListener('visibilitychange', clear);
      withNotify(function (N, env) { N.sync(env); window.addEventListener('pondos:auth-changed', function () { N.sync(env); }); }).catch(function () {});
    }).catch(function () {});
    // the installed app (home screen icon), first start: one hint where the switch is
    var standaloneNow = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (standaloneNow && 'PushManager' in window) {
      var hinted = '1'; try { hinted = localStorage.getItem('pondos-push-hint'); localStorage.setItem('pondos-push-hint', '1'); } catch (e) {}
      if (!hinted && !(window.Notification && Notification.permission !== 'default')) setTimeout(function () { autoNotice(0, function () {
        var b = balloon('Notifications', 'Want a ping for mentions, new Gazette issues and challenges? Tap here, or Start > Notifications. Off any time.', 'alarm-still');
        b.style.cursor = 'pointer';
        b.addEventListener('click', function (ev) { if (!ev.target.closest('button')) notifyApp(); });
      }); }, 4000);
    }
  }


  /* ---------------------------------------------------------------- Frog Year's Eve (owner 2026-12-12)
     27 Dec - 1 Jan: a countdown in the tray, a little confetti on the first visit and fireworks on the desktop at
     midnight (behind the windows). ?season=nye previews it; ?fireworks=1 shows the fireworks now. */
  function seasonCanvas(cls) {
    var c = el('canvas', { class: 'season-canvas ' + cls, 'aria-hidden': 'true' });
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(window.innerWidth * dpr); c.height = Math.round(window.innerHeight * dpr);
    document.body.appendChild(c);
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    return { c: c, x: x, w: window.innerWidth, h: window.innerHeight };
  }
  function confetti() {
    if (REDUCE || !document.body) return;
    var C = seasonCanvas('over'), cols = ['#ffd54a', '#f4f1e6', '#ffb52e', '#6fdc7f', '#cfd8e3'], P = [];
    for (var i = 0; i < 140; i++) P.push({ x: Math.random() * C.w, y: -20 - Math.random() * C.h * 0.6, vy: 2 + Math.random() * 3, vx: -1 + Math.random() * 2,
      r: Math.random() * 6.28, vr: -0.2 + Math.random() * 0.4, s: 5 + Math.random() * 6, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function step(t) {
      var k = (t - t0) / 3800; C.x.clearRect(0, 0, C.w, C.h);
      if (k >= 1) { C.c.remove(); return; }
      C.x.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      P.forEach(function (p) {
        p.x += p.vx + Math.sin(p.y / 40); p.y += p.vy; p.r += p.vr;
        C.x.save(); C.x.translate(p.x, p.y); C.x.rotate(p.r); C.x.fillStyle = p.c; C.x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); C.x.restore();
      });
      requestAnimationFrame(step);
    })(t0);
  }
  var fwOn = false;
  function fireworks(ms) {
    if (fwOn || !document.body) return; fwOn = true;
    var C = seasonCanvas('behind'), R = [], S = [], cols = ['#ffd54a', '#ff6b6b', '#6fdc7f', '#7cc4ff', '#f4f1e6', '#ff9ff3'], end = performance.now() + ms, next = 0;
    (function step(t) {
      C.x.globalCompositeOperation = 'destination-out'; C.x.fillStyle = 'rgba(0,0,0,0.22)'; C.x.fillRect(0, 0, C.w, C.h);
      C.x.globalCompositeOperation = 'lighter';
      if (t < end && t > next) { next = t + (REDUCE ? 1400 : 380 + Math.random() * 520);
        R.push({ x: C.w * (0.15 + Math.random() * 0.7), y: C.h - 40, vy: -(7 + Math.random() * 3.5), top: C.h * (0.12 + Math.random() * 0.35), c: cols[Math.floor(Math.random() * cols.length)] }); }
      R = R.filter(function (r) {
        r.y += r.vy; C.x.fillStyle = r.c; C.x.fillRect(r.x - 1, r.y, 2, 6);
        if (r.y > r.top) return true;
        for (var i = 0; i < 110; i++) { var a = Math.random() * 6.283, v = 1.5 + Math.random() * 6.5; S.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: r.c }); }
        return false;
      });
      S = S.filter(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.985; p.l -= 0.012;
        C.x.globalAlpha = Math.max(p.l, 0); C.x.fillStyle = p.c; C.x.fillRect(p.x, p.y, 2.6, 2.6);
        return p.l > 0;
      });
      C.x.globalAlpha = 1;
      if (t < end || R.length || S.length) requestAnimationFrame(step); else { C.c.remove(); fwOn = false; }
    })(performance.now());
  }
  // Midnight.exe | one transparent, low-resolution layer over the live desktop.
  var midnightPlaying = false;
  function rocketUp(done) {
    if (midnightPlaying) return;
    var origin, rank = -1;
    document.querySelectorAll('.nf-rocket').forEach(function (r) {
      var b = r.getBoundingClientRect(), x = b.left+b.width/2, y = b.top+b.height/2;
      if (!b.width || x<0 || y<0 || x>=innerWidth || y>=innerHeight || getComputedStyle(r).visibility==='hidden') return;
      var score = r.closest('.lan-drop') ? 2 : 1;
      if(score>rank) { origin=[x/innerWidth,y/innerHeight]; rank=score; }
    });
    root.classList.add('nye-lit');
    if (REDUCE) { done(); return; }
    var c=document.createElement('canvas'), g=c.getContext('2d');
    if (!g) { done(); return; }
    midnightPlaying=true;
    root.classList.add('nye-show');   // notices wait until the show is over, they covered the party frog on a phone (nye.css)
    c.className='season-canvas over';
    c.setAttribute('aria-hidden','true');
    c.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9500;image-rendering:pixelated';
    document.body.appendChild(c);
    var W,H,X,Y,water,pi=Math.PI, sin=Math.sin,cos=Math.cos,round=Math.round;
    var ink='#100b28',white='#ffffed',gold='#ffd543',mint='#70ffb3',pink='#ff629f',blue='#71ddff';
    var colors=[gold,pink,mint,blue,'#ba91ff',white];
    function resize(){
      var scale=Math.min(innerWidth,innerHeight)/256;
      W=c.width=round(innerWidth/scale); H=c.height=round(innerHeight/scale);
      X=round(W/2); Y=round(H*.39); water=round(H*.81);
      g.imageSmoothingEnabled=false;
    }
    resize();
    function box(x,y,w,h,col){g.fillStyle=col;g.fillRect(round(x),round(y),round(w),round(h));}
    function rand(n){var a=sin(n*78.233+37.1)*4358.5453;return a-Math.floor(a);}
    function clamp(x){return Math.max(0,Math.min(1,x));}
    function star(x,y,r,col){box(x-r,y,r*2+1,1,col);box(x,y-r,1,r*2+1,col);box(x,y,1,1,white);}
    function sky(t){
      var bands=['#080720','#100e32','#1c1347','#321d63','#532982','#834198','#c85890','#ff9874'];
      for(var i=0;i<8;i++){
        var y=water*Math.sqrt(i/8),h=water*Math.sqrt((i+1)/8)-y;
        box(0,y,W,h+2,bands[i]);
        if(i)for(var j=0;j<W;j+=4)box(j,y-1,2,1,bands[i]);
      }
      for(i=0;i<W*H/1150;i++){
        var a=rand(i)*W,b=rand(i+500)*water*.82;
        if(sin(i+3*t)>.96)star(a,b,1,white);else box(a,b,1,1,i%3?'#9282cc':white);
      }
      // Distant towers, aerials and lit apartment windows.
      for(i=0;i<W;i+=9){
        h=5+Math.floor(rand(i)*19);
        box(i,water-h,10,h,ink);
        if(h>20){box(i+4,water-h-7,1,8,ink);box(i+4,water-h-7,1,1,pink);}
        for(j=3;j<h;j+=4)for(var k=1;k<8;k+=3)
          if(rand(i*81+j*5+k)>.55)box(i+k,water-j,1,2,j%3?gold:'#9874ec');
      }
      box(0,water,W,H-water,'#141236');
      for(i=0;i<260;i++)box(rand(i)*W+sin(t*2+i)*3,water+rand(i+300)*(H-water),2+rand(i+9)*12,1,i%3?'#332561':'#594293');
      for(i=0;i<5;i++){
        var x=i%2?W-10-i*7:6+i*7;
        box(x,H-28-i*3,2,40,ink);box(x-1,H-35-i*3,4,10,ink);
        box(x,H-34-i*3,1,6,'#995382');
      }
    }
    function burst(t,x,y,r,col,n){
      if(t<-.54||t>2.12)return;
      if(t<0){for(var j=0;j<12;j++)box(x+sin(j*.25)*2,y+(water-y)*Math.pow(-t/.54,1.6)+j*2,2,2,j<3?white:gold);return;}
      var f=1-Math.exp(-2.8*t),alpha=g.globalAlpha;
      for(var i=0;i<n;i++){
        var a=i*2*pi/n, v=r*(i%3===0?.52:.83+rand(i)*.23), p=cos(a)*v,q=sin(a)*v;
        var life=clamp((1.45+rand(i+3)*.65-t)*1.6);
        if(!life)continue;
        for(var l=3;l>=0;l--){
          var u=Math.max(0,t-l*.043),d=1-Math.exp(-2.8*u);
          g.globalAlpha=alpha*life*(1-l*.22);
          var dx=x+p*d,dy=y+q*d+13*u*u;
          if(!l&&sin(i+t*12)>.94)star(dx,dy,2,col);
          else box(dx,dy,l?1:2,l?1:2,!l&&i%4===0?white:col);
        }
      }
      for(i=0;i<22;i++){
        g.globalAlpha=alpha*.65*clamp(1.7-t)*rand(i+7);
        box(x+(rand(i)*2-1)*r*f*.65+sin(i+5*t)*5,water+rand(i+22)*(H-water),3+rand(i)*11,1,col);
      }
      g.globalAlpha=alpha;
    }
    function rocket(t){
      var u=clamp((t-.36)/1.86),d=u*u*(3-2*u);
      var x=(origin?origin[0]:.5)*W,y=(origin?origin[1]:.92)*H;
      x+=(X-x)*d+sin(2*pi*u)*17+sin(80*t)*(1-u);
      y+=(H*.75-y)*sin(pi*u)*(1-u)+(Y-y)*d;
      var s=.55+sin(u*pi)*1.23;
      g.save();g.translate(round(x),round(y));g.rotate((1-d)*.68*cos(pi*u*1.6));g.scale(s,s);
      for(var i=0;i<58;i++){
        var z=(rand(i)+t*2)%1;
        box((rand(i+11)-.5)*z*25,12+z*48,2,2,i%2?pink:gold);
      }
      for(i=0;i<14;i++){var w=5-i*.32;box(-w,12+i*(1.3+.32*sin(41*t)),w*2,2,i<5?white:i<10?gold:'#ff6535');}
      box(-7,-6,14,19,ink);box(-6,-6,12,17,'#803bd0');box(-5,-6,3,17,'#bd8aff');
      for(i=0;i<12;i++){
        w=1+Math.floor(i*.78);box(-w,-18+i,w*2,1,ink);box(-w+1,-18+i,(w-1)*2,1,'#ff4979');box(-w+1,-18+i,w-1,1,'#ff9bb2');
      }
      box(-6,-5,12,2,gold);box(-6,7,12,2,gold);
      box(-5,-2,10,8,ink);box(-4,-1,8,6,mint);
      for(i=-3;i<4;i+=4){box(i,-2,3,4,white);box(i+1,-2,2,2,ink);}
      box(-2,3,5,1,ink);box(4,12,2,13,'#b47547');g.restore();
    }
    var glyph={'?':[30,51,3,14,12,0,12],'1':[12,28,12,12,12,12,63],'3':[62,3,3,30,3,3,62],'4':[6,14,30,54,63,6,6],'5':[63,48,48,62,3,3,62],'6':[30,48,48,62,51,51,30],'8':[30,51,51,30,51,51,30],'9':[30,51,51,31,3,3,30],'2':[30,51,3,6,12,24,63],'0':[30,51,55,59,51,51,30],'7':[63,51,6,12,12,12,12]};
    function yearTitle(t){
      var bali=t>=6.5,columns=bali?35:28;
      var s=Math.max(1,Math.min(11,Math.floor((W-30)/columns),Math.floor(H/26)));
      var top=Y-round(3.5*s),left=round(X-columns*s/2);
      var chrome=[white,'#fff797','#ffe145','#ffb614','#ec7614','#ffcb21','#fff891'];
      var label=String(NYE_YEAR)+(bali?'?':'');
      function digits(dx,dy,col){
        for(var i=0;i<label.length;i++)for(var j=0;j<7;j++)for(var k=0;k<6;k++)
          if(glyph[label[i]][j]&(32>>k))box(left+(i*7+k)*s+dx,top+j*s+dy,s,s,col||chrome[j]);
      }
      for(var i=6;i>=0;i--)digits(i,i+2,ink);
      for(i=4;i>=0;i--)digits(i,i,'#9b3b20');
      digits(-1,-1,white);digits(0,0);
      for(i=0;i<4;i++)star(left+(i*7+1)*s,top,round(2+3*Math.max(0,sin(5*t-i))),white);
      function caption(txt,y,color){
        g.font='bold '+Math.min(16,round(W/20))+'px monospace';g.textAlign='center';
        g.lineWidth=4;g.strokeStyle=ink;g.strokeText(txt,X,y);g.fillStyle=color;g.fillText(txt,X,y);
      }
      caption(bali?'B A L I':'HAPPY NEW YEAR',top-12,white);
      if(!bali||t>=8.05)caption(bali?'BALI SOON?':'GG, FRENS!',top+s*7+26,mint);
    }
    function setup(t){
      var x=X-93,y=Y-29;
      box(x+3,y+3,186,58,ink);box(x,y,186,58,white);box(x+1,y+1,184,56,'#bfbfbf');
      box(x+3,y+3,180,13,'#000080');
      g.font='bold 10px sans-serif';g.textAlign='left';g.fillStyle=white;g.fillText('PondOS Setup',x+7,y+13);
      g.fillStyle=ink;g.fillText(t<3.22?'Installing '+NYE_YEAR+'...  99%':'Removing bugs...  1 fly left',x+8,y+30);
      box(x+7,y+36,172,15,white);box(x+7,y+36,171,14,'#555');box(x+8,y+37,170,13,'#ccc');
      for(var i=0;i<21;i++)box(x+9+8*i,y+38,7,11,'#000080');
      if(t>=3.22){
        var fly=Math.min(t,4.43),a=x+174+sin(fly*19)*9,b=y+25+cos(fly*13)*6;
        if(t<=4.43){box(a-3,b-2,7,2,white);box(a-1,b-1,3,4,ink);}
                  if(t>3.76){
            var p=1-clamp((t-3.76)/.67),cx=a-70*p*p,cy=b+(water-b)*p*p;
            if(t>4.43)star(a,b,8,gold);
            for(var j=0;j<12;j++){
              var w=Math.floor(j*.8);
              box(cx,cy+j,w+1,1,ink);
              if(j>2&&j<11)box(cx+1,cy+j,w-1,1,white);
            }
            for(j=0;j<6;j++){
              box(cx+3+Math.floor(j/2),cy+10+j,4,1,ink);
              box(cx+4+Math.floor(j/2),cy+10+j,2,1,white);
            }
          }
        }
      }
    var strip=document.createElement('div');
    strip.setAttribute('aria-hidden','true');
    strip.style.cssText='position:fixed;inset:auto 0 0;z-index:9501;pointer-events:none;display:flex;justify-content:space-between;align-items:flex-end';
    ['avatar-assets/layers/special_party.webp','img/chars/balloons.webp'].forEach(function(url,i){
      var img=document.createElement('img');
      img.alt='';
      img.style.cssText='height:auto;filter:drop-shadow(2px 3px 0 #120b27);width:'+(i?'17vmin;transform:scaleX(-1);margin-right:2vmin':'36vmin;margin-left:-3vmin');
      img.onerror=function(){img.remove();};
      img.src=url;
      strip.appendChild(img);
    });
    document.body.appendChild(strip);
    var start=performance.now(),last=-100;
    function frame(now){
      var t=(now-start)/1000;
      if(t>=10.8){ strip.remove();c.remove();midnightPlaying=false;root.classList.remove('nye-show');done();return; }
      requestAnimationFrame(frame);
      if(now-last<31)return;
      last=now;
      if(Math.abs(W/H-innerWidth/innerHeight)>.01)resize();
      g.clearRect(0,0,W,H);
      var fade=clamp((10.8-t)/1.1);
      g.globalAlpha=clamp((t-.38)*1.25)*fade*.99;
      sky(t);
      g.globalAlpha=fade;
      if(t<2.22)rocket(t);
      if(t>=2.22)burst(t-2.22,X,Y,97,gold,96);
      if(t>2.42&&t<4.67)setup(t);
      for(var i=0;i<12;i++){
        var row=Math.floor(i/2),x=W*(.12+rand(row)*.16);
        burst(t-4.67-row*.84-(i%2)*.13,i%2?W-x:x,H*(.17+.28*rand(i+9)),40+rand(i)*33,colors[(i+2)%6],60);
      }
      if(t>=4.67){
        burst(t-4.67,X,Y,121,mint,100);
        for(i=0;i<110;i++){
          var y=((t-4.67)*(39+rand(i)*47)-rand(i+11)*H+2*H)%(H+10);
          box(W*rand(i+88)+sin(t*4+i)*9,y,2,2+2*sin(t*9+i),colors[i%6]);
        }
        yearTitle(t);
      }
      g.globalAlpha=1;
    }
    frame(start);
  }
  // The last Pepmas drop is closed (1 January, 11:00 UTC): to the new PondOS (docs/meme/2027/, owner, 30 Dec 2026). Nobody loses a game or a
  // half-written message: with something open there is a note instead, and the move comes when the windows are closed.
  var EASY27 = ['lan', 'welcome', 'guide', 'news', 'tips', 'ads', 'hs', 'bulletin', 'tv'];
  function go2027(hash) {
    try { sessionStorage.setItem('pondos-2027', '1'); } catch (e) {}
    var veil = el('div', { 'aria-hidden': 'true' }); veil.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0b1a33;opacity:0;transition:opacity .45s'; document.body.appendChild(veil);
    setTimeout(function () { veil.style.opacity = '1'; }, 20);
    setTimeout(function () { location.replace(location.pathname.replace(/\/meme\/(?:index\.html)?/, '/meme/2027/') + (hash || '')); }, 500);
  }
  function move2027() {   // true = on the way
    if (!window.PondClock27) return false;
    var ids = Object.keys(apps), chat = apps.lan && apps.lan.body && apps.lan.body.querySelector('.lan-form input, .lan-form textarea');
    if (ids.some(function (k) { return EASY27.indexOf(k) < 0 && !apps[k].host.classList.contains('app-gadget'); }) || (chat && chat.value.trim())) return false;
    go2027(apps.lan ? '#lan' : ''); return true;
  }
  function wait2027() {
    if (BOT || !window.PondClock27 || move2027()) return;
    var b = balloon('PondOS 2027 is here! 🎆', 'New desktop, new frens. Finish what you are doing, or click here to go now.', 'pep-logo'); b.classList.add('is-link');
    b.addEventListener('click', function (e) { if (!e.target.closest('button')) go2027(); });
    var t = setInterval(function () { if (move2027()) clearInterval(t); }, 4000);
  }
  // everybody at the same moment, whatever their clock says; a few seconds later, so that the drop is seen closing, and never
  // during the midnight show (in Samoa midnight is that very moment)
  if (!BOT && window.PondClock27 && document.body) (function () {
    var t = setInterval(function () {
      if (Date.now() < window.PondClock27 + 15000 || midnightPlaying) return;
      clearInterval(t); wait2027();
    }, 3000);
  })();
  (function frogYearsEve() {
    if (SEASON !== 'nye' || !document.body) return;
    var now = new Date(), year = now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
    var midnight = new Date(year, 0, 1, 0, 0, 0).getTime();
    var once = false; try { once = sessionStorage.getItem('pondos-confetti') === '1'; sessionStorage.setItem('pondos-confetti', '1'); } catch (e) {}
    if (!once) setTimeout(confetti, 900);
    var tray = document.querySelector('.tray'), clockEl = tray && tray.querySelector('.tray-clock');
    var chip = el('button', { type: 'button', class: 'tray-nye', title: 'Frog Year’s Eve' });
    if (tray) tray.insertBefore(chip, clockEl || null);
    chip.addEventListener('click', function () {
      balloon('Frog Year’s Eve', Date.now() < midnight ? 'Fireworks over the pond at midnight, your time. Leave PondOS open and watch the desktop. 🎆' : 'Happy ' + year + ', frens! 🐸🎆', 'pep-logo');
      if (Date.now() >= midnight) fireworks(20000);
    });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; }, timer = 0;
    var tick = function () {
      clearTimeout(timer);
      var left = midnight - Date.now();
      // the fuse: from 27 December 00:00 to midnight, never quite empty before it is time
      root.style.setProperty('--nye-p', Math.max(0.03, Math.min(0.985, 1 - left / 432e6)).toFixed(4));
      if (left <= 0) {
        chip.innerHTML = '🎆 <span class="lbl">Happy</span> <b>' + year + '</b>';
        if (left <= -60000) root.classList.add('nye-lit');
        var hi = function () { balloon('Happy ' + year + '!', 'The pond says hi to ' + year + '. Happy new year, frens! 🐸🎆', 'pep-logo'); };
        if (left > -60000) rocketUp(function () { fireworks(120000); hi(); });
        else if (left > -1200000) { fireworks(45000); hi(); }
        return;
      }
      var d = Math.floor(left / 86400000), h = Math.floor(left / 3600000) % 24, m = Math.floor(left / 60000) % 60, sec = Math.floor(left / 1000) % 60;
      chip.innerHTML = '🎆 <span class="lbl">' + year + ' in</span> <b>' + (d ? d + 'd ' + pad(h) + 'h' : h ? h + 'h ' + pad(m) + 'm' : pad(m) + ':' + pad(sec)) + '</b>';
      timer = setTimeout(tick, left < 3600000 ? 1000 - (Date.now() % 1000) : 30000);
    };
    tick();
    if (/[?&]fireworks=1\b/.test(location.search)) setTimeout(function () { rocketUp(function () { fireworks(30000); }); }, 2500);
  })();

  window.Meme = { json: json, fmt: fmt, fill: fill, lineChart: lineChart, base: BASE, data: DATA, page: PAGE };
  root.classList.remove('pond-boot');   // boot.js hid the page until the desktop was built
})();
