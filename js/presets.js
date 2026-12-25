// Every look is a complete, editable recipe. All geometry uses a 200-unit cap height.
(() => {
  const black='#0b0b0b', warm='#2c1e16';
  // Defaults are neutral for pre-collection JSON files and for the original 16 recipes.
  const actionDefaults={
    finish:'None',edgeTint:'#fff5dc',edgeSize:7,burstWidth:96,burstDots:false,burstDotColor:'#07545c',
    burstDotSize:6,burstSpacing:13,burstCore:false,coreColor:'#ffcd22',bolts:false,
    motion:'None',motionSize:100,bandColor:'#ffb834',bandWidth:18,wall:'Stripe'
  };
  const base={
    ...actionDefaults,
    word:'BANG!!', sub:'', font:'Bangers', warp:'None', bend:45, tilt:-8, slant:0, width:100, tracking:0, jitter:8, seed:37, boost:106,
    fill:'Gradient 3', top:'#ffde43', mid:'#ff9821', bottom:'#ff3514', split:50, wave:0,
    dots:false, dotMode:'Bottom heavy', dotSize:6, spacing:8, angle:18, dotColor:'#ef3012', gloss:false, surface:'None',
    ink:black, stroke:8, rim:'None', rimWidth:6, rimColor:'#fff7db',
    depth:'Swept block', dx:13,dy:18, shadow:black,
    burst:'None', spikes:13, jag:60, turn:0, burstSeed:316, burstColor:'#ffffff', border:black, badgeSize:100,
    stars:false, rays:false, puffs:false, shards:false, halo:false, flairColor:'#ffc422'
  };
  for (const id of ['stars','rays','puffs','shards','halo']) {
    base[id+'Count']=6;
    base[id+'Seed']=823;
  }
  const styles=[];
  function make(preset,label,word,bg,options){
    const value={...base,...options,preset,word};
    styles.push({preset,label,bg,value});
    return value;
  }
  const classic=make('Classic BANG!!','Classic','BANG!!','#ffd748',{
    warp:'Rising wedge', bend:32, tilt:-9, slant:-5, width:102, tracking:2, jitter:2, boost:101,
    top:'#ffe94e',mid:'#ffac1d',bottom:'#ff3c14',dots:true,dotSize:7,spacing:7.6,angle:12,dotColor:'#f53b14',
    stroke:5.5,dx:19,dy:24,badgeSize:84,turn:5,burst:'Classic flash',spikes:11,burstSeed:214,jag:40
  });
  const fire=make('Shamble Fire','Shamble Fire','BOOOOM','#efe5d2',{
    warp:'Wave',bend:42,tilt:-6,slant:-1,width:98,jitter:16,tracking:-6,seed:159,ink:warm,stroke:10,dx:1,dy:8,shadow:warm,
    top:'#eb1915',mid:'#ee5a1f',bottom:'#ffd43b',rim:'Inside',rimWidth:5,rimColor:'#ffec32'
  });
  make('Shamble Fire + Burst','Fire + Burst','BAM!','#efe5d2',{...fire,burst:'Fire',burstColor:'#ee5a1f',border:warm,
    spikes:15,jag:87,bend:24,tilt:-10,top:'#ffd43b',mid:'#ffac24',bottom:'#ee5a1f',tracking:2,seed:12,gloss:true});
  make('Pop Art · Double','Double Pop','POW!','#ffb632',{...classic,sub:'COMIC',stroke:10,dotColor:'#431c21',rim:'Inside',
    rimWidth:3,gloss:true,tilt:-12,boost:104,spikes:9,badgeSize:100,depth:'Hard drop'});
  const faction={font:'Bungee',width:80,warp:'Rising wedge',bend:23,slant:12,tilt:-9,tracking:-4,jitter:2,fill:'Split',top:'#ffffff',
    ink:'#15121e',depth:'Team copy',dx:14,dy:20,stroke:10,split:50};
  const teams=[
    ['Soviets','KABOOM','#ff2e63','#940e0e'],['Allies','KRAKOOM','#8ae0ff','#164ea8'],['Empire','THOOM','#c24bff','#600060']
  ];
  for (const [t,w,bottom,shadow] of teams) make('Faction Split · '+t,t,w,'#b5a582',{...faction,bottom,shadow});
  make('Gun Hit Neutral','Gun Hit','PANG','#b5a582',{...faction,font:'Lilita One',bottom:'#e2ccad',shadow:'#211d25',width:90,tilt:-8,dx:9,dy:10,stroke:12,depth:'Hard drop'});
  make('Melee BONK!','Melee BONK','BONK!','#ffd746',{
    font:'Titan One',width:84,slant:7,warp:'Bulge',bend:40,jitter:22,tracking:-6,tilt:-8,
    fill:'Solid',top:'#ffffff',ink:'#10111c',stroke:11,dx:9,dy:16,shadow:'#073691',burst:'Spiky badge',burstColor:'#179dff',
    stars:true,rays:true,halo:true,flairColor:'#ffb500',spikes:16,starsCount:5,raysCount:4,haloCount:7
  });
  make('Melee SMACK!','Melee SMACK','SMACK!','#81c9dd',{
    font:'Luckiest Guy',width:78,warp:'Arch',bend:40,slant:17,tilt:-11,jitter:17,tracking:1,top:'#fff345',bottom:'#ffb110',fill:'Gradient 2',
    dots:true,dotColor:'#f75a21',dotSize:5,spacing:10,depth:'Hard drop',dx:14,dy:19,burst:'Classic flash',spikes:15,
    puffs:true,shards:true,puffsCount:5,shardsCount:9,flairColor:'#ff4833',stroke:8
  });
  make('Elemental · Lightning','Lightning','ZZZAP!','#d7ecf6',{
    surface:'Lightning',ink:'#282545',shadow:'#641733',top:'#24efff',mid:'#74b6d2',bottom:'#fd1f21',
    rim:'Inside',rimWidth:5,rimColor:'#ffffff',stroke:9,warp:'Rising wedge',jitter:22,dx:-4,dy:10,slant:6,seed:104
  });
  make('Elemental · Cryo Ice','Cryo Ice','KRSSH!','#b7d7e3',{
    surface:'Ice',ink:'#19516d',shadow:'#19516d',top:'#edffff',mid:'#88d6f3',bottom:'#4699bc',
    gloss:true,rim:'Inside',rimWidth:6,rimColor:'#c9f8ff',warp:'Arch',bend:30,jitter:18,dx:2,dy:7
  });
  make('Elemental · Psionic','Psionic','THWIP!','#e4cdea',{
    ink:'#351334',shadow:'#351334',fill:'Split',top:'#f52d85',bottom:'#a61871',wave:9,split:54,rim:'Inside',
    rimWidth:5,rimColor:'#ff8bc3',warp:'Bulge',bend:28,gloss:true,dx:4,dy:9
  });
  make('Material · Wood','Wood','KRAAK!','#f6dfbb',{
    surface:'Wood',ink:warm,shadow:warm,top:'#ffdb78',mid:'#ffb64f',bottom:'#cf6e24',warp:'Arch',
    bend:22,stroke:8,dx:4,dy:10,slant:1,jitter:20,tracking:3
  });
  make('Material · Stone','Stone','CRACK!','#dad6cb',{
    surface:'Stone',ink:warm,shadow:warm,top:'#ffebbc',mid:'#efc385',bottom:'#c48858',warp:'Wave',
    bend:23,stroke:8,dx:3,dy:9,jitter:22,gloss:true,tracking:3
  });
  make('Material · Gold Metal','Gold Metal','PING!','#f5e6ca',{
    surface:'Gold',ink:warm,shadow:warm,top:'#d58b13',mid:'#fffce6',bottom:'#ffdf52',rim:'Inside',
    rimWidth:5,rimColor:'#fff5ab',stroke:8,dx:4,dy:9,tilt:-12,gloss:true
  });
  const originalCount=styles.length;
  const paper='#fff9eb', carbon='#181422';
  const line={font:'Lilita One',ink:carbon,stroke:7,depth:'None',shadow:carbon,tilt:-12,slant:9,
    jitter:9,tracking:6,fill:'Gradient 2',top:'#ffdb47',bottom:'#ffb634',finish:'Edge light',
    edgeSize:6,edgeTint:'#fffbe5',border:carbon,burstWidth:81,flairColor:'#ffd035'};
  make('Ruby BOOM','Ruby 3D','BOOM','#e9dfdb',{
    font:'Bangers',width:116,tracking:4,warp:'Rising wedge',bend:16,jitter:5,seed:453,slant:6,tilt:-9,
    fill:'Gradient 3',top:'#ffc6c6',mid:'#ff383c',bottom:'#f31025',stroke:4.5,ink:'#311824',
    dots:true,dotMode:'Top heavy',dotSize:3.5,spacing:7,angle:38,dotColor:'#ed1b35',
    finish:'Edge light',edgeTint:'#fff8eb',edgeSize:8,depth:'Cut bevel',dx:24,dy:32,shadow:'#b41228',
    burst:'Ink flash',spikes:13,jag:54,turn:5,burstWidth:69,badgeSize:107,burstColor:'#e71d29',border:carbon,
    burstCore:true,coreColor:'#ffcc1e',burstDots:true,burstDotColor:'#fc8d1c',burstDotSize:5,burstSpacing:12,
    bolts:true,flairColor:'#ffda2e',motion:'Twinkles',motionSize:110
  });
  make('Comet WHAM!','Comet','WHAM!',paper,{
    ...line,tilt:-15,warp:'Arch',bend:13,width:94,burst:'Ink flash',spikes:13,burstSeed:12,turn:14,
    jag:31,burstWidth:77,badgeSize:103,motion:'Star trails',seed:219
  });
  make('Cherry BOOM!','Cherry Pop','BOOM!',paper,{
    ...line,top:'#ff603f',bottom:'#e62d2b',tilt:-14,slant:9,stroke:6,tracking:5,
    depth:'Swept block',dx:-16,dy:15,burst:'Ink flash',burstSeed:98,turn:9,spikes:10,
    burstWidth:76,jag:52,badgeSize:99,motion:'Smoke trails',edgeSize:5
  });
  make('Express BOOM!','Express','BOOM!','#fff2c9',{
    ...line,tilt:-5,width:102,slant:11,seed:130,jitter:6,stroke:7.5,tracking:3,
    depth:'Swept block',dx:10,dy:14,motion:'Speed bars',motionSize:95
  });
  make('Skyline ZAP!','Skyline','ZAP!','#dff2fd',{
    ...line,font:'Bangers',width:123,tracking:9,slant:-6,top:'#65ceff',bottom:'#2d89df',
    tilt:-13,seed:250,jitter:12,stroke:6,motion:'Underlines',edgeSize:7,boost:111
  });
  make('Echo POW!','Echo','POW!',paper,{
    ...line,font:'Luckiest Guy',top:'#ffe366',bottom:'#ffbf31',tilt:-11,jitter:15,slant:5,seed:709,
    finish:'Inlaid ink',edgeTint:'#251929',edgeSize:11,motion:'Kick lines',tracking:10,stroke:5.5
  });
  make('Overprint POW!','Overprint','POW!','#fff0e5',{
    ...line,font:'Luckiest Guy',tilt:-7,slant:7,seed:161,jitter:15,stroke:6,tracking:8,finish:'None',
    depth:'Offset ink',dx:12,dy:13,top:'#ff674f',bottom:'#e42825',
    burst:'Ink flash',burstWidth:77,burstSeed:444,spikes:12,turn:8,jag:48,motion:'Star & smoke',motionSize:90
  });
  make('Teal WHAM','Teal Flash','WHAM','#f3e7d0',{
    font:'Luckiest Guy',width:98,tilt:-4,slant:7,warp:'Bulge',bend:16,jitter:16,seed:235,tracking:5,
    ink:'#15131f',stroke:10,fill:'Gradient 2',top:'#fff55a',bottom:'#ffbd11',finish:'Edge light',
    edgeTint:'#fff8a0',edgeSize:4,depth:'Swept block',dx:8,dy:19,shadow:'#15131f',
    burst:'Ink flash',burstColor:'#28dfc1',spikes:16,burstWidth:99,burstSeed:312,border:'#15131f',
    burstDots:true,burstDotColor:'#057671',burstDotSize:7,burstSpacing:14,jag:73,turn:6,
    badgeSize:113,motion:'Twinkles',flairColor:'#ffcf23',motionSize:94
  });
  // Ruby belongs to both collections. Keep the older indices and packs stable.
  const depthStart=styles.length;
  const pop={
    depth:'Layered 3D',finish:'Sculpted',stroke:6,edgeSize:9,edgeTint:'#fffef1',fill:'Gradient 3',
    burst:'Ink flash',burstWidth:79,burstCore:true,burstDots:true,burstDotSize:5,burstSpacing:13
  };
  make('Voltage ZAP!','Voltage','ZAP!','#ffe383',{
    ...pop,font:'Bungee',width:96,slant:11,warp:'Rising wedge',bend:26,tilt:-11,jitter:5,tracking:6,seed:857,
    top:'#cbffff',mid:'#22cbff',bottom:'#0067f8',ink:'#131637',shadow:'#3013a0',dx:24,dy:38,
    bandColor:'#43eaff',bandWidth:17,dots:true,dotMode:'Bottom heavy',dotColor:'#0953dc',spacing:9,dotSize:5,
    burstColor:'#ff6a12',border:'#19132e',coreColor:'#ffe733',burstDotColor:'#ff9d14',burstSeed:245,
    spikes:14,jag:72,badgeSize:107,turn:5,motion:'Voltage',flairColor:'#fff132',motionSize:102
  });
  make('Bubble POP!','Bubblegum','POP!','#a6f6ed',{
    ...pop,font:'Titan One',width:97,warp:'Bulge',bend:28,slant:5,tilt:-6,tracking:5,seed:63,jitter:19,boost:114,
    surface:'Candy',top:'#ff9ce3',mid:'#ff42ab',bottom:'#eb0072',ink:'#3b104b',dx:-20,dy:31,shadow:'#7f1bc2',
    bandColor:'#ff95ec',bandWidth:24,edgeSize:10,edgeTint:'#fff2fa',burst:'Cloud',burstWidth:85,
    burstColor:'#33dbcf',coreColor:'#b9fff4',border:'#331540',burstDotColor:'#38dfca',burstDotSize:6,
    spikes:11,jag:44,turn:7,badgeSize:96,burstSeed:69,motion:'Bubbles',flairColor:'#ff80dc'
  });
  make('Solar BLAM!','Solar Flare','BLAM!','#ffb18e',{
    ...pop,font:'Bowlby One SC',width:82,warp:'Arch',bend:45,slant:7,tilt:-5,jitter:7,tracking:14,seed:419,
    top:'#ffffa6',mid:'#ffcd18',bottom:'#ff7300',ink:'#301329',shadow:'#990b27',dx:17,dy:39,
    bandColor:'#ff8127',bandWidth:22,wall:'Twin stripes',edgeTint:'#fffddd',surface:'Sunburst',burstWidth:81,burstSeed:172,
    burstColor:'#cf1539',coreColor:'#ff5e19',burstDotColor:'#f42a19',border:'#301329',spikes:15,
    jag:89,turn:-4,badgeSize:113,motion:'Embers',flairColor:'#ffd123',motionSize:96
  });
  make('Orbit ZOOM!','Orbit','ZOOM!','#bdd1ff',{
    ...pop,font:'Lilita One',width:102,warp:'Rising wedge',bend:39,slant:22,tilt:-12,tracking:5,jitter:4,seed:99,
    top:'#f7ff9a',mid:'#5affac',bottom:'#00bbaa',ink:'#141842',shadow:'#2823a8',dx:-37,dy:22,
    bandColor:'#fc6bcc',bandWidth:21,edgeTint:'#f5ffe7',surface:'Candy',burst:'Orbit',burstWidth:87,
    burstColor:'#7537ed',coreColor:'#3b21a8',burstDotColor:'#8556f6',border:'#171431',spikes:10,
    badgeSize:107,turn:6,motion:'Comets',flairColor:'#ffdd39',motionSize:100
  });
  make('Chrome CRASH!','Chrome','CRASH!','#f1b6ed',{
    ...pop,font:'Luckiest Guy',width:88,warp:'Bulge',bend:16,slant:9,tilt:-7,jitter:17,tracking:6,seed:524,
    top:'#5ea3ff',mid:'#5544b8',bottom:'#d9fcff',ink:'#191333',shadow:'#352078',dx:24,dy:35,
    bandColor:'#e07aff',wall:'Polished',bandWidth:30,edgeSize:8,edgeTint:'#ffffff',surface:'Mirror',burstWidth:84,
    burstColor:'#8c32da',coreColor:'#ff3c97',border:'#201238',burstDotColor:'#da1287',burstSeed:707,
    jag:73,spikes:14,turn:5,badgeSize:113,motion:'Diamonds',flairColor:'#8aeaff'
  });
  const collections={
    All:styles, Original:styles.slice(0,originalCount), New:styles.slice(originalCount,depthStart),
    '3D':[...styles.slice(depthStart),styles[originalCount]]
  };
  window.Recipes={
    base, styles, teams, classic, originalCount, actionDefaults, collections,
    words:'BANG!! BOOOOM KABOOM! KRAKOOM BADOOM THOOMP! BAM! BLAM! POW! BONK! SMACK! WHAM! KRUNCH! FWOOSH ZZZAP! KRSSH! THWIP! KRAAK! CRACK! PING! PANG THUD ZING TING POK TAK BOOM BOOM! ZAP! POP! ZOOM! CRASH!'.split(' '),
    pack(team){
      if(team==='Collection')return styles.slice(0,originalCount).map(s=>({...s.value}));
      if(team==='New'||team==='3D'){
        const group=collections[team];
        return Array.from({length:16},(_,i)=>group[i]?{...group[i].value}:null);
      }
      const example=styles.find(s=>s.label===team).value;
      return 'KABOOM KRAKOOM BADOOM WHAM FWOOSH THOOM WHUMP BOOM BLAM BAM POW KRAK KRUNCH SMASH ZAP ZAK'.split(' ').map((word,i)=>({
        ...example,word,seed:55+i,tilt:[-9,-6,9,-7][i%4],warp:['Rising wedge','Arch','Wave','None'][i%4],jitter:6,
        rim:i>=8&&i<14?'Inside':'None',rimColor:'#ffe281',rimWidth:4
      }));
    }
  };
})();
