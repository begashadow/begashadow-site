(() => {
  'use strict';
  const canvas = document.getElementById('nature');
  const img = document.getElementById('decor');
  if (!canvas || !img) return;
  const scene = document.getElementById('scene');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const VW = 941, VH = 1671;
  const ctx = canvas.getContext('2d', {alpha:true});
  if (!ctx) return;
  const layer = document.createElement('canvas'), lc = layer.getContext('2d');
  if (!lc) return;
  let masks = {}, width = 0, height = 0, sx = 1, sy = 1, frame = 0, last = 0;
  const region = {
    cloud: [
      [[520,353],[551,335],[594,323],[630,314],[671,313],[708,322],[738,305],[771,289],[813,282],[849,287],[861,300],[852,321],[820,329],[792,333],[759,344],[720,354],[681,360],[634,361],[585,365],[547,366]]
    ],
    water: [
      [[237,1048],[393,1048],[464,1053],[473,1065],[440,1074],[451,1083],[474,1099],[458,1114],[377,1112],[304,1103],[273,1086],[256,1070]],
      [[318,1113],[391,1101],[475,1104],[510,1118],[589,1104],[626,1087],[657,1087],[682,1098],[706,1104],[746,1107],[775,1120],[783,1125],[759,1152],[754,1174],[706,1179],[684,1200],[698,1225],[694,1242],[663,1263],[615,1257],[580,1241],[540,1240],[502,1251],[455,1251],[412,1262],[375,1240],[347,1212],[323,1196],[312,1182],[334,1172],[349,1161],[347,1144]],
      [[431,1669],[462,1647],[490,1626],[518,1609],[546,1603],[576,1610],[591,1606],[618,1587],[638,1580],[663,1599],[695,1602],[715,1615],[753,1612],[788,1602],[816,1602],[848,1610],[875,1620],[920,1622],[941,1618],[941,1671]]
    ],
    fire: [
      [[577,1450],[606,1417],[623,1383],[617,1360],[630,1324],[626,1300],[650,1260],[662,1277],[675,1297],[685,1323],[687,1361],[705,1391],[731,1378],[746,1400],[762,1420],[807,1430],[795,1469],[747,1476],[708,1482],[667,1479],[626,1483],[595,1469]]
    ]
  };
  function path(p, points) {
    p.beginPath();
    p.moveTo(points[0][0], points[0][1]);
    for (const point of points.slice(1)) p.lineTo(point[0], point[1]);
    p.closePath();
  }
  function createMask(name, polygons, feather) {
    const c = document.createElement('canvas'); c.width=width; c.height=height;
    const g=c.getContext('2d');
    g.setTransform(sx,0,0,sy,0,0);
    g.fillStyle='#fff';
    g.filter='blur('+Math.max(1,feather*sx)+'px)';
    for (const points of polygons) {path(g,points);g.fill();}
    if (name==='water') {
      // Protect rocks that interrupt the current.
      g.globalCompositeOperation='destination-out';
      g.filter='blur('+Math.max(1,3*sx)+'px)';
      // Keep the legs of the restored wooden easel entirely static.
      for(const points of [[[240,938],[305,938],[220,1255],[145,1255]],[[634,938],[685,938],[797,1302],[727,1302]],[[445,950],[497,950],[497,1330],[445,1330]]]){path(g,points);g.fill();}
      for (const [x,y,rx,ry,angle] of [[426,1151,54,19,.02],[531,1092,52,22,0],[607,1098,13,9,0],[353,1137,28,10,0],[550,1261,43,23,-.1],[724,1225,31,48,.1],[490,1249,26,17,0],[511,1585,43,28,0],[643,1602,25,12,0],[747,1590,64,24,0],[856,1612,29,11,0]]) {
        g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fill();
      }
    }
    return c;
  }
  function resize() {
    if (!img.complete || !img.naturalWidth || !canvas.clientWidth) return false;
    const w = Math.min(VW, Math.max(320, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1,1.4))));
    const h = Math.round(w * VH / VW);
    if (w === width && h === height) return true;
    width=w;height=h;sx=w/VW;sy=h/VH;
    canvas.width=layer.width=w;
    canvas.height=layer.height=h;
    ctx.setTransform(sx,0,0,sy,0,0);
    lc.setTransform(sx,0,0,sy,0,0);
    masks = {cloud:createMask('cloud',region.cloud,10),water:createMask('water',region.water,5),fire:createMask('fire',region.fire,13)};
    return true;
  }
  function prep() {
    lc.globalCompositeOperation='source-over';
    lc.globalAlpha=1;
    lc.setTransform(sx,0,0,sy,0,0);
    lc.clearRect(0,0,VW,VH);
  }
  function composite(name, alpha=1) {
    lc.globalCompositeOperation='destination-in';
    lc.setTransform(1,0,0,1,0,0);
    lc.drawImage(masks[name],0,0);
    lc.globalCompositeOperation='source-over';
    lc.setTransform(sx,0,0,sy,0,0);
    ctx.globalAlpha=alpha;
    ctx.drawImage(layer,0,0,VW,VH);
    ctx.globalAlpha=1;
  }
  function sample(x,y,w,h,dx=0,dy=0,dw=w,dh=h) {
    lc.drawImage(img,x*img.naturalWidth/VW,y*img.naturalHeight/VH,w*img.naturalWidth/VW,h*img.naturalHeight/VH,x+dx,y+dy,dw,dh);
  }
  // Original cloud texture moves slowly, softly blended into the mountains.
  function clouds(t) {
    prep();
    const dx=17*Math.sin(t*.065)+5*Math.sin(t*.11);
    const dy=1.8*Math.sin(t*.14);
    sample(475,268,425,119,dx,dy);
    composite('cloud',.93);
  }
  // Flowing water: moving texture, small ripple displacements and highlights
  // clipped to the river. The banks, frame and rocks remain still.
  const seeds = Array.from({length:94},(_,i)=>{
    const rnd=n=>{let x=Math.sin(n*17.277+4.29)*43758.54;return x-Math.floor(x);};
    return {phase:rnd(i+1),spread:rnd(i+300),speed:.085+rnd(i+500)*.1,len:6+rnd(i+700)*23,bright:rnd(i+1000)};
  });
  function water(t) {
    prep();
    for (const [a,b] of [[1035,1282],[1575,1671]]) {
      for (let y=a;y<b;y+=4) {
        const near=(y-a)/(b-a);
        const dx=(1.6+near*4.1)*Math.sin(y*.109-t*3.2)+1.7*Math.sin(y*.045+t*2.2);
        const dy=(1.2+near*2.7)*Math.sin(y*.094-t*4.8);
        const from=Math.max(0,Math.min(VH-5,y-dy));
        lc.drawImage(img,0,from*img.naturalHeight/VH,img.naturalWidth,Math.min(5,VH-from)*img.naturalHeight/VH,dx,y,VW,5.1);
      }
    }
    // Specular ripples expand and travel from upstream to the foreground.
    for (let i=0;i<seeds.length;i++) {
      const s=seeds[i]; const progress=(s.phase+t*s.speed)%1;
      let y, x, scale, warm;
      if(i<72){
        y=1049+progress*218;
        x=410+progress*94+(s.spread-.5)*(210+progress*250);
        scale=.45+.9*progress;warm=x>545&&x<670;
      }else{
        y=1590+progress*86;
        x=665+(s.spread-.5)*(150+progress*260);
        scale=.9+progress*.75;warm=true;
      }
      const alpha=Math.sin(progress*Math.PI)*(.045+s.bright*.12);
      const len=s.len*scale;
      const grad=lc.createLinearGradient(x-len,y,x+len,y);
      grad.addColorStop(0,'rgba(255,255,255,0)');
      grad.addColorStop(.5,warm?'rgba(255,197,114,'+alpha+')':'rgba(198,229,255,'+alpha+')');
      grad.addColorStop(1,'rgba(255,255,255,0)');
      lc.strokeStyle=grad;lc.lineWidth=.65+progress*.85;
      lc.beginPath();lc.moveTo(x-len,y);lc.quadraticCurveTo(x,y+Math.sin(t*5+i)*1.8,x+len,y+.45);lc.stroke();
    }
    composite('water',.95);
  }
  function fire(t) {
    prep();
    for(let y=1240;y<1490;y+=5) {
      const top=Math.max(0,(1475-y)/230);
      const dx=(1.8+top*8.4)*Math.sin(y*.086+t*7.2)+top*4*Math.sin(y*.043-t*5.1);
      const dy=2.5*Math.sin(y*.073+t*8.5);
      const from=Math.max(0,Math.min(VH-6,y+dy));
      lc.drawImage(img,550,from*img.naturalHeight/VH,310,6*img.naturalHeight/VH,550+dx,y,310,6);
    }
    const glow=lc.createRadialGradient(679,1425,0,679,1425,108);
    glow.addColorStop(0,'rgba(255,211,91,'+(0.03+0.035*(1+Math.sin(t*9.2)))+')');
    glow.addColorStop(1,'rgba(255,118,20,0)');
    lc.fillStyle=glow;lc.fillRect(560,1280,270,205);
    composite('fire',.95);
  }
  function tick(ts) {
    frame=0;
    if (motion.matches || document.hidden || scene.hidden) return;
    if (ts-last >= 1000/25 && resize()) {
      last=ts;
      ctx.clearRect(0,0,VW,VH);
      const t=ts/1000;
      clouds(t);water(t);fire(t);
    }
    frame=requestAnimationFrame(tick);
  }
  function update() {
    if(motion.matches || document.hidden || scene.hidden) {
      if(frame)cancelAnimationFrame(frame);
      frame=0;ctx.clearRect(0,0,VW,VH);return;
    }
    if(!frame)frame=requestAnimationFrame(tick);
  }
  img.addEventListener('load',update);
  new MutationObserver(update).observe(scene,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',update);
  motion.addEventListener('change',update);
  if (window.ResizeObserver) new ResizeObserver(update).observe(canvas);
  window.addEventListener('resize',update);
  update();
})();
