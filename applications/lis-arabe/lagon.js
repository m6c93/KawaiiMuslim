/* One illustrated stage, with a shared horizon and separate moving parts.
   The letter on the sail stays in the font's original coordinates. */
(() => {
  'use strict';
  const sea = `
    <defs>
      <linearGradient id="lag-sky" x2="0" y2="1">
        <stop stop-color="#b6e4f6"/><stop offset="1" stop-color="#fff8e4"/>
      </linearGradient>
      <linearGradient id="lag-water" x2="0" y2="1">
        <stop stop-color="#99e4dc"/><stop offset="1" stop-color="#64bed4"/>
      </linearGradient>
    </defs>
    <path fill="url(#lag-sky)" d="M0 0H420V171H0Z"/>
    <circle cx="361" cy="58" r="29" fill="#ffdf91" stroke="#fff9dc" stroke-width="4"/>
    <g class="lag-clouds" fill="#fffdf5">
      <path d="M-25 87V60Q-4 38 16 60C32 55 38 63 40 71Q61 70 60 87Z"/>
      <path d="M330 95Q333 80 350 82Q359 62 378 76C396 45 434 63 439 95Z"/>
    </g>
    <path fill="#b1dcd7" d="M0 146Q44 130 102 161H285Q342 144 367 149Q402 130 420 132V174H0Z"/>
    <path fill="url(#lag-water)" d="M0 165H420V330H0Z"/>
    <path d="M0 165H420" stroke="#fffcef" stroke-width="3"/>
    <g class="lag-glints" stroke="#f1fffa" stroke-width="3" opacity=".72">
      <path d="M19 192h28m7 0h6m295-11h42m-34 34h18m6 0h4M55 261h33m-49 14h12m265-12h24m8 0h6m-20 41h48M76 309h26"/>
    </g>
  `;

  // Mimi's face and feathers use the coordinates of the original character artwork.
  const inks = `
    <defs>
      <linearGradient id="lag-mint" x1="0" y1="1" x2=".8" y2="0">
        <stop stop-color="#3e9b86"/><stop offset=".55" stop-color="#86d9b8"/><stop offset="1" stop-color="#c1efd0"/>
      </linearGradient>
      <linearGradient id="lag-pink" x1="0" x2="0" y2="1">
        <stop stop-color="#fffdfa"/><stop offset="1" stop-color="#ffb5d7"/>
      </linearGradient>
      <linearGradient id="lag-blue" x1="0" x2="0" y2="1">
        <stop stop-color="#101334"/><stop offset=".55" stop-color="#123b95"/><stop offset="1" stop-color="#4ca8ff"/>
      </linearGradient>
      <radialGradient id="lag-rose">
        <stop stop-color="#ff99a7" stop-opacity=".85"/><stop offset="1" stop-color="#ff9d9f" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

  const daisy = `
    <g stroke="#536627" stroke-width="4.5" fill="#9db52a">
      <path d="M288 477Q298 440 339 420L332 450Q356 432 373 430L363 444L379 450L355 460L363 466Q340 475 316 465Z"/>
      <path d="M272 491Q237 503 216 518L233 519Q212 535 207 566Q245 555 258 539L271 566L286 525Z"/>
      <path d="M289 480Q249 515 219 552M255 513L270 545M315 464L349 449" fill="none" stroke="#78952b"/>
    </g>
    <g fill="#fffef2" stroke="#985638" stroke-width="4">
      ${Array.from({length:7},(_,i)=>`<ellipse cx="0" cy="-23" rx="14" ry="25" transform="translate(286 479) rotate(${18+i*360/7})"/>`).join('')}
      <ellipse cx="286" cy="479" rx="14" ry="16" fill="#ffcc32" stroke="#d77a19"/>
    </g>`;

  const eyes = `
    <g fill="#935954" stroke="none">
      <path d="M332 525Q345 491 371 503Q351 501 332 525M470 478Q477 454 508 481Q488 468 470 478"/>
    </g>
    <g class="lag-joy" visibility="hidden" fill="none" stroke="#2b1323" stroke-width="10">
      <path d="M341 601Q357 552 394 583M482 565Q494 519 530 546"/>
    </g>
    <g class="lag-eyes">
      <g fill="white" stroke="none">
        <path d="M337 616C300 575 365 506 398 575Q415 627 337 616Z"/>
        <path d="M481 564C468 518 503 493 531 524C563 571 507 604 481 564Z"/>
      </g>
      <g class="lag-look">
      ${[[377,586,1],[499,554,.78]].map(([x,y,w])=>`
        <g transform="translate(${x} ${y}) rotate(-13) scale(${w} 1)" stroke="none">
          <ellipse rx="25" ry="32" fill="url(#lag-blue)" stroke="#17112f" stroke-width="4"/>
          <path d="M-21 17Q0-7 21 18Q0 45-21 17" fill="#449df7"/>
          <ellipse cy="-2" rx="14" ry="21" fill="#090c30"/>
          <circle cx="2" cy="-19" r="8" fill="#fff"/>
          <circle cx="-9" cy="21" r="4" fill="#b3ecff"/>
        </g>`).join('')}
      </g>
      <path fill="#1e1122" stroke="none" d="M339 616C303 599 322 541 362 543Q387 542 399 576C369 521 307 574 339 616ZM479 539C484 494 531 497 542 538Q546 554 537 565C541 524 501 493 479 539Z"/>
      <path d="M326 589L317 588M330 577L320 572M337 567L326 562M521 517L525 509M529 525L536 517M536 535L544 530" stroke="#1e1122" stroke-width="6"/>
    </g>`;
  const head = (fishing=false) => `
    <g class="lag-head">
      <path d="M365 415C290 411 221 395 225 367C229 343 283 337 336 366C307 335 283 292 313 294C351 293 399 344 375 401Z" fill="#fffdf8"/>
      <path d="M228 369Q278 395 354 405Q233 401 228 369M303 306Q345 350 366 401L336 366Q303 326 303 306" fill="#ffcfd1" stroke="none"/>
      <path d="M335 366Q353 381 365 406" fill="none" stroke-width="4"/>
      <path d="M342 680C240 666 206 534 274 457C381 327 592 410 564 579L531 651Q467 714 342 680Z" fill="url(#lag-mint)" stroke="#276354"/>
      <path d="M305 479C388 384 519 384 556 507Q495 404 305 479" fill="#e1ffdc" stroke="none"/>
      <path d="M272 504Q244 630 354 671M320 465Q417 371 518 439" stroke="#358d77" fill="none" stroke-width="4"/>
      <g class="lag-face">
      <path d="M366 483C450 418 553 443 562 567C600 631 480 702 364 675C285 657 266 560 366 483Z" fill="#fff4ee"/>
      <path d="M306 568C331 496 464 396 542 500Q459 396 335 506Q306 543 306 568" fill="#ffd7d8" stroke="none"/>
      <g fill="url(#lag-rose)" stroke="none">
        <ellipse cx="353" cy="636" rx="43" ry="29"/><ellipse cx="541" cy="590" rx="28" ry="24"/>
      </g>
      <path d="M341 635l2-4m8 2l2-4m187-48 4 3m5-5 4 3" stroke="#fff" stroke-width="4"/>
      ${eyes}
      <g stroke="#aa4718" stroke-width="5">
        <g class="lag-jaw">
        <path d="M425 604Q443 647 462 648Q481 649 478 590Z" fill="#ffb626"/>
        <path d="M431 605C443 632 474 665 474 595Z" fill="#892616" stroke="none"/>
        <path d="M436 614Q461 607 471 631Q461 649 436 614" fill="#ff7952" stroke="none"/>
        </g>
        <path d="M427 600Q434 599 442 583Q455 561 477 582Q491 587 485 598C461 593 448 617 423 608Q420 602 427 600Z" fill="#ffbc28"/>
        <path d="M462 578L474 584" stroke="#fff6b8" stroke-width="5"/>
      </g>
      </g>
      ${fishing?hat:''}
      ${daisy}
    </g>`;

  // A soft straw hat leaves the two white plumes and the daisy visible.
  const hat = `
    <g transform="rotate(-12 398 434)" stroke="#87503b" stroke-width="6">
      <path d="M276 439Q291 409 304 369Q318 333 405 336Q479 334 491 372L519 436Z" fill="#ffda88"/>
      <path d="M311 374Q383 356 479 371" stroke="#fff1bc" fill="none" stroke-width="9"/>
      <path d="M286 405Q392 383 504 404L517 432H280Z" fill="#f59086"/>
      <path d="M229 437C256 409 564 408 584 436Q607 472 531 454Q423 427 251 464Q201 467 229 437Z" fill="#ffe1a1"/>
      <path d="M252 436Q388 414 560 435" fill="none" stroke="#fff8d6"/>
    </g>`;

  // Mimi reaches across the mast from her shoulder. Her other wing
  // rests on the wheel handle, whose position also drives the wrist.
  const wheel = `
    <g class="lag-wheel" stroke="#79463e" stroke-linecap="round">
      ${[0,45,90,135].map(a=>`<g transform="rotate(${a} 48 147)">
        <path d="M48 120V174" stroke-width="7"/><path d="M48 120V174" stroke="#f3a965" stroke-width="3"/>
      </g>`).join('')}
      <circle cx="48" cy="147" r="19" fill="none" stroke-width="8"/>
      <circle cx="48" cy="147" r="19" fill="none" stroke="#d27a53" stroke-width="4"/>
      <circle cx="48" cy="147" r="6" fill="#ffdb7f" stroke-width="2.5"/>
    </g>`;

  const pointer = `
    <g class="lag-point" transform="translate(107 134) rotate(38)" stroke="#91444b" stroke-width="2.1">
      <path d="M-5-7C14-8 26-18 44-23Q64-29 66-21Q68-16 51-9Q60-3 49 4Q48 11 38 11Q16 24-3 9Z" fill="url(#lag-pink)"/>
      <path d="M-4-6C18-7 29-19 48-23Q64-28 65-21Q67-16 49-9Q37-6 34-1Q27 6 22 3Q13 13 0 7Z" stroke="none" fill="#fff7f2"/>
      <path d="M51-9Q35-7 39 1Q42 3 49-1" fill="#fff6f1" stroke="#d37d82" stroke-width="1.5"/>
    </g>`;

  const bird = fishing => `
    ${inks}
    <g stroke="#91444b" stroke-width="2" fill="#fff6f1">
      ${fishing?`
        <path class="lag-brace" d="M116 132Q140 113 165 125L155 141Q130 158 111 150Z"/>
        <path d="M85 148C73 148 47 133 42 140Q38 146 55 154Q41 155 52 161L91 163Z" fill="url(#lag-pink)"/>
      `:pointer}
      <g class="lag-torso">
        ${fishing?`
          <path d="M83 116Q65 134 72 153C80 179 128 171 136 153Q142 135 126 116Z"/>
          <path d="M78 129Q66 163 106 164Q87 155 98 133" fill="#ffd7d9" stroke="none"/>
        `:`
          <path d="M68 113C38 160 73 171 96 167Q126 161 108 116Z"/>
          <path d="M72 121Q39 155 85 165Q65 151 87 126Z" fill="#ffdbd9" stroke="none"/>
        `}
        <g transform="translate(${fishing?21:0} 0)" stroke="#266155" fill="url(#lag-mint)" stroke-width="1.8">
          <path d="M51 111Q91 168 115 120L116 106Z"/>
          <path d="M57 122Q85 146 104 123Q84 134 57 122" fill="#409783" stroke="none"/>
          <path d="M103 125Q92 136 99 144L106 134Q111 142 117 144Q120 129 103 125Z"/>
          <path d="M106 123Q113 118 119 130Q114 134 106 127Z"/>
          ${fishing?`<ellipse cx="104" cy="126" rx="3.5" ry="5" fill="#73c5a5" stroke="#236053" stroke-width="1.5"/>`:''}
        </g>
      </g>
      ${fishing?'':wheel}
      <g transform="translate(${fishing?-23:-44} -78) scale(.3)" stroke-width="6.5">
        ${head(fishing)}
      </g>
      ${fishing?'':`<ellipse cx="104" cy="126" rx="3.5" ry="5" fill="#73c5a5" stroke="#236053" stroke-width="1.5"/>`}
    </g>`;

  const forewing = `
    <g stroke="#91444b" stroke-width="2" fill="#fff5ed">
      <path class="lag-reach" fill="url(#lag-pink)"/>
      <path class="lag-coverts" stroke="none"/>
      <g class="lag-grip">
        <path d="M-10-6C-4-10 6-9 8-4Q12 0 8 4Q6 8 1 7Q-5 9-9 6" fill="#fff9f4"/>
        <path d="M1 7Q-2 5 0 2M7 5Q4 4 5 1" stroke-width="1.1" stroke="#d18382" fill="none"/>
      </g>
    </g>`;

  const toes = fishing => `
    <g class="lag-mimi" transform="translate(${fishing?82:61} 163)" stroke="#a2491f" stroke-width="1.75" stroke-linejoin="round" fill="#ffbd36">
      ${[0,29].map(x=>`<g transform="translate(${x} 0)">
        <path d="M0 4Q4-5 9 0Q12-4 16 0C24-2 23 14 18 12Q16 17 12 14Q6 19 5 10Q4 4 0 4Z"/>
        <path d="M9 0Q13 7 12 14M16 0Q19 7 18 12" fill="none" stroke-width="1.4"/>
      </g>`).join('')}
    </g>`;

  const sail = `
    <path d="M161 175V22" stroke="#674452" stroke-width="10"/>
    <path d="M161 175V22" stroke="#e8aa74" stroke-width="5"/>
    <path class="lag-flag" d="M160 24Q141 16 121 24L133 30L123 40Q141 35 160 42Z" fill="#ed8193" stroke="#834758" stroke-width="2.5"/>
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
    <g class="lag-rod" stroke="#67424e" stroke-width="2.4">
      <path class="lag-cane" d="M151 133Q239 8 340 66" fill="none" stroke-width="7"/>
      <path class="lag-cane" d="M151 133Q239 8 340 66" fill="none" stroke-width="3.5" stroke="#ffbf70"/>
      <path d="M129 157L166 114" stroke-width="10"/>
      <path d="M129 157L166 114" stroke-width="6" stroke="#b2624a"/>
      <path d="M151 132l6 5M137 147l6 5" stroke="#ffcf72" stroke-width="3"/>
      <path d="M152 113Q167 107 170 118Q176 121 170 127Q165 134 153 126Q147 121 152 113Z" fill="#fff5ed"/>
      <path d="M168 119l-5 1M166 124l-5-1" stroke="#dc8785" stroke-width="1.5"/>
      <circle cx="142" cy="147" r="13" fill="#d96878"/>
      <circle cx="142" cy="147" r="8" fill="#ffd885"/>
      <g class="lag-winder"><path d="M142 147h-9" stroke-width="4"/><circle cx="133" cy="147" r="4" fill="#724454"/></g>
      <circle cx="340" cy="66" r="4" fill="#ffc76c"/>
    </g>
    <path class="lag-line" d="M340 66V92" fill="none" stroke="#624653" stroke-width="2.5"/>`;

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
          ${bird(fishing)}
          ${fishing?tackle:''}
          ${forewing}
          ${hull}
          ${toes(fishing)}
          ${fishing?'<g class="lag-basket"><circle cx="340" cy="88" r="9" fill="#ff9286" stroke="#77454f" stroke-width="2"/><g transform="translate(0 -42.5) scale(1.25)">'+basket+'</g></g>':''}
        </g>
      </g>

    </svg>`;
  }
  function raft(n) {
    const [glyph,name]=window.ReadArabic.letters[n];
    return `<button class="lag-scene lag-learn" data-audio="${n}" aria-label="Écouter ${name}">
      ${stage(false)}
      <span class="big-letter arabic lag-glyph" lang="ar">${glyph}</span>
      <span class="lag-listen">${speaker} Écouter ${name}</span>
    </button>`;
  }
  function syllable(value) {
    const run=document.createElement('span');
    run.className='arabic lag-syllable';
    run.lang='ar';
    run.dir='rtl';
    run.dataset.base=value[0];
    run.dataset.mark=value[1];
    run.textContent=value;
    return run;
  }
  function fish(n,vocalized) {
    const [glyph,name]=vocalized?[n,null]:window.ReadArabic.letters[n];
    const label=vocalized?'Syllabe '+glyph:'Lettre '+name;
    return `<button class="lag-fish" data-token="${n}" data-value="${n}" aria-label="${label}">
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
      ${vocalized?syllable(glyph).outerHTML:`<span class="arabic" lang="ar">${glyph}</span>`}</span>
    </button>`;
  }

  function fishing(task,pool) {
    const sounds=task.vowelFish;
    const name=sounds?'':window.ReadArabic.letters[task.n][1];
    const pond=`<div class="play-board lag-fishing${sounds?' lag-syllables':''}">
      <div class="lag-scene lag-game">
        ${stage(true)}
        <button class="lag-net" data-drop="0" aria-label="Déposer ${sounds?'la syllabe':'la lettre'} dans le filet"></button>
        <div class="token-bank lag-school" aria-label="${sounds?'Syllabes':'Lettres'} à pêcher">${pool.map(n=>fish(n,sounds)).join('')}</div>
      </div>`;
    if (sounds) return pond+'</div>';
    return pond+`<p class="play-instruction" aria-live="polite"></p>
      ${task.audio?`<button class="secondary lag-prompt" data-audio="${task.n}">${speaker} Écouter la lettre</button>`:''}
      <p class="tap-tip">${task.audio?'Écoute, puis touche le poisson.':'Touche le poisson qui porte la lettre '+name+'.'}</p>
      <button class="secondary play-listen" hidden data-audio="${task.n}">${speaker} Réécouter ${name}</button>
    </div>`;
  }
  function fishCopy(token) {
    const jumper=document.createElement('span');
    jumper.className='lag-fish lag-jump';
    jumper.dataset.tint=String([...token.parentElement.children].indexOf(token));
    jumper.innerHTML=token.innerHTML;
    jumper.setAttribute('aria-hidden','true');
    return jumper;
  }
  function caught(root,token,target,drop) {
    const pond=root.querySelector('.lag-scene');
    const start=token.getBoundingClientRect();
    const bounds=pond.getBoundingClientRect();
    pond.dispatchEvent(new CustomEvent('lag-catch',{detail:(start.x+start.width/2-bounds.x)/bounds.width}));
    if (document.documentElement.classList.contains('motion-reduced') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const end=target.getBoundingClientRect();
    const x=drop?.x??(start.x+start.width/2);
    const y=drop?.y??(start.y+start.height/2);
    const dx=end.x+end.width/2-x;
    const dy=end.y+end.height/2+bounds.height*.1-y;
    const jumper=fishCopy(token);
    Object.assign(jumper.style,{left:x-start.width/2-bounds.x+'px',top:y-start.height/2-bounds.y+'px',width:start.width+'px',height:start.height+'px'});
    pond.append(jumper);
    // Each droplet follows its own arc from the waterline.
    if (!drop) for (const spread of [-.42,-.28,-.13,.14,.29,.43]) {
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
      const y=dy*t-4*t*(1-t)*bounds.height*(drop ? .035 : .22);
      return {transform:'translate('+dx*t+'px,'+y+'px) rotate('+(-22*Math.sin(2*Math.PI*t))+'deg) scale('+((drop ? .62 : 1)*(1-t)+.42*t)+')'};
    }),{duration:720,easing:'ease-in-out'});
    flight.finished.then(()=>jumper.remove(),()=>jumper.remove());
  }
  function compare(feedback,chosen,task) {
    const row=document.createElement('div');
    row.className='lag-correction';
    if (task.vowelFish) {
      row.classList.add('lag-sound-pair');
      for (const value of [chosen,task.answer]) {
        const label=value===task.answer?'À trouver':'Ton choix';
        const replay=document.createElement('button');
        replay.type='button';
        replay.dataset.pronounce=value;
        replay.setAttribute('aria-label',label+', écouter '+value);
        replay.innerHTML=speaker;
        const caption=document.createElement('small');
        caption.textContent=label;
        replay.append(caption,syllable(value));
        row.append(replay);
      }
      const note=document.createElement('p');
      note.textContent=task.explain||'Regarde le petit signe et essaie encore.';
      feedback.replaceChildren(row,note);
      return;
    }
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
  // Keep the help portrait still and give its paint definitions separate IDs.
  const portrait = `<span class="lag-portrait" aria-hidden="true">
    <svg viewBox="194 282 392 418" stroke="#91444b" stroke-width="8" stroke-linejoin="round">
      ${(inks+head()).replaceAll('lag-', 'portrait-')}
    </svg>
  </span>`;
  window.KMLagoon={portrait,raft,fishing,fishCopy,caught,compare,vignette,speaker,syllable};
})();
