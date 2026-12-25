// One vector scene feeds the live canvas, outline SVG and both texture sizes.
(() => {
  'use strict';
  const n=x=>Math.round(x*100)/100, rad=d=>d*Math.PI/180, tau=2*Math.PI;
  const {sin,cos,min,max,abs}=Math;
  const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pts=points=>points.map(([x,y])=>n(x)+','+n(y)).join(' ');
  const path=(d,fill,stroke='none',w=0,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
  const poly=(p,...args)=>path('M'+pts(p)+'Z',...args);
  const rect=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const use=(id,fill,stroke='none',w=0,x=0,y=0,extra='')=>
    `<use xlink:href="#${id}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" x="${n(x)}" y="${n(y)}" ${extra}/>`;
  const gradient=(id,stops,attr='x1="0" x2="0" y1="0" y2="1"')=>
    `<linearGradient id="${id}" ${attr}>${stops.map(([offset,color])=>`<stop offset="${offset}" stop-color="${color}"/>`).join('')}</linearGradient>`;
  const canvas=(width,height=width)=>Object.assign(document.createElement('canvas'),{width,height});
  const data=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  async function load(svg) {
    const img=new Image();
    img.src=data(svg);
    await img.decode();
    return img;
  }

  // Cut material-specific shapes into the silhouette itself, before adding ink.
  function textureContour(d,surface,R) {
    if(!['Lightning','Wood','Stone','Ice'].includes(surface))return d;
    let x,y;
    return d.replace(/[MLQC][^MLQCZ]+/g,command=>{
      const v=command.slice(1).trim().split(/\s+/).map(Number);
      const a=x,b=y;
      x=v.at(-2);y=v.at(-1);
      const len=Math.hypot(x-a,y-b);
      if(command[0]==='M'||len<22||command[0]==='C')return command;
      if(surface==='Ice')return 'L '+x+' '+y+' ';
      const u=(x-a)/len,w=(y-b)/len;
      const p=(t,z)=>[a+u*t-w*z,b+w*t+u*z];
      let points=[];
      if(surface==='Lightning'){
        const count=Math.ceil(len/44);
        for(let i=0;i<count;i++){
          const t=len*(i+.58)/count;
          points.push(p(t+7,-7),p(t-4,6));
        }
      }else if(surface==='Wood'){
        const t=len*(.36+R()*.33),side=R()>.5?1:-1;
        points.push(p(t-4,0),p(t+side*17,-7-R()*6),p(t+3,1));
      }else{
        if(R()>.52)return command;
        const t=len*.5;
        points.push(p(t-9,0),p(t-2,7+R()*5),p(t+4,3),p(t+8,0));
      }
      return 'L '+pts([...points,[x,y]])+' ';
    });
  }
  function letters(c) {
    const rand=rng(c.seed), h=InkFonts.glyph(c.font,'H'), scale=200/(h.yMax-h.yMin);
    const sx=scale*c.width/100;
    let pen=0;
    const chars=Array.from(c.word.trim().toUpperCase());
    const texture=rng(c.seed+220);
    const glyphs=chars.map((ch,i)=>{
      if(i)pen+=InkFonts.kern(c.font,chars[i-1],ch)*sx;
      const g=InkFonts.glyph(c.font,ch);
      if(!g) throw Error('This face has no “'+ch+'”. Try another letter or font.');
      const adv=g.advance*sx*(ch==='!'?Math.sqrt(c.boost/100):1);
      const center=pen+adv/2;
      pen+=adv+c.tracking;
      return {ch,g,center};
    });
    const length=max(1,pen-c.tracking), f=c.bend/100, jit=c.jitter/100;
    const bounds={x:Infinity,y:Infinity,X:-Infinity,Y:-Infinity};
    const shapes=glyphs.map(({ch,g,center})=>{
      const t=center/length, a=rad((rand()-.5)*36*jit);
      const dy=(rand()-.5)*90*jit;
      const scaleY=(ch==='!'?c.boost/100:1)*(1+(rand()-.5)*.62*jit);
      const scaleX=(1+(rand()-.5)*.28*jit)*(ch==='!'?Math.sqrt(c.boost/100):1);
      const ay=c.warp==='Wave'?sin(t*2.7*tau+.3)*51*f:c.warp==='Arch'?cos(t*tau)*53*f:0;
      function mapPoint(x,y) {
        const u=(x-g.advance/2)*sx*scaleX;
        const v=((y-h.yMax)*scale+100)*scaleY;
        let X=center-length/2+u*cos(a)-v*sin(a)-Math.tan(rad(c.slant))*v;
        let Y=dy+ay+v*cos(a)+u*sin(a);
        // Apply perspective to contour points, including the Bézier handles.
        if(c.warp==='Rising wedge')Y*=1+f*X/length*.95;
        if(c.warp==='Bulge')Y*=1+.78*f*cos(X*tau/length);
        bounds.x=min(bounds.x,X);bounds.y=min(bounds.y,Y);
        bounds.X=max(bounds.X,X);bounds.Y=max(bounds.Y,Y);
        return n(X)+' '+n(Y);
      }
      const d=g.d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g,(_,x,y)=>mapPoint(+x,+y));
      return {d:textureContour(d,c.surface,texture),x:center-length/2,y:dy+ay,w:g.advance*sx};
    });
    if(!Number.isFinite(bounds.x))throw Error('Type a sound word first.');
    return {shapes,...bounds};
  }

  // The cutouts, colour facets and specular flashes are clipped by the actual contours.
  function skin(c,row){
    const r=rng(c.seed+824), ink=c.ink;
    let out='';
    for(const {x,y,w} of row.shapes){
      let s='';
      if(c.surface==='Wood'){
        for(let i=0;i<17;i++){
          const a=(r()-.5)*w*1.35, b=(r()-.5)*260, len=32+r()*120;
          s+=poly([[a,b],[a+6,b+len*.5],[a-14,b+len],[a-1,b+len*.55]],i%2?'#8f381d':'#fff0a5','none',0,'opacity=".58"');
        }
        for(const sign of [-1,1]){
          const tx=(r()-.5)*w*.6;
          s+=poly([[tx-9,sign*145],[tx+3,sign*78],[tx+16,sign*59],[tx+11,sign*91],[tx+25,sign*145]],ink);
        }
      }
      if(c.surface==='Stone'||c.surface==='Lightning'){
        const electric=c.surface==='Lightning';
        for(const side of [-1,1]){
          const a=(r()-.5)*w*.76, b=side*(r()*45+2);
          const points=[[a-41,side*152],[a-6,side*87],[a-16,side*74],[a+8,b],[a-2,side*60],[a+13,side*71],[a+1,side*83],[a-11,side*152]];
          s+=poly(points,electric?'#fff':ink,electric?'#b0efff':ink,electric?2:0);
          s+=poly([[a+5,side*80],[a+40,side*51],[a+22,side*73]],electric?'#fff':'#fff1c3');
        }
        if(!electric)for(let k=0;k<13;k++){
          const a=(r()-.5)*w, b=r()*225-105;
          s+=poly([[a,b],[a+5+r()*8,b+3],[a+2,b+6]],r()>.5?'#915e3f':'#fff1d2','none',0,'opacity=".45"');
        }
      }
      if(c.surface==='Ice'){
        const cx=(r()-.5)*w*.4,cy=(r()-.5)*90;
        const p=[[-w*.51,-138],[-w*.12,-128],[w*.45,-115],[w*.55,-45],[w*.33,23],[w*.52,110],[8,146],[-w*.52,115],[-w*.36,35],[-w*.5,-25]];
        p.forEach((v,i)=>{s+=poly([[cx,cy],v,p[(i+1)%p.length]],['#ffffff','#6ebddc','#dffbff','#317a9e','#f2ffff','#4799c7'][i%6],'#d4f7ff',1,'opacity=".77"')});
        s+=poly([[cx-7,cy-5],[cx-41,cy-75],[cx+6,cy-5],[cx+38,cy+56]],'#fff');
      }
      if(s)out+=`<g transform="translate(${n(x)} ${n(y)})">${s}</g>`;
    }
    return out;
  }


  // A scalloped flash is a single closed contour. The dot screen uses this same
  // path, so no colour or pattern can leak past the ink tips.
  function inkFlash(c,rx,ry){
    const R=rng(c.burstSeed), N=c.spikes, k=c.jag/100;
    const rx0=rx*c.burstWidth/100;
    const cloud=c.burst==='Cloud',orbit=c.burst==='Orbit';
    const tips=Array.from({length:N},(_,i)=>{
      const a=tau*(i+k*(R()-.5)*.51)/N;
      const len=cloud?.92+k*(R()-.46)*.22:1.07+k*(R()-.38)*.43;
      return [cos(a)*len,sin(a)*len];
    });
    const map=([x,y])=>[x*rx0,y*ry];
    let d='M'+pts([map(tips[0])]);
    tips.forEach(([x,y],i)=>{
      const next=tips[(i+1)%N],a=Math.atan2(y+next[1],x+next[0]);
      if(cloud){
        const radius=1.1+2.7/N+k*(R()-.46)*.29,span=3.45/N;
        const handle=t=>map([cos(a+t)*radius,sin(a+t)*radius]);
        d+='C'+pts([handle(-span),handle(span),map(next)]);
        return;
      }
      const neck=.67-.18*k+R()*.115;
      const ctrl=map([cos(a)*neck,sin(a)*neck]);
      // Two handles keep the ink taut near each tip and softly cupped in the valley.
      const bend=p=>map(p).map((v,j)=>ctrl[j]*.82+v*.18);
      d+='C'+pts([bend([x,y]),bend(next),map(next)]);
    });
    d+='Z';
    if(orbit){
      const w=n(rx0),h=n(ry*.98);
      d=`M-${w} 0A${w} ${h} 0 1 1 ${w} 0A${w} ${h} 0 1 1 -${w} 0Z`;
    }
    const sw=6, q=c.burstSpacing;
    let out=path(d,c.burstColor);
    if(c.burstCore)out+=path(d,c.coreColor,'none',0,'transform="scale(.77)"');
    if(c.burstDots){
      out+=`<defs><pattern id="screen" width="${q}" height="${q}" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <circle cx="${q/2}" cy="${q/2}" r="${min(c.burstDotSize/2,q*.48)}" fill="${c.burstDotColor}"/></pattern></defs>`;
      out+=path(d,'url(#screen)');
    }
    out+=path(d,'none',c.border,sw,'stroke-linejoin="miter" stroke-miterlimit="6"');
    if(orbit){
      const ring=`<ellipse rx="${n(rx0*1.35)}" ry="${n(ry*.86)}" fill="none" transform="rotate(-16)"`;
      out+=ring+` stroke="${c.border}" stroke-width="26"/>`+ring+` stroke="${c.flairColor}" stroke-width="15"/>`;
    }
    return `<g transform="rotate(${c.turn}) scale(${c.badgeSize/100})">${out}</g>`;
  }

  // Marks are anchored outside the cap line. They stay near the first and last
  // characters even when a short POW is replaced by a much longer sound.
  function actionMarks(c,rx,ry){
    const ink=c.ink,accent=c.flairColor,mode=c.motion;
    const x=(rx-33)/1.14, y=(ry-15)/1.7, k=c.motionSize/100;
    const group=(X,Y,a,d,scale=k)=>`<g transform="translate(${n(X)} ${n(Y)}) rotate(${a}) scale(${scale})">${d}</g>`;
    const line=(x1,y1,x2,y2,sw=5)=>path('M'+pts([[x1,y1],[x2,y2]]),'none',ink,sw);
    const star=(r,color=accent)=>poly(Array.from({length:10},(_,i)=>{
      const a=i*Math.PI/5-Math.PI/2,sz=r*(i%2?.46:1);
      return [sz*cos(a),sz*sin(a)];
    }),color,ink,5);
    const cloud=path('M-28 11C-42 6 -36 -15 -19 -15C-14 -34 12 -35 19 -17C39 -20 48 11 28 17C21 32 -1 28 -4 20C-19 31 -34 25 -28 11Z','#fffefa',ink,5)
      +path('M-28 11q9 -8 19 -2q-12 -2 -16 7M19 -17q3 8 -4 14q4 -9 -2 -20M-4 20q4 -10 15 -8q-8 2 -10 14',ink);
    function trail(X,Y,a,puff=false,scale=1){
      return group(X,Y,a,
        line(0,0,66,-5,4.4)+line(16,12,53,11,3.8)+group(102,-3,23,puff?cloud:star(31),1),scale*k);
    }
    let out='';
    const shine=path('M0 -43Q3 -6 30 0Q3 4 0 43Q-3 5 -30 0Q-3 -5 0 -43Z','#ffffff',ink,4);
    const fleck=(X,Y,S,a=0)=>group(X,Y,a,shine,k*S);
    if(mode==='Voltage'){
      const flash=poly([[36,25],[-102,-53],[-54,-70],[-162,-190],[32,-67],[-15,-47],[72,4]],accent,ink,7)
        +poly([[-138,-169],[19,-67],[-13,-66]],'#fffde1')+poly([[-90,-52],[-51,-66],[-39,-54],[-76,-48]],'#ff970f');
      const spark=poly([[0,0],[-46,-9],[-28,-22],[-71,-75],[1,-28],[-12,-14],[17,0]],accent,ink,5);
      for(const s of [-1,1]){
        out+=group(s*x*.48,s*y*.6,s>0?180:0,flash)+group(s*x*1.01,s*y*.64,s>0?163:-17,spark,k*.87);
      }
      out+=fleck(x*1.01,-y*1.49,.89)+fleck(-x*.95,y*1.47,.85)+fleck(x*1.14,-y*1.15,.5);
    }
    if(mode==='Bubbles'){
      const bubble=`<circle r="35" fill="${accent}" stroke="${ink}" stroke-width="5"/>`+
        path('M-25 2Q-22 -24 3 -26','none','white',8)+path('M3 26Q25 23 25 -4Q17 13 3 26Z',c.shadow)+
        '<circle cx="15" cy="-19" r="4" fill="white"/>';
      for(const [a,b,size] of [[-1.18,-1.53,.99],[-1.29,-.89,.47],[.97,-1.62,.61],[1.18,1.24,.82],[.99,1.59,.39],[-.91,1.44,.56]])
        out+=group(x*a,y*b,0,bubble,k*size);
      out+=fleck(-x*.84,-y*1.99,.88,12)+fleck(x*1.21,-y*1.02,.7)+fleck(-x*1.17,y*1.08,.86);
    }
    if(mode==='Embers'){
      const flame=path('M-46 6Q-75 -43 -21 -86L-26 -45Q-3 -47 -10 -140Q52 -79 24 -41L58 -74Q59 -11 31 16Z',c.coreColor,ink,6)
        +path('M-30 3Q-38 -24 -20 -34L-14 -17Q10 -23 10 -77Q28 -39 13 -15L36 -28L18 10Z',accent);
      for(const s of [-1,1]){
        out+=group(x*s*.74,-y*.77,s*41,flame,k*1.15)+group(x*s*.84,y*1.18,s*138,flame,k*.97);
        for(const [a,b,r] of [[1.16,-1.25,1],[.47,-1.91,.73],[1.15,.52,.78],[.7,1.88,.84]])
          out+=group(s*x*a,y*b,s*(b<0?34:138),poly([[-14,0],[7,-37],[15,5],[-5,21]],accent,ink,5),k*r);
      }
    }
    if(mode==='Comets'){
      const comet=poly([[-196,10],[-18,-20],[0,16]],accent,ink,5)+
        poly([[-113,36],[-22,15],[-15,26]],c.top,ink,4)+group(0,0,9,star(39),1);
      if(c.burst==='Orbit'){
        const w=rx*c.burstWidth/100*1.35,h=ry*.86,theta=rad(-48);
        const tx=w*cos(theta),ty=h*sin(theta),a=n(Math.atan2(h*cos(theta),-w*sin(theta))*180/Math.PI);
        const stars=group(tx,ty,a,star(39))+group(-tx,-ty,a+180,star(32));
        out+=group(0,0,c.turn-16,stars,c.badgeSize/100);
      }else out+=group(x*.81,-y*1.74,2,comet)+group(-x*.87,y*1.61,181,comet,k*.79);
      out+=fleck(-x*.96,-y*1.84,.94)+fleck(x*1.23,y*.97,1.08)+fleck(x*.99,y*1.43,.64);
    }
    if(mode==='Diamonds'){
      const gem=poly([[-26,0],[6,-46],[32,-9],[13,38]],accent,ink,6)
        +poly([[-22,0],[6,-40],[0,-6]],'white')+poly([[0,-6],[28,-9],[12,32]],c.mid)+poly([[0,-6],[5,-40],[28,-10]],c.top);
      for(const [a,b,r,rot] of [[-1.06,-1.68,1,-29],[-1.04,-.87,.55,-55],[.5,-1.93,.7,22],[1.02,1.99,.89,122],[.78,1.72,.52,109],[-.51,1.93,.66,177]])
        out+=group(x*a,y*b,rot,gem,k*r);
      out+=fleck(x*1.01,-y*1.54,1.11,6)+fleck(-x*1.11,y*1.39,.92)+fleck(-x*.49,-y*2.03,.71);
    }
    if(c.bolts){
      const shape=[[8,20],[-110,-76],[-62,-80],[-172,-192],[20,-59],[-33,-55],[59,18]];
      for(const sign of [-1,1]){
        const bolt=poly(shape,accent,ink,6,'stroke-linejoin="miter" stroke-miterlimit="5"')
          +poly([[-101,-73],[-57,-77],[-42,-68],[-82,-64]],'#ff9918')
          +poly([[-136,-164],[11,-61],[-7,-61]],'#fff9ad');
        out+=group(sign*x*.24,sign*y*.32,sign>0?180:0,bolt,k);
      }
    }
    if(mode==='Twinkles'){
      const gap=c.burst==='Ink flash'?max(0,c.burstWidth/100-.72)*y*1.64:0;
      out+=group(-x*.89,-y*1.52-gap,-12,star(22),k*.85)+group(x*.89+gap,-y*1.40-gap,13,star(32));
      out+=group(x*.77,y*1.64+gap,9,star(21,'#38d9bd'))+group(-x*.96,y*1.45,-25,star(16,'#fff8ce'));
    }
    if(mode==='Star trails'){
      out+=trail(x*.74,y*.88,47)+group(-x*.96,y*1.45,-14,star(23,'#ffffff'));
      out+=group(-x*.54,y*1.07,135,line(0,0,175,0,6)+line(26,-15,149,-21,4)+line(3,14,92,18,4));
    }
    if(mode==='Smoke trails'){
      out+=trail(-x*.77,-y,-124,false,.86)+trail(x*.73,-y,-48,true,.97);
      out+=trail(x*.69,y*1.08,46,true,1.04)+trail(-x*.7,y,139,false,.88);
      out+=group(x*.7+128,y+114,38,cloud,k*.56);
    }
    if(mode==='Speed bars'||mode==='Underlines'){
      out+=group(x*.18,y+40,0,line(0,0,x*.83,0)+line(x*.43,18,x*.9,18,4));
      if(mode==='Speed bars'){
        out+=group(-x*.98,-y-29,0,line(0,0,x*.7,0)+line(12,-18,x*.36,-18,4));
        out+=group(-x*1.12,y+36,0,line(0,0,x*.63,0,5));
      }
    }
    if(mode==='Kick lines'||mode==='Star & smoke'){
      const whiskers=line(0,0,97,0)+line(10,-16,75,-28,4)+line(12,17,60,27,4);
      out+=group(-x-21,0,180,whiskers);
      if(mode==='Kick lines'){
        out+=group(x+9,-y*.38,-28,whiskers,k*.88);
        out+=group(-x*.82,y*.91,145,whiskers,k*.82);
        out+=group(-x*.15,y*.96,100,line(0,0,69,6)+line(17,-22,103,-35));
      }else{
        out+=trail(x*.64,-y,-47)+trail(-x*.94,-y*1.02,-131,false,.78);
        out+=trail(x*.76,y,49,true,.89)+group(-x*1.23,y*.56,17,star(25));
      }
    }
    return out;
  }
  function backing(c,rx,ry){
    if(c.burst==='None')return '';
    if(['Ink flash','Cloud','Orbit'].includes(c.burst))return inkFlash(c,rx,ry);
    const r=rng(c.burstSeed),classic=c.burst==='Classic flash',fire=c.burst==='Fire';
    const tips=[],bends=[], k=c.badgeSize/100;
    for(let i=0;i<c.spikes;i++){
      const a=(i+(r()-.5)*.48*c.jag/100)*tau/c.spikes;
      const len=(1.03+(r()-.4)*.005*c.jag)*(i%3===0?1.09:1);
      tips.push([cos(a)*rx*len,sin(a)*ry*len]);
      const b=a+Math.PI/c.spikes,dist=.78-r()*.002*c.jag;
      bends.push([cos(b)*rx*dist,sin(b)*ry*dist]);
    }
    let d='M'+pts(tips.slice(0,1));
    for(let i=0;i<c.spikes;i++){
      let m=bends[i],next=tips[(i+1)%tips.length];
      d+=(classic?'Q':'L')+pts([classic?m.map(v=>v*.80):m,next]);
    }
    d+='Z';
    let out=path(d,c.burstColor,c.border,fire?7:5,'stroke-linejoin="miter" stroke-miterlimit="7"');
    if(fire)out+=path(d,'#ffd43b','none',0,'transform="scale(.86)"')+path(d,'#fffce6','none',0,'transform="scale(.70)"');
    else if(!classic)out+=path(d,'none','#ffffff',4,'transform="scale(.93)" opacity=".7"');
    return `<g transform="rotate(${c.turn}) scale(${k})">${out}</g>`;
  }
  function ornaments(c,rx,ry){
    const layers={front:'',back:''};
    for (const id of ['halo','rays','stars','shards','puffs']){
      if(!c[id])continue;
      const R=rng(c[id+'Seed']+id.charCodeAt(1)*19), count=c[id+'Count'], ink=c.ink;
      let s='';
      if(id==='halo'){
        const spacing=23-count*.7,angle=R()*3;
        for(let y=-ry*1.45;y<=ry*1.45;y+=spacing){
          for(let x=-rx*1.45;x<=rx*1.45;x+=spacing){
            let t=Math.hypot(x/rx,y/ry);
            if(t<.68||t>1.41)continue;
            s+=`<circle cx="${n(x)}" cy="${n(y)}" r="${n((1.44-t)*spacing*.72)}" fill="${c.flairColor}"/>`;
          }
        }
        s=`<g transform="rotate(${n(angle)})">${s}</g>`;
      } else for(let i=0;i<count;i++){
        const a=tau*(i+R()*.48+(id==='rays'?.23:.12))/count;
        const distance=(id==='puffs'?.93:1.04)+R()*.16;
        const x=cos(a)*rx*distance,y=sin(a)*ry*distance;
        let item='', angle=R()*360;
        if(id==='rays'){
          angle=Math.atan2(y,x)*180/Math.PI;
          for(let j=-1;j<2;j++)item+=poly([[-85,0],[j===0?70:38,-6],[j===0?70:38,6]],ink,'none',0,`transform="rotate(${j*11} -85 0)"`);
        }
        if(id==='stars')item=poly(Array.from({length:10},(_,i)=>[cos(i*Math.PI/5)*(i%2?14:33),sin(i*Math.PI/5)*(i%2?14:33)]),c.flairColor,ink,4);
        if(id==='shards')item=poly([[-18,-9],[21,-16],[-1,27],[-3,9]], [c.flairColor,'#23bbfd','#ffcf22'][i%3],ink,4);
        if(id==='puffs'){
          item=path('M-42 12C-68 1 -47 -32 -26 -27C-26 -51 16 -58 22 -33C44 -38 55 -11 41 0C62 20 24 42 13 32C0 56 -32 40 -32 27C-48 32 -55 20 -42 12Z','#fff',ink,5);
          item+=path('M-26 -27 Q-13 -21 -16 -12 Q-20 -20 -34 -24 M22 -33 Q27 -19 14 -16 Q23 -23 20 -35 M41 0 Q33 1 32 12 Q34 4 46 3',ink);
        }
        s+=`<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)}) scale(${n(.6+R()*.56)})">${item}</g>`;
      }
      layers[id==='stars'||id==='shards'?'front':'back']+=s;
    }
    return layers;
  }
  function scene(c) {
    const row=letters(c), {x,y,X,Y}=row, w=X-x,h=Y-y,cx=(X+x)/2,cy=(Y+y)/2;
    const rx=w*.57+33, ry=h*.85+15, fx=ornaments(c,rx,ry);
    // A generous probe is trimmed to the painted area before the final coverage pass.
    const tip=max(rx,ry)*max(1,c.badgeSize/100)*1.75+200;
    const bounds=[-tip,-tip,tip*2,tip*2];
    let defs=`<path id="face" d="${row.shapes.map(g=>g.d).join(' ')}"/><clipPath id="cut"><use xlink:href="#face"/></clipPath>`;
    let surface='', face='', behind='';
    const b=c.ink,d=c.depth, rim=c.rim==='Outside'?c.rimWidth:0, edge=c.stroke+rim;
    const bevel=(id,color,width,X,Y)=>use(id,color,color,2*width,X,Y);
    if(d!=='None'&&d!=='Offset ink'){
      const steps=['Swept block','Cut bevel','Layered 3D'].includes(d)?max(1,Math.ceil(Math.hypot(c.dx,c.dy)/1.9)):1;
      const ex=(color,width,i)=>bevel('face',color,width,c.dx*i/steps,c.dy*i/steps);
      if(d==='Layered 3D'){
        // Sweep the outline first so internal counters and diagonal corners stay solid.
        // Sampling the band in depth keeps it parallel to the face in every direction.
        defs+=gradient('walls',[[0,c.bandColor],[.29,c.shadow],[.5,c.ink],[.7,c.shadow],[.91,c.shadow],[1,c.ink]],
          'x1=".2" y1="0" x2=".28" y2="1"');
        if(c.wall==='Polished'){
          const light=[];
          for(let j=0;j<5;j++){
            const start=j/5;
            light.push([start,c.shadow],[start+.08,c.bandColor],[start+.094,c.edgeTint],
              [start+.107,c.bandColor],[start+.165,c.shadow],[start+.197,c.ink]);
          }
          defs+=gradient('foil',light,'x1="0" y1="0" x2="1" y2=".13"');
        }
        for(let i=steps;i>0;i--)behind+=ex(b,edge,i);
        for(let i=steps;i>0;i--){
          const t=i/steps,band=c.bandWidth/100;
          const stripe=c.wall==='Twin stripes'?(t>.43-band/2&&t<=.43)||(t>.84-band/2&&t<=.84):t>.67-band&&t<=.67;
          const paint=stripe?(c.wall==='Polished'?'url(#foil)':c.bandColor):'url(#walls)';
          behind+=ex(paint,max(0,edge-5),i);
        }
      }else if(d==='Cut bevel'){
        // A two-tone sidewall with a narrow bevel around the leading edge.
        defs+=gradient('walls',[[0,c.mid],[.85,c.shadow],[1,c.ink]]);
        for(let i=steps;i>0;i--)behind+=ex(b,edge,i);
        for(let i=steps;i>0;i--)behind+=ex('url(#walls)',0,i);
      }else if(d==='Team copy'){
        behind+=ex(b,edge,1)+ex(c.shadow,0,1);
      }else{
        if(c.shadow!==b)for(let i=steps;i>0;i--)behind+=ex(b,edge,i);
        for(let i=steps;i>0;i--)behind+=ex(c.shadow,c.shadow===b?edge:max(0,edge-4),i);
      }
    }
    if(rim)face+=bevel('face',c.rimColor,edge,0,0);
    if(c.stroke>0&&d!=='Offset ink')face+=bevel('face',b,c.stroke,0,0);
    if(c.fill==='Gradient 2'||c.fill==='Gradient 3'){
      const mid=c.fill==='Gradient 3'?[[.49,c.mid]]:[];
      defs+=gradient('paint',[[0,c.top],...mid,[1,c.bottom]]);
      face+=use('face','url(#paint)');
    }else{
      face+=use('face',c.top);
      if(c.fill==='Split'){
        const split=[];
        for(let j=0;j<=100;j++){
          const t=j/100;
          split.push([x+w*t,y+h*c.split/100+sin(t*tau*1.5)*c.wave]);
        }
        surface+=poly([...split,[X,Y],[x,Y]],c.bottom);
      }
    }
    if(c.surface==='Gold'){
      defs+=gradient('gold',[[0,'#97602b'],[.18,c.top],[.41,'#ffe178'],[.48,c.mid],[.53,'#fffada'],[.55,'#986022'],[.67,'#b78730'],[.94,c.bottom],[1,'#fff4bf']],'x1="0" x2=".05" y1="0" y2="1"');
      surface+=rect(x,y,w,h,'url(#gold)',c.fill==='Gradient 3'?'':'opacity=".48"');
    }
    if(c.surface==='Mirror'){
      defs+=gradient('mirror',[[0,c.mid],[.13,c.top],[.41,'#ffffff'],[.47,c.bottom],[.48,c.ink],
        [.54,c.mid],[.77,c.top],[.91,c.bottom],[1,'#ffffff']],'x1=".46" y1="0" x2=".49" y2="1"');
      surface+=rect(x,y,w,h,'url(#mirror)');
      for(const {x:a,w:adv} of row.shapes){
        const z=adv*.16;
        surface+=poly([[a+47,y],[a+47+z,y],[a-51+z,Y],[a-51,Y]],'#ffffff','none',0,'opacity=".36"');
        surface+=poly([[a+34,y],[a+38,y],[a-60,Y],[a-64,Y]],'#ffffff','none',0,'opacity=".65"');
      }
    }else if(c.surface==='Candy'){
      // A curved gleam follows each character as the word bends.
      for(const {x:a,y:b,w:adv} of row.shapes){
        const half=adv*.5;
        surface+=path(`M${a-half} ${b-159}h${adv}V${b-40}Q${a} ${b-5} ${a-half} ${b-34}Z`,
          '#fffefa','none',0,'opacity=".28"');
        surface+=path(`M${a-half} ${b+55}Q${a} ${b+87} ${a+half} ${b+51}V${b+161}h-${adv}Z`,
          c.edgeTint,'none',0,'opacity=".18"');
      }
    }else if(c.surface==='Sunburst'){
      const sx=(X+x)/2,sy=Y+15;
      for(let j=0;j<28;j++){
        const point=a=>[sx+cos(a)*(w+h),sy-sin(a)*(w+h)];
        surface+=poly([[sx,sy],point(j*Math.PI/28),point((j+.42)*Math.PI/28)],c.edgeTint,'none',0,'opacity=".32"');
      }
      surface+=path(`M${x} ${y+h*.74}Q${(x+X)/2} ${y+h*.45} ${X} ${y+h*.67}V${Y}H${x}Z`,c.bottom,'none',0,'opacity=".46"');
    }else if(c.surface!=='None')surface+=skin(c,row);
    if(c.dots){
      // A vector screen. Use eight graduated dot sizes to hold small highlights.
      const count=c.dotMode==='Uniform'?1:10, s=c.spacing;
      for(let j=0;j<count;j++){
        const f=count===1?1:(.24+.95*(c.dotMode==='Top heavy'?1-j/(count-1):j/(count-1)));
        const radius=n(min(s*.69,c.dotSize*.5*f));
        const dot=`<circle cx="${s/2}" cy="${s/2}" r="${radius}" fill="${c.dotColor}"/>`;
        defs+=`<pattern patternUnits="userSpaceOnUse" id="dots${j}" width="${s}" height="${s}" patternTransform="rotate(${c.angle})">${dot}</pattern>`;
        surface+=rect(x,y+h*j/count,w,h/count+.45,'url(#dots'+j+')');
      }
    }
    if(c.gloss){
      surface+=use('face','none','#fff',14,3,5,'opacity=".68"');
      surface+=poly([[x,y],[X,y],[X,y+.22*h],[x,y+.42*h]],'#fff','none',0,'opacity=".18"');
    }
    if(c.finish==='Sculpted'){
      // Two opposing offsets model the highlight and the unlit lip inside the contour.
      const cut=(id,dx,dy,color,alpha)=>{
        defs+=`<mask id="${id}" maskUnits="userSpaceOnUse" x="${x-4}" y="${y-4}" width="${w+8}" height="${h+8}">`+
          use('face','white')+use('face','black','none',0,dx*c.edgeSize,dy*c.edgeSize)+'</mask>';
        return use('face',color,'none',0,0,0,`mask="url(#${id})" opacity="${alpha}"`);
      };
      surface+=cut('lip',-.8,-1,c.ink,.34)+cut('shine',.7,1,c.edgeTint,.95);
      surface+=use('face','none',c.edgeTint,3,0,0,'opacity=".73"');
    }
    if(c.finish==='Edge light'){
      // The shifted silhouette leaves a fine ribbon of light inside the letter.
      defs+='<mask id="shine" maskUnits="userSpaceOnUse" x="'+(x-10)+'" y="'+(y-10)+'" width="'+(w+20)+'" height="'+(h+20)+'">'+
        use('face','white')+use('face','black','none',0,c.edgeSize*.65,c.edgeSize)+'</mask>';
      surface+=use('face',c.edgeTint,'none',0,0,0,'mask="url(#shine)"');
    }
    if(c.finish==='Inlaid ink'){
      defs+='<mask id="inlay">'+use('face','white')+use('face','none','black',2*c.edgeSize)+'</mask>';
      surface+=use('face','none',c.edgeTint,2*c.edgeSize+8,0,0,'mask="url(#inlay)" stroke-dasharray="75 34 136 70"');
    }
    if(c.rim==='Inside')surface+=use('face','none',c.rimColor,c.rimWidth*2);
    let printed=face+'<g clip-path="url(#cut)">'+surface+'</g>';
    if(d==='Offset ink'){
      printed=use('face','#fffefa')+'<g transform="translate('+c.dx+' '+c.dy+')">'+printed+'</g>'+
        use('face','none',b,c.stroke*1.35);
    }
    let secondary='';
    if(c.sub.trim()){
      const sub=letters({...c,word:c.sub,font:'Bangers',jitter:8,warp:'Arch',bend:16,tracking:6});
      defs+=`<path id="small" d="${sub.shapes.map(g=>g.d).join(' ')}"/>`+gradient('smallpaint',[[0,'#b8ff5a'],[1,'#218342']]);
      let k=min(.67,w*.64/(sub.X-sub.x));
      secondary=`<g transform="translate(${n(cx+w*.14)} ${n(Y+22)}) rotate(11) scale(${n(k)})">${bevel('small',b,18,11,15)}${bevel('small',b,16,0,0)}${use('small','url(#smallpaint)','white',3)}</g>`;
    }
    const group=`<g stroke-linecap="round" stroke-linejoin="round" transform="rotate(${c.tilt})">
      ${fx.back}${backing(c,rx,ry)}${actionMarks(c,rx,ry)}<g transform="translate(${n(-cx)} ${n(-cy)})">
      ${behind}${printed}${secondary}</g>${fx.front}</g>`;
    function svg(box=bounds, width=1024, height=width*box[3]/box[2]) {
      return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${n(width)}" height="${n(height)}" viewBox="${box.map(n).join(' ')}"><defs>${defs}</defs>${group}</svg>`;
    }
    return {svg,bounds};
  }

  const cache=new Map();
  async function measure(c){
    const {svg,bounds}=scene(c);
    // Keep an extra two probe texels around the vector for AA at higher resolutions.
    const size=896, ctx=canvas(size).getContext('2d',{willReadFrequently:true});
    ctx.drawImage(await load(svg(bounds,size)),0,0);
    const p=ctx.getImageData(0,0,size,size).data;
    let l=size,t=size,r=0,b=0;
    for(let i=3;i<p.length;i+=4){
      if(!p[i])continue;
      const j=i>>2, x=j%size, y=(j/size)|0;
      if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;
    }
    if(l>r)throw Error('No visible lettering. Check your text.');
    if(min(l,t,size-1-r,size-1-b)<1)throw Error('The design exceeds the print area. Reduce the spread.');
    const k=bounds[2]/size;
    const box=[bounds[0]+(l-2)*k,bounds[1]+(t-2)*k,(r-l+5)*k,(b-t+5)*k];
    const aspect=box[2]/box[3];
    return {svg:svg(box,1280*min(1,aspect)),box,aspect,inkFraction:(r-l+1)/(r-l+5)};
  }
  function vector(c) {
    const key=JSON.stringify(c);
    if(!cache.has(key)){
      if(cache.size>=80)cache.delete(cache.keys().next().value);
      cache.set(key,measure({...c}));
    }
    return cache.get(key);
  }
  async function raster(c,size){
    const {svg,aspect}=await vector(c), img=await load(svg);
    const dst=canvas(size),ctx=dst.getContext('2d');
    const w=size*.859375*min(1,aspect),h=w/aspect;
    ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h);
    return dst;
  }
  window.Art={vector,raster,canvas,load,data};
})();
