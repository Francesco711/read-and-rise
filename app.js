// Local storage keys
const LS_KEY = 'eread_rise_words_v1';
const BRAND_KEY = 'eread_rise_brand_v1';

// Preload starter data/brand on first run
(function seed(){
  const has = localStorage.getItem(LS_KEY);
  if(!has){
    try{ localStorage.setItem(LS_KEY, JSON.stringify(window.__STARTER_WORDS__ || [])); }catch(e){}
  }
  const hasBrand = localStorage.getItem(BRAND_KEY);
  if(!hasBrand && window.__BRAND_DEFAULT__){
    try{ localStorage.setItem(BRAND_KEY, JSON.stringify(window.__BRAND_DEFAULT__)); }catch(e){}
  }
})();

function loadWords(){
  try{ return JSON.parse(localStorage.getItem(LS_KEY)) || [] }catch(e){ return [] }
}
function saveWords(words){
  localStorage.setItem(LS_KEY, JSON.stringify(words));
}
function loadBrand(){
  try{ return JSON.parse(localStorage.getItem(BRAND_KEY)) || {} }catch(e){ return {} }
}
function saveBrand(b){ localStorage.setItem(BRAND_KEY, JSON.stringify(b)) }

let WORDS = loadWords();

// Tabs
document.querySelectorAll('.tab').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.target).classList.add('active');
  });
});
document.querySelectorAll('[data-goto]').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const t = btn.dataset.goto;
    document.querySelector(`.tab[data-target="${t}"]`).click();
  });
});

document.getElementById('year').textContent = new Date().getFullYear();

// Branding
(function initBrand(){
  const b = loadBrand();
  const line = document.getElementById('brandLine');
  if(b.name){ line.textContent = b.name; document.getElementById('brandName').value=b.name; }
  if(b.accent){
    document.documentElement.style.setProperty('--accent', b.accent);
    document.getElementById('brandAccent').value = b.accent;
  }
  document.getElementById('applyBrand').addEventListener('click', ()=>{
    const name = document.getElementById('brandName').value.trim();
    const accent = document.getElementById('brandAccent').value;
    if(name){ line.textContent = name; }
    document.documentElement.style.setProperty('--accent', accent);
    saveBrand({name,accent});
  });
})();

// WORD BANK UI
const listEl = document.getElementById('wordList');
function renderWordList(){
  listEl.innerHTML = '';
  if(WORDS.length===0){
    listEl.innerHTML = '<p class="small">No words yet. Add some above or import a file.</p>';
    return;
  }
  WORDS.forEach((w,idx)=>{
    const row = document.createElement('div'); row.className='item';
    row.innerHTML = `
      <input value="${w.word}" data-idx="${idx}" data-field="word"/>
      <input value="${w.def}" data-idx="${idx}" data-field="def"/>
      <input value="${w.sent||''}" data-idx="${idx}" data-field="sent"/>
      <button data-del="${idx}">🗑</button>
    `;
    listEl.appendChild(row);
  });
}
renderWordList();

listEl.addEventListener('input', (e)=>{
  const field = e.target.dataset.field;
  const idx = +e.target.dataset.idx;
  if(field){
    WORDS[idx][field] = e.target.value;
    saveWords(WORDS);
  }
});
listEl.addEventListener('click', (e)=>{
  const d = e.target.dataset.del;
  if(typeof d!=='undefined'){
    WORDS.splice(+d,1);
    saveWords(WORDS);
    renderWordList();
  }
});

document.getElementById('addWordForm').addEventListener('submit',(e)=>{
  e.preventDefault();
  const w = document.getElementById('wWord').value.trim();
  const d = document.getElementById('wDef').value.trim();
  const s = document.getElementById('wSent').value.trim();
  if(!w || !d) return;
  WORDS.push({word:w, def:d, sent:s, known:false});
  saveWords(WORDS);
  renderWordList();
  e.target.reset();
});

// Bulk import CSV/TSV
document.getElementById('importCSV').addEventListener('click', ()=>{
  const raw = document.getElementById('bulkImport').value.trim();
  if(!raw) return;
  raw.split(/\n/).forEach(line=>{
    const parts = line.split(/,|\t/);
    const [w,d,s=''] = parts.map(p=>p.trim());
    if(w && d) WORDS.push({word:w, def:d, sent:s, known:false});
  });
  saveWords(WORDS);
  renderWordList();
  document.getElementById('bulkImport').value='';
});

