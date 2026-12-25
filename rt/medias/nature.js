(() => {
  'use strict';
  const canvas = document.getElementById('nature');
  const img = document.getElementById('decor');
  if (!canvas || !img) return;
  const scene = document.getElementById('scene');
  const stage = canvas.closest('main');
  const videoPriority = () => stage.classList.contains('playing');
  // La vidéo garde la priorité : seuls les effets superposés sont allégés.
  // Conserver la cadence normale du décor même pendant la lecture,
  // tout en réduisant la résolution et le coût de rendu des effets.
  const lightMode = {desktop:1000,portrait:540,fps:25};
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let VW = 941, VH = 1670, profile = null;
  const ctx = canvas.getContext('2d', {alpha:true});
  if (!ctx) return;
  const layer = document.createElement('canvas'), lc = layer.getContext('2d');
  if (!lc) return;
  let masks = {}, width = 0, height = 0, sx = 1, sy = 1, frame = 0, last = 0;
  const portraitRegion = {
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
  const portrait = {
    width:941,height:1670, region:portraitRegion,
    easel:[[[240,938],[305,938],[220,1255],[145,1255]],[[634,938],[685,938],[797,1302],[727,1302]],[[445,950],[497,950],[497,1330],[445,1330]]],
    rocks:[[426,1151,54,19,.02],[531,1092,52,22,0],[607,1098,13,9,0],[353,1137,28,10,0],[550,1261,43,23,-.1],[724,1225,31,48,.1],[490,1249,26,17,0],[511,1585,43,28,0],[643,1602,25,12,0],[747,1590,64,24,0],[856,1612,29,11,0]],
    cloudCrops:[[475,268,425,119]],
    waterBands:[[1038,1282,12,2],[1575,1670,19,3]],
    tracks:[
      {points:[[261,1055],[324,1070],[350,1094],[410,1128]],spread:40,count:27,speed:.64,length:7,foam:true},
      {points:[[358,1064],[388,1089],[432,1114],[424,1136]],spread:28,count:18,speed:.55,length:7,foam:true},
      {points:[[368,1110],[381,1143],[354,1174],[380,1214],[425,1255]],spread:105,count:30,speed:.25,length:12},
      {points:[[567,1087],[606,1126],[587,1165],[615,1212],[641,1260]],spread:130,count:38,speed:.29,length:14,warm:true},
      {points:[[580,1585],[620,1611],[659,1633],[668,1670]],spread:125,count:23,speed:.47,length:17,warm:true}
    ],
    fire:[550,1240,310,1490,679,1425,108]
  };
  const desktop = {
    width:1672,height:941,
    region:{
      cloud:[
        [[78,283],[185,290],[325,300],[325,340],[191,324],[78,316]],
        [[1313,325],[1410,333],[1490,318],[1552,316],[1540,358],[1425,374],[1313,364]]
      ],
      water:[
        [[410,680],[567,670],[694,677],[790,681],[892,691],[1001,694],[1119,710],[1167,700],[1215,722],[1302,737],[1347,755],[1328,784],[1286,799],[1215,820],[1162,842],[1126,856],[1053,850],[1011,826],[986,827],[931,817],[875,823],[824,836],[755,828],[712,844],[662,817],[598,813],[535,818],[500,791],[479,766],[448,746],[430,724]],
        [[867,866],[911,862],[952,861],[1000,868],[1051,856],[1103,864],[1148,862],[1196,881],[1204,910],[1168,924],[1190,941],[913,941],[923,927],[882,908],[851,883]]
      ],
      fire:[[[1315,854],[1322,813],[1344,782],[1350,752],[1359,721],[1374,690],[1384,659],[1397,683],[1410,690],[1424,714],[1451,710],[1460,743],[1465,784],[1481,806],[1506,834],[1513,866],[1477,879],[1427,886],[1386,868],[1351,870]]]
    },
    easel:[[[626,668],[673,668],[588,870],[540,870]],[[991,668],[1042,668],[1129,870],[1081,870]],[[817,666],[856,666],[856,871],[817,871]],[[610,642],[1056,642],[1056,675],[610,675]]],
    rocks:[[790,700,45,16,0],[881,706,41,14,0],[1216,705,67,23,0],[692,751,62,22,0],[460,789,59,40,.4],[771,842,48,20,-.1],[985,858,60,24,.03],[1178,850,43,22,-.2],[1008,904,58,29,.05],[883,919,79,32,0],[1156,925,64,23,0],[1115,820,45,15,0],[612,820,41,13,0],[1069,706,39,16,0]],
    cloudCrops:[[67,285,211,90],[1362,285,294,101]],
    waterBands:[[668,859,12,2],[857,941,16,2]],
    tracks:[
      {points:[[438,681],[479,702],[498,723],[564,747],[587,786]],spread:76,count:38,speed:.48,length:10,foam:true},
      {points:[[685,679],[715,698],[757,718],[763,761],[753,818]],spread:110,count:40,speed:.33,length:13},
      {points:[[939,693],[944,733],[961,768],[943,817],[955,857],[972,924]],spread:99,count:45,speed:.3,length:14,warm:true},
      {points:[[1141,733],[1194,758],[1166,793],[1113,825],[1134,867]],spread:119,count:31,speed:.24,length:12},
      {points:[[947,864],[1004,896],[1036,924],[1040,941]],spread:92,count:25,speed:.5,length:16,warm:true}
    ],
    fire:[1290,649,244,886,1411,820,90]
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
      g.save();
      if(profile===desktop){g.filter='none';g.lineJoin='round';g.lineWidth=9;}
      for(const points of profile.easel){path(g,points);g.fill();if(profile===desktop)g.stroke();}
      g.restore();
      for (const [x,y,rx,ry,angle] of profile.rocks) {
        g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fill();
      }
    }
    return c;
  }
  // Réutiliser les feuilles et la roche voisines sous les braises imprimées.
  function clearSparks(g){
    const stamp=document.createElement('canvas');
    stamp.width=stamp.height=128;
    const c=stamp.getContext('2d'),fade=c.createRadialGradient(64,64,39,64,64,64);
    fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');
    for(const [x,y,w,h,u,v] of [
      [1365,613,25,20,1327,578],[1383,644,34,26,1435,590],
      [1353,654,22,17,1336,630],[1344,683,30,22,1341,632],
      [1364,686,13,22,1350,687],[1409,677,13,21,1441,656],
      [1436,685,22,23,1472,666],[1429,705,13,14,1460,685],
      [1476,719,32,28,1493,687],[1466,749,18,27,1500,745],
      [1456,765,9,13,1498,752],[1347,766,10,9,1325,761]
    ]){
      c.globalCompositeOperation='source-over';
      c.drawImage(texture,u-w,v-h,2*w,2*h,0,0,128,128);
      c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,128,128);
      g.drawImage(stamp,x-w,y-h,2*w,2*h);
    }
  }
  let texture=img, textureSrc='', textureProfile=null;
  function resize(fast) {
    if (!img.complete || !img.naturalWidth || !canvas.clientWidth) return false;
    const current = img.naturalWidth > img.naturalHeight ? desktop : portrait;
    if(profile!==current){profile=current;VW=current.width;VH=current.height;width=0;height=0;}
    const cap=fast?(profile===desktop?lightMode.desktop:lightMode.portrait):VW;
    const ratio=fast?1:Math.min(devicePixelRatio || 1,1.4);
    const w = Math.min(VW,cap,Math.max(320,Math.round(canvas.clientWidth*ratio)));
    const h = Math.round(w * VH / VW);
    const src=img.currentSrc||img.src;
    const textureChanged=textureSrc!==src||textureProfile!==profile;
    if(textureChanged){
      texture=img;
      if(profile===desktop){
        texture=document.createElement('canvas');
        texture.width=VW;texture.height=VH;
        const g=texture.getContext('2d');
        g.drawImage(img,0,0,VW,VH);clearSparks(g);
      }
      textureSrc=src;textureProfile=profile;
    }
    if (w === width && h === height) return true;
    width=w;height=h;sx=w/VW;sy=h/VH;
    canvas.width=layer.width=w;
    canvas.height=layer.height=h;
    ctx.setTransform(sx,0,0,sy,0,0);
    lc.setTransform(sx,0,0,sy,0,0);
    masks = {cloud:createMask('cloud',profile.region.cloud,10),water:createMask('water',profile.region.water,5),fire:createMask('fire',profile.region.fire,profile===desktop?6:13)};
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
    lc.drawImage(texture,x*img.naturalWidth/VW,y*img.naturalHeight/VH,w*img.naturalWidth/VW,h*img.naturalHeight/VH,x+dx,y+dy,dw,dh);
  }
  // Original cloud texture moves slowly, softly blended into the mountains.
  // Réutiliser la même brume au lieu de créer plus de cent dégradés par image.
  let mistSprite;
  function cloudSprite(){
    if(mistSprite)return mistSprite;
    mistSprite=document.createElement('canvas');mistSprite.width=mistSprite.height=64;
    const g=mistSprite.getContext('2d'),mist=g.createRadialGradient(32,32,0,32,32,32);
    mist.addColorStop(0,'rgb(189,211,247)');mist.addColorStop(1,'rgba(161,192,241,0)');
    g.fillStyle=mist;g.fillRect(0,0,64,64);return mistSprite;
  }
  function clouds(t,fast) {
    prep();
    const dx=26*Math.sin(t*.105)+7*Math.sin(t*.177);
    const dy=3*Math.sin(t*.19);
    if(profile===desktop){
      // Bancs de brume continus, entraînés par le même vent.
      for(const [left,right,base,slope] of [[74,334,299,.078],[1306,1558,352,-.071]]){
        lc.save();
        lc.beginPath();lc.rect(left,260,right-left,130);lc.clip();
        lc.fillStyle='rgba(6,23,46,.42)';lc.fillRect(left,260,right-left,130);
        for(let i=0;i<10;i++){
          const x=left-90+((t*15+i*44)%440);
          const y=base+(x-left)*slope+4*Math.sin(i*3.4+t*.6);
          const a=.42+.17*Math.sin(i*2.35);
          for(let j=0;j<7;j++){
            const px=x+(j-3)*9,py=y+5*Math.sin(i*8+j*4)-3;
            const rx=19+6*Math.cos(i+j),ry=12+6*Math.sin(i*3+j*5);
            if(fast){
              lc.globalAlpha=a;lc.drawImage(cloudSprite(),px-rx,py-ry,rx*2,ry*2);lc.globalAlpha=1;
            }else{
              lc.save();lc.translate(px,py);lc.scale(rx,ry);
              const mist=lc.createRadialGradient(0,0,0,0,0,1);
              mist.addColorStop(0,'rgba(189,211,247,'+a+')');
              mist.addColorStop(1,'rgba(161,192,241,0)');
              lc.fillStyle=mist;lc.fillRect(-1,-1,2,2);lc.restore();
            }
          }
        }
        lc.restore();
      }
      composite('cloud',.91);return;
    }
    for (const [x,y,w,h] of profile.cloudCrops) sample(x,y,w,h,dx,dy);
    composite('cloud',.96);
  }
  // Flowing water: moving texture, small ripple displacements and highlights
  // clipped to the river. The banks, frame and rocks remain still.
  const seeds = Array.from({length:94},(_,i)=>{
    const rnd=n=>{let x=Math.sin(n*17.277+4.29)*43758.54;return x-Math.floor(x);};
    return {phase:rnd(i+1),spread:rnd(i+300),speed:.085+rnd(i+500)*.1,len:6+rnd(i+700)*23,bright:rnd(i+1000)};
  });
  function water(t,fast) {
    prep();
    const step=fast?8:4,band=step+1;
    for (const [a,b] of (profile===portrait?[[1035,1282],[1575,1670]]:[[657,859],[857,941]])) {
      for (let y=a;y<b;y+=step) {
        const near=(y-a)/(b-a);
        const dx=(1.6+near*4.1)*Math.sin(y*.109-t*3.2)+1.7*Math.sin(y*.045+t*2.2);
        const dy=(1.2+near*2.7)*Math.sin(y*.094-t*4.8);
        const from=Math.max(0,Math.min(VH-band,y-dy));
        lc.drawImage(texture,0,from*img.naturalHeight/VH,img.naturalWidth,Math.min(band,VH-from)*img.naturalHeight/VH,dx,y,VW,band+.1);
      }
    }
    // Specular ripples expand and travel from upstream to the foreground.
    for (let i=0;i<seeds.length;i+=fast?2:1) {
      const s=seeds[i]; const progress=(s.phase+t*s.speed)%1;
      let y, x, scale, warm;
      if(profile===desktop){
        if(i<72){
          y=678+progress*181;
          x=785+progress*115+(s.spread-.5)*(660+progress*120);
          scale=.45+.9*progress;warm=x>900&&x<1000;
        }else{
          y=865+progress*76;
          x=1015+(s.spread-.5)*(160+progress*150);
          scale=.9+progress*.75;warm=true;
        }
      }else if(i<72){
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
    if(profile===desktop){
      // Filets de lumière portés par le courant entre les montants.
      for(const [cx,cy,span,depth,amber] of [[624,793,80,54,0],[785,792,71,57,0],[898,796,84,66,1],[1038,796,73,55,1],[1158,766,94,58,0],[972,882,110,58,1]]){
        for(let i=0;i<29;i+=fast?2:1){
          const a=seeds[i],p=(a.phase+t*(.19+.13*a.bright))%1;
          const x=cx+span*(a.spread-.5)+Math.sin(t*2+i)*3+(p-.5)*12;
          const y=cy+depth*p,len=(4+a.len*.38)*(.6+p);
          lc.strokeStyle=amber?'#ffd18a':'#b8dfff';
          lc.globalAlpha=(.16+.48*a.bright)*Math.sin(Math.PI*p);
          lc.lineWidth=.85+1.1*p;lc.beginPath();lc.moveTo(x-len,y);
          lc.quadraticCurveTo(x,y+1.9*Math.sin(i+3*t),x+len,y+.7);lc.stroke();
        }
      }
      lc.globalAlpha=1;
    }
    composite('water',.95);
  }
  function fire(t,fast) {
    prep();
    const [x0,y0,w,y1,gx,gy,radius]=profile.fire;
    if(profile===desktop){
      ctx.drawImage(texture,1310,587,205,197,1310,587,205,197);
      lc.setTransform(1,0,0,1,0,0);
      const rowStep=fast?3:1;
      for(let row=Math.floor(y0*sy);row<y1*sy;row+=rowStep){
        const y=row/sy,k=Math.min(1,Math.max(0,(812-y)/106));
        const dx=k*(5*Math.sin(.041*y+4.5*t)+2*Math.sin(.076*y+6*t));
        const dy=k*(7*Math.sin(4.5*t+.041*y)+2*Math.cos(.076*y+6*t));
        const rows=Math.min(rowStep,Math.ceil(y1*sy-row));
        lc.drawImage(texture,x0,y+dy,w,rows/sy,(x0+dx)*sx,row,w*sx,rows);
      }

      lc.setTransform(sx,0,0,sy,0,0);
    }else for(let y=y0;y<y1;y+=fast?10:5) {
      const top=Math.max(0,(y1-y)/(y1-y0));
      const dx=(1.8+top*8.4)*Math.sin(y*.086+t*7.2)+top*4*Math.sin(y*.043-t*5.1);
      const dy=2.5*Math.sin(y*.073+t*8.5);
      const band=fast?11:6;
      const from=Math.max(0,Math.min(VH-band,y+dy));
      lc.drawImage(texture,x0*img.naturalWidth/VW,from*img.naturalHeight/VH,w*img.naturalWidth/VW,band*img.naturalHeight/VH,x0+dx,y,w,band);
    }
    const glow=lc.createRadialGradient(gx,gy,0,gx,gy,radius);
    glow.addColorStop(0,'rgba(255,211,91,'+(0.03+0.035*(1+Math.sin(t*4.5+.041*760)))+')');
    glow.addColorStop(1,'rgba(255,118,20,0)');
    lc.fillStyle=glow;lc.fillRect(gx-radius,gy-radius,radius*2,radius*2);
    composite('fire',profile===desktop?1:.95);
  }
  function tick(ts) {
    frame=0;
    if (motion.matches || document.hidden || scene.hidden) return;
    const fast=videoPriority();
    if (ts-last >= 1000/(fast?lightMode.fps:25) && resize(fast)) {
      last=ts;
      ctx.clearRect(0,0,VW,VH);
      const t=ts/1000;
      clouds(t,fast);water(t,fast);fire(t,fast);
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

