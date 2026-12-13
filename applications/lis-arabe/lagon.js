/* One illustrated stage, with a shared horizon and separate moving parts.
   The letter on the sail stays in the font's original coordinates. */
(() => {
  'use strict';
  const sea = `
    <defs>
      <linearGradient id="lag-sky" x2="0" y2="1">
        <stop stop-color="#96d7ef"/><stop offset="1" stop-color="#fff5d8"/>
      </linearGradient>
      <linearGradient id="lag-water" x2="0" y2="1">
        <stop stop-color="#9de4e4"/><stop offset=".24" stop-color="#5ececf"/><stop offset="1" stop-color="#55b5cf"/>
      </linearGradient>
      <pattern id="lag-waves" width="93" height="32" patternUnits="userSpaceOnUse">
        <path d="M5 8h19m4 0h5m21 14h21m3 0h4" stroke="#e1fff4" opacity=".62" stroke-width="2.7"/>
        <path d="M11 17h15m9-14h7m18 25h10" stroke="#339fbd" opacity=".24" stroke-width="3"/>
      </pattern>
      <g id="lag-bloom" stroke="#c37980" stroke-width="1.1" fill="#ffcade">
        <path d="M0-5C-13-16 0-23 0-17C7-21 10-12 5-6C18-14 22-1 16-2C18 6 9 6 6 4C18 12 6 22 5 16C-1 21-1 9 0 7C-6 22-16 12-11 10C-18 6-10 2-6 1C-21 0-16-12-11-9C-10-15-2-9 0-5Z"/>
        <circle r="4" fill="#fff3ac"/>
      </g>
      <g id="lag-spark" fill="#ffffec" stroke="none"><path d="M0-10Q1 0 7 0Q1 1 0 10Q-1 1-7 0Q-1-1 0-10"/></g>
      <g id="lag-cloud" fill="#fffef3">
        <path d="M1 34Q-3 19 13 20C13 8 24 6 32 11C40-9 68-3 69 14Q83 8 89 24Q104 22 102 34Z"/>
        <path d="M7 39h35m7 0h13" stroke="#fffef3" stroke-width="3"/>
      </g>
    </defs>
    <path fill="url(#lag-sky)" d="M0 0H420V180H0Z"/>
    <circle cx="69" cy="68" r="44" fill="#fff2bd" opacity=".56"/>
    <circle cx="69" cy="68" r="34" fill="#ffdf8a" stroke="#fffae6" stroke-width="4"/>
    <g class="lag-clouds">
      <use href="#lag-cloud" transform="translate(-16 60) scale(.92)"/>
      <use href="#lag-cloud" transform="translate(253 20) scale(.65)"/>
      <use href="#lag-cloud" transform="translate(358 45) scale(.9)"/>
    </g>
    <path d="M113 50q6-5 12 2q2-9 11-8m-31 16q5-2 9 2q1-5 6-6m164 25q7-4 12 2q3-9 10-7" fill="none" stroke="#648c9b" stroke-width="2.4"/>
    <path fill="#9ed3cf" d="M0 122Q40 96 87 132Q136 108 193 142Q232 104 302 134Q362 109 420 125V177H0Z"/>
    <path fill="#81bfbc" d="M0 133Q42 105 85 146Q124 132 156 152H0Z"/>
    <path fill="url(#lag-water)" d="M0 150H420V330H0Z"/>
    <path d="M0 151H420" stroke="#eafff6" stroke-width="3"/>
    <g stroke="#79645f" stroke-width="2.3" stroke-linejoin="round">
      <path d="M277 167Q308 147 350 145L420 134V173Q344 180 277 167" fill="#ffe2ab"/>
      <path d="M287 158Q285 144 303 143Q298 131 315 132Q318 117 338 126Q366 120 381 112Q400 92 430 122V155Q344 170 287 158" fill="#85ba90"/>
      <path d="M332 144L342 81H365L375 144Z" fill="#fff9e8"/>
      <path d="M339 97L368 88L370 105L336 116ZM335 130L371 119L373 135L339 145H333Z" fill="#f69789" stroke="none"/>
      <path d="M348 144V130A5 5 0 0 1 358 130V144Z" fill="#816766"/>
      <rect x="342" y="61" width="23" height="22" rx="3" fill="#ffdf8b"/>
      <path d="M353 46V36M335 62Q353 33 372 62Z" fill="#ee8686"/>
      <path d="M348 63V78M359 63V78M336 75V81H372V75" fill="none"/>
      <rect x="333" y="79" width="41" height="6" rx="3" fill="#78a8ac"/>
      <path d="M306 149V132H328V149Z" fill="#fff3cf"/>
      <path d="M300 134L317 119L334 134Z" fill="#fa9a90"/>
      <path d="M315 145V140H320V145Z" fill="#7fb2b7"/>
      <path d="M318 154q4-13 18-7q13-8 22 2q11-12 23-5q0-12 11-14q15-9 32 0v24" fill="#b5d580"/>
      <path d="M398 136l-1-42m0 29l-11-14m12 7l13-16" fill="none" stroke-width="5"/>
      <path d="M388 108Q365 109 375 91Q369 78 383 77Q387 62 400 72Q413 63 419 82Q438 94 418 102Q411 119 388 108" fill="#ffb5c5"/>
      <path d="M0 123Q26 119 27 136Q45 125 55 146Q72 139 78 153L0 155" fill="#9cc98c"/>
      <path d="M-5 148Q11 132 28 148Q40 140 52 151Q68 150 77 161H-5" fill="#bcd98c"/>
    </g>
    <g fill="#fff0eb"><circle cx="385" cy="88" r="4"/><circle cx="400" cy="78" r="3"/><circle cx="408" cy="92" r="4"/><circle cx="392" cy="100" r="3"/></g>
    <path d="M-6 163h84m-61 7h33m232 0q68 11 145 4m-45 6h-46" fill="none" stroke="#fff9d6" stroke-width="3"/>
    <path d="M0 167H420V330H0Z" fill="url(#lag-waves)" class="lag-glints"/>
    <g class="lag-sparks">
      <use href="#lag-spark" x="48" y="198"/><use href="#lag-spark" x="304" y="194"/>
      <use href="#lag-spark" x="243" y="292"/><use href="#lag-spark" x="113" y="267"/>
    </g>
    <g stroke="#417f88" stroke-width="2" fill="#58aca1">
      <path d="M-5 343Q-5 299 6 278Q22 287 13 321Q19 291 38 298Q25 311 26 330M405 333Q385 302 399 291Q411 302 409 318Q413 282 425 280L425 332"/>
    </g>
    <path d="M12 333Q42 293 89 324Q155 311 227 332Q285 318 342 324Q383 304 408 334" fill="#f8dfa9" stroke="#c19779" stroke-width="2"/>
    <g fill="none" stroke="#e9fff8" stroke-width="2"><circle cx="28" cy="273" r="5"/><circle cx="19" cy="257" r="3"/><circle cx="393" cy="275" r="4"/></g>
    <path d="M-10 24Q19 1 62 0M18 10L32 32M440 30L393 2" fill="none" stroke="#976656" stroke-width="6"/>
    <g fill="#93b77f" stroke="#658c72" stroke-width="1.5">
      <path d="M38 12Q58 8 66 25Q40 30 38 12M11 23Q29 36 11 51Q4 38 11 23M394 7Q393 23 370 21Q379 4 394 7"/>
    </g>
    <use href="#lag-bloom" x="12" y="9"/><use href="#lag-bloom" x="36" y="21"/>
    <use href="#lag-bloom" x="62" y="0"/><use href="#lag-bloom" x="395" y="5"/><use href="#lag-bloom" x="418" y="24"/>
  `;
  const bird = `
    <g class="lag-mimi" stroke="#674653" stroke-width="3" stroke-linejoin="round" fill="#fffffa">
      <path d="M75 143Q48 118 46 132Q47 141 56 145Q42 145 52 156Q60 163 82 164Z" fill="#d9e8fb"/>
      <path d="M74 122C50 169 89 187 119 177Q144 172 134 132Z"/>
      <path d="M69 149Q74 171 106 174L127 174Q90 191 69 168Z" fill="#e1edfc" stroke="none"/>
      <g class="lag-head">
        <path d="M69 102Q50 96 53 89Q56 82 71 91Q52 72 66 71Q77 73 83 90"/>
        <path d="M65 113C62 88 90 76 108 79Q107 65 116 71Q124 56 129 72Q145 72 132 87C162 106 149 143 122 149C88 158 62 141 65 113Z"/>
        <path d="M70 111Q76 140 107 141Q130 144 144 124C135 156 78 157 70 123Z" fill="#e1ecff" stroke="none"/>
        <g class="lag-eyes">
          ${[99,134].map(x=>`<g transform="translate(${x} 115)">
            <ellipse rx="7.5" ry="10" fill="#424365" stroke-width="2"/>
            <path d="M-5 3Q0 6 5 2Q3 12-3 7Z" stroke="none" fill="#63c7e4"/>
            <circle cx="-2" cy="-4" r="3" stroke="none"/><circle cx="3" cy="3" r="1.25" stroke="none"/>
            <path d="M-5-7l-4-3" fill="none" stroke-width="2"/>
          </g>`).join('')}
        </g>
        <g fill="#ffb3bc" stroke="none"><ellipse cx="89" cy="126" rx="8" ry="4"/><ellipse cx="139" cy="126" rx="6" ry="3"/></g>
        <path d="M109 122q7-8 15 0q-7 12-15 0Z" fill="#ffc15b" stroke-width="2.2"/>
        <path d="M68 130C40 93 75 58 110 72Q123 76 131 86C92 79 79 100 76 124Z" fill="#77c9ad"/>
        <path d="M67 106Q68 83 96 78" stroke="#baf0d3" stroke-width="4" fill="none"/>
        <path d="M77 91C65 84 73 74 80 82C85 72 96 78 90 87C102 88 97 100 89 96C87 108 76 103 80 95C70 100 67 90 77 91Z" stroke-width="2.1"/>
        <circle cx="83" cy="90" r="4.3" fill="#ffd46a" stroke-width="1.6"/>
      </g>
      <path d="M69 135Q50 121 46 137Q38 155 68 144Q46 164 60 163Q74 163 80 142" fill="#72bfaa"/>
      <path d="M67 129Q89 145 140 137L137 147Q104 163 65 140Z" fill="#77c9ad"/>
      <path class="lag-wing" d="M95 151Q85 146 76 152Q56 164 73 166Q72 175 84 170Q90 177 101 159" fill="#f3f8ff"/>
    </g>`;
  const sail = `
    <path d="M161 175V22" stroke="#674452" stroke-width="10"/>
    <path d="M161 175V22" stroke="#e8aa74" stroke-width="5"/>
    <path class="lag-flag" d="M160 24Q141 16 117 29L130 35L121 46Q138 40 160 45Z" fill="#ed8193" stroke="#834758" stroke-width="2.5"/>
    <circle cx="161" cy="20" r="6" fill="#ffdc79" stroke="#815258" stroke-width="2"/>
    <path d="M167 43Q226 43 272 33Q306 93 280 153Q215 162 166 157Q183 107 167 43Z" fill="#fffdf4" stroke="#785465" stroke-width="3"/>
    <path d="M171 50Q233 50 269 40Q295 92 275 146Q217 155 174 151" fill="none" stroke="#efbda1" stroke-width="2" stroke-dasharray="4 5"/>
    <path d="M169 36L276 25" stroke="#855253" stroke-width="6"/>
    <path d="M182 36v9m78-17v10" stroke="#986458" stroke-width="3"/>
    <path d="M166 64h10m-11 71h10" stroke="#e7b373" stroke-width="5"/>
  `;
  const hull = `
    <g stroke="#704550" stroke-linejoin="round" stroke-width="3">
      <path d="M52 167Q161 181 304 152Q300 191 262 212L99 215Q69 211 52 167" fill="#c67b56"/>
      <path d="M59 171Q170 185 299 159Q289 184 279 190Q168 206 74 197Z" fill="#f4b474" stroke="none"/>
      <path d="M74 198Q190 206 285 187L268 204Q156 220 85 209Z" fill="#da7a75" stroke-width="2"/>
      <path d="M58 185Q154 198 291 174" stroke="#ae6953" stroke-width="2" fill="none"/>
      <path d="M49 161Q172 177 305 146Q315 144 310 158Q186 191 50 174Q42 169 49 161Z" fill="#ffe1a0"/>
      <path d="M60 167Q172 179 301 152" stroke="#fff4cc" stroke-width="3" fill="none"/>
      ${[102,153,204].map((x,i)=>`<g transform="translate(${x} ${190-i*i})"><circle r="9" fill="#ffdd86" stroke-width="2.5"/><circle r="5.3" fill="#43879b" stroke-width="1.8"/><circle cx="-1" cy="-2" r="1.8" fill="#f4ffff" stroke="none"/></g>`).join('')}
      <g transform="translate(253 174) rotate(25)">
        <circle r="15" stroke-width="14" fill="none"/>
        <circle r="15" stroke="#fffdf2" stroke-width="9" fill="none"/>
        <circle r="15" stroke="#ff8383" stroke-width="9" stroke-dasharray="12 11.56" fill="none"/>
      </g>
    </g>
    <path d="M45 215Q67 204 84 210Q98 196 119 211Q145 218 163 208Q184 217 201 209Q220 217 246 206Q260 198 272 205Q284 190 300 202L314 206L270 216L127 222Z" fill="#c4f6e8" stroke="#fffef0" stroke-width="3"/>
    <path d="M92 226h75m14 0h12m44-5h32" stroke="#effff6" stroke-width="3"/>
  `;
  const tackle = `
    <path d="M117 154Q220-7 364 75" stroke="#663f49" stroke-width="7" fill="none"/>
    <path d="M117 154Q220-7 364 75" stroke="#ecad6b" stroke-width="3.5" fill="none"/>
    <path d="M364 75Q362 90 340 90" fill="none" stroke="#69505c" stroke-width="2.4"/>
    <circle cx="134" cy="136" r="10" fill="#d36a7d" stroke="#684756" stroke-width="3"/>
    <path d="M142 158Q124 165 119 155Q117 144 130 141Q147 137 142 158Z" fill="#fffdf9" stroke="#684756" stroke-width="2.7"/>
    <circle cx="340" cy="90" r="10" fill="#ff8386" stroke="#7d4a56" stroke-width="2"/>
    <path d="M331 90h18" stroke="#fff8d9" stroke-width="5"/>
  `;
  const basket = `
    <g stroke="#845865" stroke-width="2.8" stroke-linejoin="round">
      <path d="M230 171L272 104L318 171" fill="none"/>
      <path d="M226 173Q227 235 276 235Q316 232 321 172Z" fill="#fff5ce" fill-opacity=".85"/>
      <path d="M232 190L266 232M244 175L292 229M267 172L309 216M292 172L316 197M316 190L279 234M303 175L255 229M280 172L239 215M255 172L231 198" stroke="#bd865f" stroke-width="2"/>
      <ellipse cx="273" cy="172" rx="50" ry="11" fill="#efb57e"/>
      <ellipse cx="273" cy="172" rx="44" ry="6" fill="#a16b58" stroke-width="1.5"/>
    </g>`;
  const speaker = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
    <path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor" stroke-linejoin="round"/>
    <path d="M16 9Q19 12 16 15M19 5Q25 12 19 19"/></svg>`;

  function stage(fishing) {
    return `<svg class="lag-art" viewBox="0 0 420 330" aria-hidden="true" stroke-linecap="round">
      ${sea}
      <g transform="${fishing?'translate(0 11) scale(.8)':'translate(32 16)'}">
        <ellipse cx="176" cy="216" rx="131" ry="13" fill="#2688a2" opacity=".28"/>
        <g class="lag-boat">
          ${fishing?'':sail}
          ${bird}
          ${fishing?tackle:''}
          ${hull}
          ${fishing?'<g transform="translate(0 -42.5) scale(1.25)">'+basket+'</g>':''}
        </g>
      </g>

    </svg>
    <span class="lag-pet" aria-hidden="true"></span>`;
  }
  function raft(n) {
    const [glyph,name]=window.ReadArabic.letters[n];
    return `<button class="lag-scene lag-learn" data-audio="${n}" aria-label="Écouter ${name}">
      ${stage(false)}
      <span class="big-letter arabic lag-glyph" lang="ar">${glyph}</span>
      <span class="lag-listen">${speaker} Écouter ${name}</span>
    </button>`;
  }
  function fish(n) {
    const [glyph,name]=window.ReadArabic.letters[n];
    return `<button class="lag-fish" data-token="${n}" data-value="${n}" aria-label="Lettre ${name}">
      <span class="lag-swimmer"><svg viewBox="0 0 130 104" aria-hidden="true" stroke="var(--edge)" stroke-linejoin="round" stroke-width="2.5">
        <path class="lag-tail" d="M90 53Q107 25 126 27Q131 35 121 51Q132 70 124 78Q102 75 90 53Z" fill="var(--fin)"/>
        <path d="M34 22Q38 3 62 3Q84 4 80 28M42 84Q52 106 75 99L78 80" fill="var(--fin)"/>
        <path d="M7 56C1 8 82-6 101 45Q108 54 100 65C77 113 10 101 7 56Z" fill="var(--scales)"/>
        <path d="M16 64Q43 102 96 65Q59 119 16 64" fill="var(--fin)" stroke="none"/>
        <path d="M23 33Q34 20 53 21" stroke="#fffdf3" stroke-width="5" stroke-linecap="round" fill="none"/>
        <circle cx="17" cy="51" r="3" fill="#52394c" stroke="none"/>
        <ellipse cx="20" cy="60" rx="5" ry="3" fill="#eb828e" stroke="none"/>
        <path d="M88 43q9 5 0 10m0 1q8 5-1 10" stroke="var(--fin)" fill="none"/>
      </svg>
      <span class="arabic" lang="ar">${glyph}</span></span>
    </button>`;
  }

  function fishing(task,pool) {
    const name=window.ReadArabic.letters[task.n][1];
    return `<div class="play-board lag-fishing">
      <div class="lag-scene lag-game">
        ${stage(true)}
        <button class="lag-net" data-drop="0" aria-label="Déposer la lettre dans le filet"></button>
        <div class="token-bank lag-school" aria-label="Lettres à pêcher">${pool.map(fish).join('')}</div>
      </div>
      <p class="play-instruction" aria-live="polite"></p>
      ${task.audio?`<button class="secondary lag-prompt" data-audio="${task.n}">${speaker} Écouter la lettre</button>`:''}
      <p class="tap-tip">${task.audio?'Écoute, puis touche le poisson.':'Touche le poisson qui porte la lettre '+name+'.'}</p>
      <button class="secondary play-listen" hidden data-audio="${task.n}">${speaker} Réécouter ${name}</button>
    </div>`;
  }
  function caught(root,token,target) {
    if (document.documentElement.classList.contains('motion-reduced') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pond=root.querySelector('.lag-scene');
    const start=token.getBoundingClientRect();
    const end=target.getBoundingClientRect();
    const bounds=pond.getBoundingClientRect();
    const dx=end.x+end.width/2-start.x-start.width/2;
    const dy=end.y+end.height/2-start.y-start.height/2;
    const jumper=document.createElement('span');
    jumper.className='lag-fish lag-jump';
    jumper.dataset.tint=String([...token.parentElement.children].indexOf(token));
    jumper.innerHTML=token.innerHTML;
    jumper.setAttribute('aria-hidden','true');
    Object.assign(jumper.style,{left:start.x-bounds.x+'px',top:start.y-bounds.y+'px',width:start.width+'px',height:start.height+'px'});
    pond.append(jumper);
    // Each droplet follows its own arc from the waterline.
    for (const spread of [-.42,-.28,-.13,.14,.29,.43]) {
      const drop=document.createElement('i');
      drop.className='lag-spray';
      drop.style.left=start.x-bounds.x+start.width/2+'px';
      drop.style.top=start.y-bounds.y+start.height*.76+'px';
      pond.append(drop);
      const splash=drop.animate(Array.from({length:17},(_,i)=>{
        const t=i/16;
        const height=start.height*(.94-Math.abs(spread));
        return {opacity:1,transform:'translate('+spread*start.width*1.6*t+'px,'+(-4*height*t*(1-t))+'px) scale('+(1-t*t)+')'};
      }),{delay:125,duration:450+spread*90,fill:'none'});
      splash.finished.then(()=>drop.remove(),()=>drop.remove());
    }
    const flight=jumper.animate(Array.from({length:31},(_,i)=>{
      const t=i/30;
      const y=dy*t-4*t*(1-t)*bounds.height*.31;
      return {transform:'translate('+dx*t+'px,'+y+'px) rotate('+(-22*Math.sin(2*Math.PI*t))+'deg) scale('+(1-.45*t)+')'};
    }),{duration:690,easing:'ease-in-out'});
    flight.finished.then(()=>jumper.remove(),()=>jumper.remove());
  }
  function compare(feedback,chosen,task) {
    const row=document.createElement('div');
    row.className='lag-correction';
    for (const index of [chosen,task.n]) {
      const [letter,name]=window.ReadArabic.letters[index];
      const replay=document.createElement('button');
      replay.type='button';
      replay.dataset.audio=index;
      replay.setAttribute('aria-label',(index===task.n?'À trouver, écouter ':'Ton choix, écouter ')+name);
      replay.innerHTML=speaker+'<span class="arabic" lang="ar">'+letter+'</span>'+name;
      row.append(replay);
    }
    const note=document.createElement('p');
    note.textContent='Cherche '+window.ReadArabic.letters[task.n][1]+'. '+(task.explain||'');
    feedback.replaceChildren(row,note);
  }
  function vignette(glyph) {
    return `<div class="lag-scene lag-mini" aria-hidden="true">
      ${stage(false)}
      <span class="lag-sample arabic" lang="ar">${glyph}</span>
    </div>`;
  }
  window.KMLagoon={raft,fishing,caught,compare,vignette,speaker};
})();
