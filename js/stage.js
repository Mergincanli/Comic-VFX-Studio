// Illustrated 1080p street preview. Coordinates are in native pixels.
(() => {
  const $=id=>document.getElementById(id);
  const el=$('stage'), screen=$('canvas'), g=screen.getContext('2d');
  const scaleKeys=[[18,.03],[25,1.30],[30,1.20],[42,1],[135,1],[141,.91],[150,.46],[156,.01]];
  const yKeys=[[18,594.021],[30,588.745],[42,563.420],[84,535.499],[141,525.433],[156,521.212]];
  function sample(keys,t){
    if(t<=keys[0][0])return keys[0][1];
    for(let i=1;i<keys.length;i++){
      const [x,y]=keys[i],[a,b]=keys[i-1];
      if(t<=x)return b+(y-b)*(t-a)/(x-a);
    }
    return keys.at(-1)[1];
  }
  let bg='Pop',last='Sun',asset=null,frame=84,speed=1,request=0,stamp=0,native=false;
  const street=()=>bg==='Sun'||bg==='Shade';
  // This paper print is stage dressing, never part of a word texture.
  const poster=Art.canvas(1920,1080);
  const paper={};
  // The ink is exported independently. These five paper palettes only affect Pop art.
  const palettes={
    'Voltage ZAP!':['#fffccc','#ffe088','#f68755','#e5552982','#fffde899','#91294230'],
    'Bubble POP!':['#fffcf2','#ffe0ea','#ff94c7','#fa6d9d4f','#fffde690','#c51e7b35'],
    'Solar BLAM!':['#ffdc87','#ef4d4d','#64174b','#6f164e70','#ffb04eab','#5e153856'],
    'Orbit ZOOM!':['#6551c1','#39257d','#131037','#618bdf3c','#e4deff4a','#0d0e5130'],
    'Chrome CRASH!':['#fff5ff','#e1b5ff','#9761dd','#7d37c65c','#fff0ff96','#661c8b32']
  };
  function popPaper(recipe){
    if(!Recipes.styles.slice(Recipes.originalCount).some(s=>s.preset===recipe.preset))return poster;
    const type=palettes[recipe.preset]?recipe.preset:recipe.preset==='Ruby BOOM'?'ruby':'ivory';
    if(!paper[type]){
      paper[type]=Art.canvas(1920,1080);
      print(paper[type],type);
    }
    return paper[type];
  }
  function print(sheet=poster,type='classic'){
    const p=sheet.getContext('2d'), ruby=type==='ruby', classic=type==='classic';
    p.translate(960,540);
    const grad=p.createRadialGradient(0,0,20,0,0,1120);
    const theme=palettes[type],space=type==='Orbit ZOOM!';
    const colors=theme||(classic?['#ff9342','#fc4524','#c71f23']:ruby?['#fffcf2','#f6ebdf','#a29eac']:['#fffefa','#fff7e2','#f2d5a5']);
    grad.addColorStop(0,colors[0]);grad.addColorStop(.55,colors[1]);grad.addColorStop(1,colors[2]);
    p.fillStyle=grad;p.fillRect(-960,-540,1920,1080);
    let seed=3542;
    const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const count=space?0:classic?38:29;
    for(let i=0;i<count;i++){
      p.save();p.rotate(i*2*Math.PI/count);
      const rays=theme?[[42+55*r(),theme[3],135+r()*150],[6+17*r(),theme[4],265+r()*330]]:
        classic?[[60+48*r(),'#86173945',42],[4+r()*23,'#ffd6784a',290+r()*430]]:
        [[37+58*r(),ruby?'#cd2833cb':'#dea46235',110+r()*190],[4+12*r(),ruby?'#6825339a':'#cd87293b',380+r()*390]];
      for(const [w,c,d] of rays){
        p.beginPath(); p.moveTo(d,0);p.lineTo(1150,-w);p.lineTo(1150,w);p.fillStyle=c;p.fill();
        p.rotate(.085);
      }p.restore();
    }
    if(space){
      p.rotate(-.21);
      for(let i=0;i<320;i++){
        const x=r()*2200-1100,y=r()*1520-760;
        p.fillStyle=['#ffffffbc','#f9abef99','#8093ffc4'][i%3];
        if(i%6===0){
          p.beginPath();p.moveTo(x,y);p.lineTo(x-72-r()*320,y+3);p.lineTo(x,y+5);p.fill();
        }else{
          p.beginPath();p.arc(x,y,1+r()*3,0,Math.PI*2);p.fill();
          if(i%11===0){p.fillRect(x-2,y-13,4,26);p.fillRect(x-10,y-2,20,4)}
        }
      }
    }else p.rotate(-.16);
    for(let x=-1100;x<1120;x+=16)for(let y=-760;y<800;y+=16){
      const offset=Math.hypot(x*.84,y);
      const size=Math.max(0,1-Math.abs(offset-424)/232)*6+Math.max(0,(offset-685)/260)*5;
      if(size<.7)continue;
      p.beginPath();p.arc(x,y,size,0,Math.PI*2);
      p.fillStyle=theme?theme[5]:classic?(offset>675?'#80112c52':'#9f08274f'):(ruby?'#30192e2b':'#9a552421');p.fill();
    }
    const px=p.getImageData(0,0,1920,1080);
    for(let i=0;i<px.data.length;i+=4){const noise=r()*12-6;for(let j=0;j<3;j++)px.data[i+j]+=noise}
    p.putImageData(px,0,0);
  }
  function draw(){
    const game=street();
    if(game){
      if(screen.width!==1920||screen.height!==1080){screen.width=1920;screen.height=1080}
    }else{
      const k=Math.min(devicePixelRatio*1.35,2.25,3000/Math.max(el.clientWidth,el.clientHeight));
      screen.width=Math.max(2,Math.round(el.clientWidth*k));screen.height=Math.max(2,Math.round(el.clientHeight*k));
    }
    const w=screen.width,h=screen.height;
    g.clearRect(0,0,w,h);
    if(game){
      g.drawImage(streetView(bg==='Shade'),0,0);
    }else if(bg==='Pop'){
      const k=Math.max(w/1920,h/1080);
      g.drawImage(asset?.paper||poster,w/2-960*k,h/2-540*k,1920*k,1080*k);
    }
    if(!asset)return;
    const aspect=asset.aspect;
    const k=game?((frame>=18&&frame<156)?sample(scaleKeys,frame):0):1;
    const width=game?1.05520958*Number($('tier').value)*k/asset.inkFraction:Math.min(w*.87,h*.83*aspect);
    const height=width/aspect;
    g.save();
    g.translate(game?1046.527:w/2,game?sample(yKeys,frame):h/2);
    if(game)g.rotate(5*Math.PI/180);
    if(k>0)g.drawImage(asset.img,-width/2,-height/2,width,height);
    g.restore();
  }
  function setFrame(t){
    frame=t;$('time').value=t;$('clock').textContent=(t/300).toFixed(3)+' s';
    $('time').style.setProperty('--pos',(t/156*100)+'%');
    draw();
  }
  function fit(v){
    native=v;el.classList.toggle('native',native&&street());
    $('native').setAttribute('aria-pressed',String(native));
    $('fit').setAttribute('aria-pressed',String(!native));
    if(native){el.scrollLeft=960-el.clientWidth/2;el.scrollTop=676-el.clientHeight/2}
  }
  function stop(){
    cancelAnimationFrame(request);request=0;
    $('play').classList.remove('playing');
    $('play').lastChild.textContent='Test pop';
  }
  function setBg(value){
    stop();
    bg=value;el.dataset.bg=value;
    if(street())last=bg;
    $('nativeControls').hidden=!street();
    for(const btn of $('backgrounds').children)btn.setAttribute('aria-pressed',String(btn.dataset.bg===value));
    setFrame(84);fit(false);
  }
  function play(){
    if(request){stop();setFrame(84);return}
    if(!street())setBg(last);

    $('play').classList.add('playing');$('play').lastChild.textContent='Stop';
    let start;
    const loop=now=>{
      if(!start)start=now;
      const t=Math.round((now-start)*.3*speed);
      if(t<156){setFrame(t);request=requestAnimationFrame(loop)}
      else if(t<238){setFrame(156);request=requestAnimationFrame(loop)}
      else {stop();setFrame(84)}
    };
    request=requestAnimationFrame(loop);
  }
  async function update(c){
    const id=++stamp;
    stop();
    try{
      const {svg,aspect,box,inkFraction}=await Art.vector(c);
      let img=await Art.load(svg);
      if($('safe').checked){
        const width=Math.round(440*Math.min(1,aspect)), height=Math.max(1,Math.round(width/aspect));
        const raw=Art.canvas(width,height);raw.getContext('2d').drawImage(img,0,0,width,height);
        img=Pack.clip(raw);
      }
      if(id!==stamp)return;
      asset={img,aspect,inkFraction,paper:popPaper(c)};$('problem').hidden=true;
      const factor=$('tier').value*1.05520958/(box[2]*inkFraction),issues=[];
      if(c.dots&&Math.min(c.spacing,c.dotSize*(c.dotMode==='Uniform'?1:.24))*factor<1.5)issues.push('fine dots');
      if(['Ink flash','Cloud','Orbit'].includes(c.burst)&&c.burstDots&&Math.min(c.burstDotSize,c.burstSpacing*.96)*c.badgeSize/100*factor<1.5)issues.push('burst dots');
      if(c.depth==='Layered 3D'&&c.bandWidth&&Math.hypot(c.dx,c.dy)*c.bandWidth/100*factor<1.5)issues.push('side stripe');
      if(c.motion!=='None'&&4*c.motionSize/100*factor<1.5)issues.push('accents');
      if(c.stroke*factor<1.5)issues.push('ink');
      if(c.rim!=='None'&&c.rimWidth*factor<1.5)issues.push('rim');
      const safe=$('safe').checked;
      $('advice').classList.toggle('warn',safe&&!!issues.length);
      $('advice').textContent=(safe?'Clip 0.5. ':'')+(issues.length?'Check '+issues.join(', ')+' below 1.5 px at 34.7 m.':safe?'Hard alpha on PNGs. Check mips before import.':'Straight alpha with edge dilation.');
      setFrame(84);
    }catch(error){
      if(id!==stamp)return;
      asset=null;$('problem').hidden=false;$('problem').textContent=error.message;draw();
    }
  }
  print();
  for(const [name,title] of Object.entries({Pop:'Pop art',Clear:'Transparent',Paper:'Paper',Tan:'Tan',Sun:'Sun',Shade:'Shade'})){
    const btn=document.createElement('button');
    btn.dataset.bg=name;btn.title=title+(name==='Sun'||name==='Shade'?' · 34.7 m illustrated street':'');
    btn.innerHTML='<i></i><span>'+title+'</span>';btn.setAttribute('aria-label',title);
    btn.onclick=()=>setBg(name);$('backgrounds').append(btn);
  }
  $('play').onclick=play;
  $('slow').onclick=()=>{speed=speed===1?.2:1;$('slow').textContent=speed+'×'};
  $('time').oninput=e=>{const t=+e.target.value;stop();if(!street())setBg(last);setFrame(t)};
  $('fit').onclick=()=>fit(false);$('native').onclick=()=>fit(true);
  $('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.querySelector('.desk').requestFullscreen();
  new ResizeObserver(()=>{draw();if(native)fit(true)}).observe(el);


  setBg('Pop');
  window.Stage={update,setBg,play};
})();
