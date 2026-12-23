// Public preview. Draw an original street and a 1.8 m scale figure entirely in the browser.
(() => {
  let day,night;
  function paint(){
    const scene=document.createElement('canvas');
    scene.width=1920;scene.height=1080;
    const g=scene.getContext('2d'), ink='#272535';
    let seed=501;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=list=>list[Math.floor(random()*list.length)];
    function path(d,color,weight=0,line=ink){
      const shape=new Path2D(d);
      g.fillStyle=color;g.fill(shape);
      if(weight){g.lineWidth=weight;g.strokeStyle=line;g.stroke(shape)}
    }
    function box(x,y,w,h,color,r=0,border=0){
      g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();
      if(border){g.strokeStyle=ink;g.lineWidth=border;g.stroke()}
    }
    g.lineJoin='round';g.lineCap='round';
    box(0,0,1920,1080,'#877d78');
    g.save();
    g.transform(1,-.185,.29,1,-210,135);
    const stone=['#c5ad94','#d0bfa6','#bba995','#cdb89d','#c3b099','#c7b9a2'];
    for(let j=0;j<57;j++){
      const y=j*27;
      for(let x=-370+30*(j%2);x<2380;){
        const w=Math.round(44+random()*27),h=22+random()*3;
        box(x,y+random()*2,w-1,h+1,'#776963',5);
        box(x+1,y,w-3,h,pick(stone),4);
        box(x+7,y+.5,w*(.28+random()*.42),2,'#efe0c485',1);
        for(let i=0;i<5;i++)box(x+6+random()*(w-13),y+3+random()*18,3+random()*6,1.8,'#705e592b',1);
        x+=w;
      }
    }
    // Curb and warm plaster shopfronts.
    box(-400,58,2860,176,'#59535b');
    for(let x=-400;x<2450;x+=110){
      box(x,67,107,117,pick(['#e6d3ac','#e0ccb4','#edddb9']),3);
      box(x,188,107,38,'#b4977c',2);
      box(x,188,107,22,'#f3dbb7',2);
    }
    box(-400,-550,2860,655,'#d58b5d');
    for(let j=0;j<21;j++)for(let x=-400+(j%2)*41;x<2450;x+=82){
      box(x,54-j*33,78,29,pick(['#bb6957','#d37b5e','#b6604b','#bd624e','#d08061']),2);
    }
    box(-400,85,2850,30,'#f5dab0',0,4);
    for(let x=-155;x<2450;x+=540){
      box(x,-364,432,440,'#f6d8a2',2,5);
      box(x+14,-338,404,387,'#314450',2,4);
      for(let i=0;i<4;i++){
        box(x+24+i*96,-292,86,320,'#55848a');
        path('M'+(x+24+i*96)+' 10l86 -137v-84l-86 145z','#a8cccc');
      }
      box(x-12,54,456,27,'#fbe7be',2,4);
      path('M'+x+' -179l420 -4 60 130 -424 8z','#30274442');
      for(let i=0;i<10;i++){
        const sx=x-12+46*i;
        const col=i%2?'#fff0c1':'#df4936';
        path('M'+sx+' -277l46 0 42 129q-18 25 -46 0z',col,3);
      }
    }
    for(let i=0;i<2;i++){
      const x=412+1360*i;
      box(x,239,124,80,'#8a8278',5,4);
      for(let j=0;j<10;j++)box(x+7+j*11.3,247,7,64,'#3a363c',3);
    }
    // Light and cast shadow on the paving.
    path('M-300 111L260 111 478 340 177 335 255 525 -280 515Z','#30234444');
    path('M-500 610H240l175 267H780l444 670H-500Z','#39355b45');
    for(let i=0;i<22;i++){
      const x=1000+random()*1000,y=245+random()*77;
      path('M'+x+' '+y+'q11 -12 23 0q-10 14 -23 0Z',pick(['#fdda73','#c68351','#82934e']),1.4,'#785939');
    }
    g.restore();
    g.save();g.translate(719,913);
    path('M-32 0L-176 43Q-232 55 -198 66L-119 54 -94 59 32 0Z','#312a465f');
    // A helmeted courier in a red jacket, looking towards the impact.
    path('M-25 -60L-28 -13 -36 -5Q-36 3 -8 0L0 -41 12 -16 11 -9Q17 -2 41 -8L31 -20 20 -63Z','#263747',5);
    path('M-24 -53L-22 -15 -15 -20 -6 -56ZM11 -49L25 -16 29 -21 19 -58Z','#426582');
    path('M-25 -115Q-40 -95 -29 -51L-10 -43 26 -51 23 -94 15 -120Z','#c93638',5);
    path('M-6 -109L-8 -72H24L19 -111Z','#ff5946');
    path('M-28 -63L22 -68V-60L-27 -54Z','#fbd96e');
    path('M-24 -107Q-40 -103 -36 -71L-18 -67 -9 -96Z','#e74637',4);
    path('M12 -107Q28 -107 30 -86L48 -99 54 -90 27 -67Q12 -71 12 -107Z','#fb5642',4);
    path('M46 -99L58 -108 63 -98 52 -86Z','#343645',4);
    box(-45,-109,24,49,'#36545e',7,4);box(-42,-103,17,7,'#72b0a7',3);
    path('M-11 -144H27L35 -128 26 -114 4 -111 -10 -124Z','#e5a56d',4);
    path('M-18 -135Q-18 -171 10 -169Q32 -169 35 -144L43 -140 39 -134 3 -134 -5 -121 -17 -125Z','#ffd049',5);
    path('M-14 -145Q-7 -164 12 -164L2 -148Z','#fff2a1');
    box(15,-135,17,9,ink,3);box(21,-133,7,3,'#a0e3e1',1);
    g.restore();
    return scene;
  }
  window.streetView=shade=>{
    if(!day)day=paint();
    if(!shade)return day;
    if(!night){
      night=document.createElement('canvas');night.width=1920;night.height=1080;
      const g=night.getContext('2d');g.drawImage(day,0,0);
      g.fillStyle='#19295a78';g.fillRect(0,0,1920,1080);
      g.fillStyle='#19194133';g.beginPath();g.moveTo(0,0);g.lineTo(1290,0);
      g.lineTo(1870,1080);g.lineTo(0,1080);g.fill();
    }
    return night;
  };
})();