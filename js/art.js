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

  function backing(c,rx,ry){
    if(c.burst==='None')return '';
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
    if(d!=='None'){
      const steps=d==='Swept block'?max(1,Math.ceil(Math.hypot(c.dx,c.dy)/1.9)):1;
      const ex=(color,width,i)=>bevel('face',color,width,c.dx*i/steps,c.dy*i/steps);
      if(d==='Team copy'){
        behind+=ex(b,edge,1)+ex(c.shadow,0,1);
      }else{
        if(c.shadow!==b)for(let i=steps;i>0;i--)behind+=ex(b,edge,i);
        for(let i=steps;i>0;i--)behind+=ex(c.shadow,c.shadow===b?edge:max(0,edge-4),i);
      }
    }
    if(rim)face+=bevel('face',c.rimColor,edge,0,0);
    if(c.stroke>0)face+=bevel('face',b,c.stroke,0,0);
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
    if(c.surface!=='None')surface+=skin(c,row);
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
    if(c.rim==='Inside')surface+=use('face','none',c.rimColor,c.rimWidth*2);
    let secondary='';
    if(c.sub.trim()){
      const sub=letters({...c,word:c.sub,font:'Bangers',jitter:8,warp:'Arch',bend:16,tracking:6});
      defs+=`<path id="small" d="${sub.shapes.map(g=>g.d).join(' ')}"/>`+gradient('smallpaint',[[0,'#b8ff5a'],[1,'#218342']]);
      let k=min(.67,w*.64/(sub.X-sub.x));
      secondary=`<g transform="translate(${n(cx+w*.14)} ${n(Y+22)}) rotate(11) scale(${n(k)})">${bevel('small',b,18,11,15)}${bevel('small',b,16,0,0)}${use('small','url(#smallpaint)','white',3)}</g>`;
    }
    const group=`<g stroke-linecap="round" stroke-linejoin="round" transform="rotate(${c.tilt})">
      ${fx.back}${backing(c,rx,ry)}<g transform="translate(${n(-cx)} ${n(-cy)})">
      ${behind}${face}<g clip-path="url(#cut)">${surface}</g>${secondary}</g>${fx.front}</g>`;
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