// Export/Import JSON
document.getElementById('exportJSON').addEventListener('click', ()=>{
  const blob = new Blob([JSON.stringify(WORDS,null,2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'eread-rise-words.json';
  a.click();
});
document.getElementById('importJSON').addEventListener('change', (e)=>{
  const file = e.target.files[0]; if(!file) return;
  const fr = new FileReader();
  fr.onload = ()=>{
    try{
      const data = JSON.parse(fr.result);
      if(Array.isArray(data)){
        WORDS = data.map(x=>({word:x.word, def:x.def, sent:x.sent||'', known:false}));
        saveWords(WORDS);
        renderWordList();
      }
    }catch(err){ alert('Invalid JSON'); }
  };
  fr.readAsText(file);
});

// FLASHCARDS
let fcIdx=0, fcOrder=[], knownCount=0;
const fcShuffle = document.getElementById('fcShuffle');
const fcSentence = document.getElementById('fcSentence');
const flashcard = document.getElementById('flashcard');
const fcWord = document.getElementById('fcWord');
const fcDef = document.getElementById('fcDef');
const fcSent = document.getElementById('fcSent');
const fcSummary = document.getElementById('fcSummary');

function speak(text){
  if(!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  speechSynthesis.speak(u);
}

function startFlashcards(){
  if(WORDS.length===0){ alert('Your Word Bank is empty.'); return; }
  fcOrder = WORDS.map((_,i)=>i);
  if(fcShuffle.checked) fcOrder.sort(()=>Math.random()-0.5);
  fcIdx = 0; knownCount = 0;
  flashcard.classList.remove('hidden'); flashcard.classList.remove('flipped');
  renderFC();
  fcSummary.textContent = '';
}
function renderFC(){
  const w = WORDS[fcOrder[fcIdx]];
  fcWord.textContent = w.word;
  fcDef.textContent = w.def;
  fcSent.textContent = fcSentence.checked && w.sent ? `“${w.sent}”` : '';
}
document.getElementById('fcStart').addEventListener('click', startFlashcards);
document.getElementById('speakWord').addEventListener('click', ()=>speak(fcWord.textContent));
document.getElementById('flipToDef').addEventListener('click', ()=>flashcard.classList.add('flipped'));
document.getElementById('flipToWord').addEventListener('click', ()=>flashcard.classList.remove('flipped'));
document.getElementById('markKnown').addEventListener('click', ()=>{
  WORDS[fcOrder[fcIdx]].known = true; saveWords(WORDS); knownCount++;
});
document.getElementById('nextCard').addEventListener('click', ()=>{
  fcIdx++;
  if(fcIdx>=fcOrder.length){
    flashcard.classList.add('hidden');
    fcSummary.innerHTML = `Session complete. <strong>${knownCount}</strong>/<strong>${fcOrder.length}</strong> marked Known.`;
  }else{
    flashcard.classList.remove('flipped');
    renderFC();
  }
});

// MATCHING
const matchBoard = document.getElementById('matchBoard');
const matchStatus = document.getElementById('matchStatus');
document.getElementById('startMatch').addEventListener('click', ()=>{
  const n = Math.min(Math.max(+document.getElementById('matchCount').value||6,3), Math.min(10, WORDS.length));
  if(WORDS.length < 3){ alert('Add at least 3 words first.'); return; }
  const pool = [...WORDS];
  pool.sort(()=>Math.random()-0.5);
  const set = pool.slice(0,n);
  const left = set.map(x=>x.word);
  const right = set.map(x=>x.def);
  right.sort(()=>Math.random()-0.5);

  matchBoard.innerHTML = '';
  const leftCol = document.createElement('div'); leftCol.className='column';
  const rightCol = document.createElement('div'); rightCol.className='column';

  left.forEach((w,i)=>{
    const btn = document.createElement('button');
    btn.className='cardbtn'; btn.textContent = w; btn.dataset.side='L'; btn.dataset.idx=i;
    leftCol.appendChild(btn);
  });
  right.forEach((d,i)=>{
    const btn = document.createElement('button');
    btn.className='cardbtn'; btn.textContent = d; btn.dataset.side='R'; btn.dataset.def=d;
    rightCol.appendChild(btn);
  });

  matchBoard.appendChild(leftCol); matchBoard.appendChild(rightCol);
  let selL=null, selR=null, score=0, attempts=0;

  matchBoard.addEventListener('click', onClick);
  function onClick(e){
    const t = e.target;
    if(!t.classList.contains('cardbtn')) return;
    if(t.disabled) return;
    if(t.dataset.side==='L'){ if(selL) selL.classList.remove('active'); selL=t; t.classList.add('active'); }
    if(t.dataset.side==='R'){ if(selR) selR.classList.remove('active'); selR=t; t.classList.add('active'); }
    if(selL && selR){
      attempts++;
      const correct = WORDS.find(x=>x.word===selL.textContent)?.def === selR.textContent;
      if(correct){ score++; selL.classList.add('correct'); selR.classList.add('correct'); selL.disabled=true; selR.disabled=true; }
      else{ selL.classList.add('wrong'); selR.classList.add('wrong'); setTimeout(()=>{ selL.classList.remove('wrong'); selR.classList.remove('wrong'); }, 450); }
      selL.classList.remove('active'); selR.classList.remove('active'); selL=null; selR=null;

      const total = n;
      matchStatus.innerHTML = `Score: <strong>${score}</strong> / ${total} • Attempts: ${attempts}`;
      if(score===total){
        matchStatus.innerHTML += '<br/>Round complete! 🎉';
        matchBoard.removeEventListener('click', onClick);
      }
    }
  }
});

// CROSSWORD
const cwContainer = document.getElementById('cwContainer');
const cwClues = document.getElementById('cwClues');

function buildGrid(size){
  cwContainer.style.gridTemplateColumns = `repeat(${size},32px)`;
  const grid = Array.from({length:size}, ()=>Array(size).fill('#')); // start blocks
  return grid;
}
function tryPlace(grid, word, dir, r, c){
  const n = grid.length;
  if(dir==='H'){
    if(c+word.length>n) return false;
    for(let i=0;i<word.length;i++){
      const cell = grid[r][c+i];
      if(cell!=='#' && cell!==word[i]) return false;
    }
    for(let i=0;i<word.length;i++) grid[r][c+i]=word[i];
    return true;
  }else{
    if(r+word.length>n) return false;
    for(let i=0;i<word.length;i++){
      const cell = grid[r+i][c];
      if(cell!=='#' && cell!==word[i]) return false;
    }
    for(let i=0;i<word.length;i++) grid[r+i][c]=word[i];
    return true;
  }
}
function autoPlace(words, size){
  const grid = buildGrid(size);
  const placed = [];
  const pool = words.filter(w=>/^[A-Za-z]{3,9}$/.test(w.word)).map(w=>({w:w.word.toUpperCase(), def:w.def}));
  pool.sort(()=>Math.random()-0.5);

  if(pool.length===0) return {grid, placed};
  const mid = Math.floor(size/2);
  const first = pool.shift();
  const startC = Math.max(0, Math.floor((size-first.w.length)/2));
  for(let i=0;i<first.w.length;i++) grid[mid][startC+i]=first.w[i];
  placed.push({word:first.w, def:first.def, r:mid, c:startC, dir:'H'});

  for(const item of pool){
    let placedFlag=false;
    for(const existing of placed){
      if(placedFlag) break;
      for(let i=0;i<existing.word.length;i++){
        const letter = existing.word[i];
        for(let j=0;j<item.w.length;j++){
          if(letter===item.w[j]){
            if(existing.dir==='H'){
              const r = existing.r - j;
              const c = existing.c + i;
              if(r>=0){
                placedFlag = tryPlace(grid, item.w, 'V', r, c);
                if(placedFlag){ placed.push({word:item.w, def:item.def, r, c, dir:'V'}); break; }
              }
            }else{
              const r = existing.r + i;
              const c = existing.c - j;
              if(c>=0){
                placedFlag = tryPlace(grid, item.w, 'H', r, c);
                if(placedFlag){ placed.push({word:item.w, def:item.def, r, c, dir:'H'}); break; }
              }
            }
          }
        }
      }
    }
  }
  return {grid, placed};
}

function renderGrid(grid, placed){
  cwContainer.innerHTML='';
  const n = grid.length;
  for(let r=0;r<n;r++){
    for(let c=0;c<n;c++){
      const cellVal = grid[r][c];
      const div = document.createElement('div');
      if(cellVal==='#'){ div.className='cw-cell cw-block'; }
      else{
        div.className='cw-cell';
        const inp = document.createElement('input'); inp.maxLength=1;
        inp.dataset.r=r; inp.dataset.c=c; inp.value='';
        inp.addEventListener('input', ()=>{
          inp.value = inp.value.toUpperCase().slice(0,1);
          const correct = inp.value === cellVal;
          div.classList.toggle('correct', correct);
        });
        div.appendChild(inp);
      }
      cwContainer.appendChild(div);
    }
  }
  cwClues.innerHTML='';
  const across = placed.filter(p=>p.dir==='H');
  const down = placed.filter(p=>p.dir==='V');
  const mk = (arr,title)=>{
    const wrap = document.createElement('div');
    const h = document.createElement('h4'); h.textContent = title; wrap.appendChild(h);
    const ul = document.createElement('ul');
    arr.forEach((p,i)=>{
      const li = document.createElement('li');
      li.textContent = `${i+1}. ${p.def} (${p.word.length})`;
      ul.appendChild(li);
    });
    wrap.appendChild(ul);
    return wrap;
  };
  cwClues.appendChild(mk(across,'Across'));
  cwClues.appendChild(mk(down,'Down'));
}

document.getElementById('buildCrossword').addEventListener('click', ()=>{
  const size = Math.min(Math.max(+document.getElementById('cwSize').value||9,7),13);
  const {grid, placed} = autoPlace(WORDS, size);
  renderGrid(grid, placed);
});
document.getElementById('clearCrossword').addEventListener('click', ()=>{
  cwContainer.innerHTML=''; cwClues.innerHTML='';
});

