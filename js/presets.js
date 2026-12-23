// Every look is a complete, editable recipe. All geometry uses a 200-unit cap height.
(() => {
  const black='#0b0b0b', warm='#2c1e16';
  const base={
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
  window.Recipes={
    base, styles, teams, classic,
    words:'BANG!! BOOOOM KABOOM! KRAKOOM BADOOM THOOMP! BAM! BLAM! POW! BONK! SMACK! WHAM! KRUNCH! FWOOSH ZZZAP! KRSSH! THWIP! KRAAK! CRACK! PING! PANG THUD ZING TING POK TAK'.split(' '),
    pack(team){
      if(team==='Collection')return styles.map(s=>({...s.value}));
      const example=styles.find(s=>s.label===team).value;
      return 'KABOOM KRAKOOM BADOOM WHAM FWOOSH THOOM WHUMP BOOM BLAM BAM POW KRAK KRUNCH SMASH ZAP ZAK'.split(' ').map((word,i)=>({
        ...example,word,seed:55+i,tilt:[-9,-6,9,-7][i%4],warp:['Rising wedge','Arch','Wave','None'][i%4],jitter:6,
        rim:i>=8&&i<14?'Inside':'None',rimColor:'#ffe281',rimWidth:4
      }));
    }
  };
})();
