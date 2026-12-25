(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const icons={
    undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
    redo:'M15 5l6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
    folder:'M2 19V5h7l3 3h8v4M2 19l3-8h17l-3 8Z',
    save:'M4 3h12l5 5v13H3V3Zm4 0v7h8V3M8 21v-7h8v7',
    down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    check:'M4 12l5 5L20 6',
    dice:'M3 6q0-3 3-3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3Zm4 1h.2M12 12h.2M17 7h.2M7 17h.2M17 17h.2',
    expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    play:'M6 4v16l13-8Z', plus:'M12 4v16M4 12h16',
    reset:'M4 10a8 8 0 1 1 1 6M4 4v6h6', close:'M5 5l14 14M19 5 5 19',
    shield:'M12 2 4 5v7q0 6 8 10 8-4 8-10V5Zm-4 10 3 3 5-6',
    grid:'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
    trash:'M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7',
    left:'M20 12H4l6 6m-6-6 6-6',right:'M4 12h16l-6-6m6 6-6 6',
    type:'M4 8V4h16v4m-8-4v16m-4 0h8',fill:'M12 2Q3 12 5 17a8 8 0 0 0 14-1Q20 12 12 2ZM8 14l2 3',
    ink:'M4 10 12 2l8 8-6 10H4Zm0 10 7-7m1-3a2 2 0 1 1-.01 0M9 5l10 10',
    depth:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
    burst:'M3 4l6 3 3-5 2 6 8-4-4 7 4 4-7-1 2 8-6-5-6 4 2-7-6-2 6-2Z',
    star:'M10 3q0 9 8 10-8 1-8 9-1-8-9-9 8-1 9-10ZM18 2v6m-3-3h6',
    dots:'M4 4h.3M12 4h.3M20 4h.3M4 12h.3M12 12h.3M20 12h.3M4 20h.3M12 20h.3M20 20h.3'
  };
  function icon(id){
    return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${id==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${id==='dots'?3.5:2}" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[id]}"/></svg>`;
  }
  document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
  let cfg={...Recipes.classic}, savedWord=false,undo=[],redo=[],lastKey='',lastTime=0,timer;
  const styles=Recipes.styles;
  function toast(msg){
    $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(timer);
    timer=setTimeout(()=>$('toast').hidden=true,3100);
  }
  function save(blob,name){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download=name;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  const json=(obj,name)=>save(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}),name);
  const clean=str=>str.normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g,'').slice(0,48)||'Custom';
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  const seed=()=>1+Math.floor(Math.random()*9998);
  const controls={},spec={},groups=[];
  const range=(key,title,lo,hi,unit='',step=1)=>[key,title,'range',lo,hi,unit,step];
  const choice=(key,title,opts)=>[key,title,'select',opts];
  const toggle=(key,title)=>[key,title,'checkbox'];
  const color=(key,title)=>[key,title,'color'];
  const seedInput=(key,title='Seed')=>[key,title,'number'];
  const layers=[
    ['type','Typography',[
      choice('font','Font',InkFonts.names),choice('warp','Perspective',['None','Rising wedge','Arch','Wave','Bulge']),
      range('bend','Warp strength',0,100,'%'),range('tilt','Tilt',-40,40,'°'),range('slant','Slant',-25,35,'°'),
      range('width','Width',50,160,'%'),range('tracking','Tracking',-16,45),range('jitter','Jitter',0,100,'%'),
      seedInput('seed','Letter seed'),range('boost','Boost !',60,180,'%'),['sub','Second word','text']
    ]],
    ['fill','Fill & surface',[
      choice('fill','Fill',['Solid','Gradient 2','Gradient 3','Split']),color('top','Top'),color('mid','Middle'),color('bottom','Bottom'),
      range('split','Split height',5,95,'%'),range('wave','Split wave',0,50),toggle('gloss','Gloss highlight'),
      choice('surface','Surface',['None','Lightning','Ice','Wood','Stone','Gold','Candy','Sunburst','Mirror']),
      choice('finish','Edge finish',['None','Edge light','Inlaid ink','Sculpted']),color('edgeTint','Edge colour'),range('edgeSize','Edge size',1,22)
    ]],
    ['dots','Halftone',[
      toggle('dots','Ben-Day dots'),choice('dotMode','Density',['Uniform','Bottom heavy','Top heavy']),color('dotColor','Dot colour'),
      range('dotSize','Diameter',1,22,'',.5),range('spacing','Spacing',3,28,'',.2),range('angle','Screen angle',-90,90,'°')
    ]],
    ['ink','Ink & rim',[
      color('ink','Ink'),range('stroke','Stroke',0,24,'',.5),choice('rim','Extra rim',['None','Inside','Outside']),
      color('rimColor','Rim colour'),range('rimWidth','Rim width',1,20)
    ]],
    ['depth','Shadow & 3D',[
      choice('depth','Mode',['None','Swept block','Hard drop','Team copy','Cut bevel','Offset ink','Layered 3D']),color('shadow','Colour'),
      choice('wall','Side finish',['Stripe','Twin stripes','Polished']),color('bandColor','Side colour'),range('bandWidth','Stripe width',0,50,'%'),
      range('dx','Depth X',-65,65),range('dy','Depth Y',-65,65),range('direction','Direction',-180,180,'°')
    ]],
    ['burst','Backing',[
      choice('burst','Shape',['None','Fire','Classic flash','Spiky badge','Ink flash','Cloud','Orbit']),color('burstColor','Fill'),color('border','Border'),
      range('burstWidth','Width',40,140,'%'),toggle('burstCore','Inner flash'),color('coreColor','Core colour'),
      toggle('burstDots','Burst halftone'),color('burstDotColor','Dot colour'),
      range('burstDotSize','Diameter',1,18),range('burstSpacing','Spacing',4,28),
      range('badgeSize','Size',55,160,'%'),range('spikes','Spikes',5,28),range('jag','Jaggedness',0,100,'%'),
      range('turn','Rotation',-180,180,'°'),seedInput('burstSeed','Burst seed')
    ]],
    ['star','Comic flair',[
      choice('motion','Accents',['None','Twinkles','Star trails','Smoke trails','Speed bars','Underlines','Kick lines','Star & smoke','Voltage','Bubbles','Embers','Comets','Diamonds']),
      toggle('bolts','Lightning bolts'),range('motionSize','Accent size',45,160,'%'),color('flairColor','Accent'),
      ...Object.entries({stars:'Flying stars',rays:'Speed lines',puffs:'Smoke puffs',shards:'Angular shards',halo:'Halftone halo'}).flatMap(([key,title])=>
        [toggle(key,title),range(key+'Count','Density',1,16),seedInput(key+'Seed')])
    ]]
  ];
  function shown(k){
    const patterned=['Ink flash','Cloud','Orbit'].includes(cfg.burst);
    if(['wall','bandColor','bandWidth'].includes(k))return cfg.depth==='Layered 3D';
    if(k==='edgeTint'&&['Candy','Sunburst'].includes(cfg.surface))return true;
    if(['edgeSize','edgeTint'].includes(k))return cfg.finish!=='None';
    if(['burstWidth','burstCore','burstDots'].includes(k))return patterned;
    if(['burstDotColor','burstDotSize','burstSpacing'].includes(k))return patterned&&cfg.burstDots;
    if(k==='coreColor')return (patterned&&cfg.burstCore)||cfg.motion==='Embers';
    if(cfg.burst==='Orbit'&&['spikes','jag','burstSeed'].includes(k))return false;
    if(k==='motionSize')return cfg.motion!=='None'||cfg.bolts;
    if(k==='shadow'&&cfg.motion==='Bubbles')return true;
    if(k==='shadow'&&cfg.depth==='Offset ink')return false;
    if(k==='bend')return cfg.warp!=='None';
    if(k==='mid')return cfg.fill==='Gradient 3'||['Gold','Mirror'].includes(cfg.surface)||cfg.depth==='Cut bevel'||cfg.motion==='Diamonds';
    if(k==='bottom')return cfg.fill!=='Solid'||['Gold','Mirror','Sunburst'].includes(cfg.surface);
    if(['wave','split'].includes(k))return cfg.fill==='Split';
    if(['dotMode','dotColor','dotSize','spacing','angle'].includes(k))return cfg.dots;
    if(['rimColor','rimWidth'].includes(k))return cfg.rim!=='None';
    if(['shadow','dx','dy','direction'].includes(k))return cfg.depth!=='None';
    if(['burstColor','border','badgeSize','spikes','jag','turn','burstSeed'].includes(k))return cfg.burst!=='None';
    if(/Count|Seed/.test(k))return cfg[k.replace(/Count|Seed/,'')];
    return true;
  }
  function control(desc){
    const [key,title,kind,a,b,,step]=desc;
    const field=document.createElement('div');field.className='field '+kind;
    const label=document.createElement('label');label.htmlFor='c-'+key;label.textContent=title;
    const input=document.createElement(kind==='select'?'select':'input');input.id=label.htmlFor;
    const output=document.createElement('output');
    if(kind==='select')for(const v of a){
      const option=new Option(({Wave:'Wave bounce',Bulge:'Explosion bulge',Split:'Sharp split',Fire:'Fire burst'})[v]||v,v);
      if(key==='font')option.style.fontFamily=v;
      input.add(option);
    }
    else input.type=kind;
    if(kind==='range')Object.assign(input,{min:a,max:b,step});
    if(kind==='checkbox')input.setAttribute('role','switch');
    if(kind==='number')Object.assign(input,{min:0,max:999999,step:1});
    if(kind==='text'){input.maxLength=18;input.placeholder='Optional'}
    field.append(label,input);
    if(kind==='color'||kind==='range')field.append(output);
    if(kind==='number'){
      const btn=document.createElement('button');btn.innerHTML=icon('dice');btn.title='Shuffle '+title.toLowerCase();
      btn.onclick=()=>commit({...cfg,[key]:seed()});field.append(btn);
    }
    if(key==='ink')for(const [title,hex] of [['Shamble ink','#2c1e16'],['Classic black','#0b0b0b']]){
      const btn=document.createElement('button');btn.style.background=hex;btn.className='inkChip';btn.title=title;btn.setAttribute('aria-label',title);
      btn.onclick=()=>commit({...cfg,ink:hex});field.append(btn);
    }
    input.oninput=()=>{
      if(kind==='number'&&!input.value)return;
      const val=kind==='checkbox'?input.checked:kind==='range'?+input.value:kind==='number'?Math.round(Math.max(0,Math.min(999999,+input.value))):kind==='text'?input.value.toUpperCase():input.value;
      let next={...cfg,[key]:val};
      if(key==='direction'){
        const r=Math.min(65,Math.hypot(cfg.dx,cfg.dy)||24);
        next.dx=Math.round(Math.cos(val*Math.PI/180)*r);next.dy=Math.round(Math.sin(val*Math.PI/180)*r);
        delete next.direction;
      }
      if(key==='burst'&&val!==cfg.burst)next.burstColor=({'Classic flash':'#ffffff',Fire:'#ee5a1f','Spiky badge':'#179dff'})[val]||cfg.burstColor;
      commit(next,key);
    };
    if(kind==='number')input.onblur=()=>input.value=cfg[key];
    input.onchange=()=>{lastKey=''};
    spec[key]=desc;controls[key]={field,input,output};
    return field;
  }
  for(const [id,title,items] of layers){
    const details=document.createElement('details'),head=document.createElement('summary');
    head.innerHTML=icon(id)+'<strong>'+title+'</strong><span></span>';
    details.append(head,...items.map(control));groups.push(head.lastChild);
    details.open=id==='type';
    details.ontoggle=()=>{
      if(details.open&&head.offsetTop+details.offsetHeight>$('layers').scrollTop+$('layers').clientHeight){
        $('layers').scrollTop=head.offsetTop;
      }
    };
    $('layers').append(details);
  }
  function sync(k){
    const {field,input,output}=controls[k];
    const value=k==='direction'?Math.round(Math.atan2(cfg.dy,cfg.dx)*180/Math.PI):cfg[k];
    const [,,kind,lo,hi,unit]=spec[k];
    field.hidden=!shown(k);
    if(kind==='checkbox')input.checked=value;
    else if(k!==lastKey||document.activeElement!==input)input.value=value;
    if(kind==='range'){
      input.style.setProperty('--pos',((value-lo)*100/(hi-lo))+'%');
      output.textContent=value+unit;
    }
    if(kind==='color')output.textContent=value.toUpperCase();
    if(k==='font')input.style.fontFamily=value;
    if(k==='top')field.firstChild.textContent=cfg.fill==='Solid'?'Colour':'Top';
  }
  function syncAll(){
    if($('word').value.toUpperCase()!==cfg.word)$('word').value=cfg.word;
    $('keep').checked=savedWord;
    $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
    $('activeName').textContent=cfg.preset;
    for(const k in controls)sync(k);
    const marks=[cfg.font,cfg.surface==='None'?cfg.fill:cfg.surface,cfg.dots?'On':'Off',cfg.stroke+' units',cfg.depth,cfg.burst,
      (['stars','rays','puffs','shards','halo','bolts'].filter(k=>cfg[k]).length+Number(cfg.motion!=='None'))+' on'];
    groups.forEach((g,i)=>g.textContent=marks[i]);
    [...$('presets').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(styles[i].preset===cfg.preset)));
    [...$('chips').children].forEach(el=>el.setAttribute('aria-pressed',String(el.textContent===cfg.word)));
    Stage.update({...cfg});
  }
  function commit(value,key=''){
    if(!key||key!==lastKey||performance.now()-lastTime>700){
      undo.push(cfg);if(undo.length>80)undo.shift();
    }
    lastKey=key;lastTime=performance.now();redo=[];cfg=value;syncAll();
  }
  function restore(from,to){
    if(!from.length)return;
    lastKey='';to.push(cfg);cfg=from.pop();syncAll();
  }
  $('undo').onclick=()=>restore(undo,redo);$('redo').onclick=()=>restore(redo,undo);
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.target.matches('input,select'))return;
    if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
      e.preventDefault();$(e.key==='y'||e.shiftKey?'redo':'undo').click();
    }else if(e.key===' '&&!e.target.matches('button')){e.preventDefault();Stage.play()}
  });
  const chooseWord=(word,key)=>{savedWord=true;commit({...cfg,word:word.toUpperCase().normalize('NFC')},key)};
  $('word').oninput=e=>chooseWord(e.target.value,'word');
  $('word').onchange=()=>lastKey='';
  $('keep').onchange=e=>savedWord=e.target.checked;
  $('safe').onchange=$('tier').onchange=()=>Stage.update(cfg);
  $('reset').onclick=()=>commit({...styles.find(s=>s.preset===cfg.preset).value,word:cfg.word});
  $('dice').onclick=()=>{
    const options=styles.filter((s,i)=>!$('presets').children[i].hidden).map(s=>s.value);
    const a=pick(options),b=pick(options);
    commit({...a,word:cfg.word||a.word,sub:'',font:pick(InkFonts.names),warp:pick(spec.warp[3]),
      seed:seed(),tilt:pick([-15,-8,6,-3]),jitter:8+Math.round(Math.random()*30),
      dots:b.dots,dotColor:b.dotColor,burst:b.burst,burstColor:b.burstColor,burstSeed:seed(),
      stars:b.stars,rays:b.rays,halo:b.halo,puffs:b.puffs,shards:b.shards,
      burstDots:b.burstDots,burstCore:b.burstCore,coreColor:b.coreColor,burstDotColor:b.burstDotColor,
      burstWidth:b.burstWidth,bolts:b.bolts,motion:b.motion,motionSize:b.motionSize,flairColor:b.flairColor});
  };
  function thumbnail(el,recipe){
    Art.vector(recipe).then(v=>{el.src=Art.data(v.svg)}).catch(e=>{el.alt=e.message});
  }
  for(const s of styles){
    const btn=document.createElement('button');btn.title=s.preset;
    btn.innerHTML='<div style="background:'+s.bg+'"><img alt=""></div><span>'+s.label+'</span>';
    thumbnail(btn.querySelector('img'),s.value);
    btn.onclick=()=>commit({...s.value,word:savedWord&&cfg.word.trim()?cfg.word:s.value.word});
    $('presets').append(btn);
  }
  // Keep the DOM order stable for old recipes and slot mappings.
  for(const tab of $('collectionFilter').children)tab.onclick=()=>{
    const list=Recipes.collections[tab.dataset.filter];
    for(const btn of $('collectionFilter').children)btn.setAttribute('aria-pressed',String(tab===btn));
    [...$('presets').children].forEach((btn,i)=>{
      btn.hidden=!list.includes(styles[i]);
      btn.style.order=list.indexOf(styles[i]);
    });
    $('presets').scrollLeft=0;
    $('presets').parentElement.scrollTop=0;
  };
  function chip(box,word){
    const btn=document.createElement('button');btn.textContent=word;
    btn.onclick=()=>{chooseWord(word);$('wordsDialog').close()};box.append(btn);
  }
  ['BANG!!','BOOOOM','KABOOM!','BONK!','SMACK!','POW!'].forEach(w=>chip($('chips'),w));
  Recipes.words.forEach(w=>chip($('allWords'),w));
  const more=document.createElement('button');more.textContent='All words';
  more.onclick=()=>$('wordsDialog').showModal();$('chips').append(more);
  $('load').onclick=()=>$('loadFile').click();
  $('save').onclick=()=>json({studio:1,recipe:cfg},'Comic_'+clean(cfg.word)+'.json');
  function parseRecipe(obj){
    const values={...Recipes.actionDefaults,...obj.recipe}, clean={};
    if(obj.studio!==1||!styles.some(s=>s.preset===values?.preset))throw Error('Choose a Comic Word Studio preset JSON.');
    for(const [key,def] of Object.entries(Recipes.classic)){
      const v=values[key], [, ,kind,lo,hi]=spec[key]||[];
      if(typeof v!==typeof def||kind==='select'&&!lo.includes(v)||kind==='color'&&!/^#[a-f0-9]{6}$/i.test(v)||
        kind==='range'&&(!(v>=lo&&v<=hi)||!Number.isFinite(v))||kind==='number'&&(!Number.isInteger(v)||v<0||v>999999)||
        typeof v==='string'&&v.length>(key==='sub'?18:40))throw Error('Invalid preset value for '+key);
      clean[key]=v;
    }
    return clean;
  }
  $('loadFile').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      if(f.size>64000)throw Error('Preset file too large.');
      const next=parseRecipe(JSON.parse(await f.text()));
      await Art.vector(next);savedWord=true;commit(next);toast('Preset loaded');
    }catch(error){toast(error.message)}
    e.target.value='';
  };

  // Cells hold copies, so later changes to the canvas never change a packed word.
  let slots=Array(16).fill(null),selected=0,history=[],drag=-1;
  function edit(next,index=selected){
    history.push(slots);if(history.length>30)history.shift();
    slots=next;selected=index;drawAtlas();
  }
  function swap(i,j){
    if(i===j||i<0||j<0||i>15||j>15)return;
    const next=slots.slice();[next[i],next[j]]=[next[j],next[i]];edit(next,j);
  }
  function select(index){
    selected=index;
    [...$('grid').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    $('slotTitle').textContent='Slot '+index+' · '+(slots[index]?.word||'Empty');
    $('clearSlot').disabled=$('useSlot').disabled=!slots[index];
    $('leftSlot').disabled=index===0;$('rightSlot').disabled=index===15;
  }
  function openAtlas(i){
    select(i);$('atlasDialog').showModal();
  }
  function drawAtlas(){
    const count=slots.filter(Boolean).length;
    $('count').textContent=count+' / 16 filled';
    $('clearAll').disabled=$('bake').disabled=!count;
    $('revert').disabled=!history.length;
    for(const box of [$('tray'),$('grid')]){
      box.replaceChildren();
      slots.forEach((s,i)=>{
        const btn=document.createElement('button');
        btn.title='Slot '+i+' · '+(s?.word||'Empty');
        btn.setAttribute('aria-label',btn.title);
        btn.innerHTML='<small>'+i+'</small>';
        if(s){
          const img=new Image();img.alt=s.word;img.draggable=false;
          thumbnail(img,s);btn.append(img);btn.className='filled';
        }else btn.insertAdjacentHTML('beforeend',icon('plus'));
        btn.draggable=!!s;
        btn.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move'};
        btn.ondragover=e=>{if(drag>=0){e.preventDefault();btn.classList.add('over')}};
        btn.ondragleave=()=>btn.classList.remove('over');
        btn.ondragend=()=>drag=-1;
        btn.ondrop=e=>{e.preventDefault();btn.classList.remove('over');swap(drag,i);drag=-1};
        btn.onclick=()=>box===$('grid')?select(i):openAtlas(i);
        box.append(btn);
      });
    }
    select(selected);
  }
  $('openAtlas').onclick=()=>openAtlas(selected);
  $('useSlot').onclick=()=>{savedWord=true;commit({...slots[selected]});$('atlasDialog').close()};
  $('putSlot').onclick=async()=>{
    try{const item={...cfg};await Art.vector(item);edit(slots.with(selected,item));$('slotTitle').textContent='Slot '+selected+' · '+item.word}
    catch(e){$('slotTitle').textContent=e.message}
  };
  $('clearSlot').onclick=()=>edit(slots.with(selected,null));
  $('clearAll').onclick=()=>edit(Array(16).fill(null),0);
  $('revert').onclick=()=>{slots=history.pop();drawAtlas()};
  $('leftSlot').onclick=()=>swap(selected,selected-1);
  $('rightSlot').onclick=()=>swap(selected,selected+1);
  $('fillPack').onclick=()=>{const t=$('batch').value;edit(Recipes.pack(t),0);$('packName').value=({New:'ActionComics','3D':'Comic3D'})[t]||t};
  $('add').onclick=async()=>{
    try{
      const item={...cfg};await Art.vector(item);
      const idx=slots.indexOf(null);
      if(idx<0){toast('Atlas full. Choose a slot to replace.');openAtlas(selected);return}
      edit(slots.with(idx,item),idx);toast('Added '+item.word+' to slot '+idx);
    }catch(error){toast(error.message)}
  };
  document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
  document.querySelectorAll('dialog').forEach(el=>el.addEventListener('click',e=>{
    if(e.target===el&&(e.clientX<el.getBoundingClientRect().left||e.clientX>el.getBoundingClientRect().right||e.clientY<el.getBoundingClientRect().top||e.clientY>el.getBoundingClientRect().bottom))el.close();
  }));
  let built=null,serial=0;
  function inspect(){
    if(!built)return;
    const level=+$('mip').value;
    let img=level?Pack.mip(built.preview,level):built.preview;
    if($('clip').checked)img=Pack.clip(img);
    const c=$('inspectCanvas');c.width=c.height=img.width;
    c.getContext('2d').drawImage(img,0,0);
    c.style.imageRendering=level>1?'pixelated':'auto';
    $('level').textContent=level;$('mip').style.setProperty('--pos',(level*20)+'%');
  }
  $('mip').oninput=$('clip').onchange=inspect;
  $('exportDialog').onclose=()=>{
    serial++;built=null;$('inspectCanvas').width=1;
    for(const id of ['png','svg','manifest','report'])$(id).onclick=null;
  };
  async function bake(atlas){
    const id=++serial;
    const list=atlas?slots:[cfg],size=Number(atlas?$('atlasSize').value:$('pngSize').value);
    const file=atlas?'T_VFX_ComicWords_'+clean($('packName').value)+'_BC':'T_VFX_'+clean(cfg.word)+'_BC';
    const safe=$('safe').checked;
    $('exportTitle').textContent=atlas?'Export atlas':'Export word';
    $('sizeField').hidden=$('svg').hidden=atlas;$('manifest').hidden=!atlas;
    $('mip').value=0;$('clip').checked=true;$('level').textContent='0';
    $('checkStatus').className='';$('checkStatus').textContent='Rendering…';
    $('metric').textContent='';
    const buttons=['png','svg','manifest','report'].map($);
    buttons.forEach(btn=>btn.disabled=true);
    built=null;$('inspectCanvas').width=1;
    if(!$('exportDialog').open)$('exportDialog').showModal();
    try{
      const result=await Pack.build(list,size,safe,(done,total)=>{
        if(serial===id)$('checkStatus').textContent='Checking cell '+done+' of '+total+'…';
      });
      if(id!==serial)return;
      built=result;inspect();
      const {manifest,check}=result, cell=manifest.cells[0];
      $('checkStatus').className='passed';
      $('checkStatus').textContent='✓  Mips 0–5 · borders clear';
      $('metric').textContent=[
        size+' × '+size+' · RGBA8',
        check.minPadding+' px minimum margin',
        atlas?list.filter(Boolean).length+' populated slots':cell.inkW+' × '+cell.inkH+' px ink',
        atlas?'4 × 4 · SubUV':cell.cardWidthMultiplier.toFixed(4)+'× card width',
        safe?'Hard alpha · 0.5':'Straight alpha'
      ].join('\n');
      $('png').onclick=()=>save(result.blob,file+'.png');
      $('manifest').onclick=()=>json(manifest,'Words_Manifest.json');
      $('report').onclick=()=>json(check,file+'_MipCheck.json');
      $('svg').onclick=async()=>save(new Blob([(await Art.vector(list[0])).svg],{type:'image/svg+xml'}),file+'.svg');
      buttons.forEach(btn=>btn.disabled=false);
    }catch(error){if(id===serial)$('checkStatus').textContent=error.message}
  }
  $('bake').onclick=()=>bake(true);$('export').onclick=$('pngSize').onchange=()=>bake(false);
  const initial=({'#new':'New','#3d':'3D'})[location.hash.toLowerCase()];
  if(initial){
    $('collectionFilter').querySelector('[data-filter="'+initial+'"]').click();
    cfg={...Recipes.collections[initial][0].value};
    $('batch').value=initial;
  }
  syncAll();drawAtlas();
  InkFonts.ready.then(()=>document.documentElement.dataset.loaded='yes').catch(error=>toast(error.message));
})();
