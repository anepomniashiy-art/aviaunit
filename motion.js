/* AVIAUNIT | Coordinates are in pixels of the two source photographs.
   The cowling stays fixed. Only the fan, the spiral on its nose and the sky move. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, period = 8;
  const wide = {w:1672,h:941,cx:1460,cy:522,rx:423,ry:408,skew:-14,px:.66,py:.46,cloud:[1100,300,641],fan:[1020,106,652,835]};
  const tall = {w:891,h:1765,cx:763,cy:1391,rx:354,ry:335,skew:-8,px:.64,py:.74,cloud:[891,548,1217],fan:[397,1048,494,696]};
  function fit(width,height,portrait){
    const p=portrait?tall:wide;
    const scale=Math.max(width/p.w,height/p.h);
    return {p,scale,x:(width-p.w*scale)*p.px, y:(height-p.h*scale)*p.py};
  }
  function makeTile(img,create){
    const overlap=330, width=img.width-overlap, height=img.height;
    const tile=create(width,height), c=tile.getContext('2d');
    // Fold a feathered copy of the left edge into the right edge once at load.
    c.drawImage(img,-overlap,0);
    const alpha=c.createLinearGradient(width-overlap,0,width,0);
    alpha.addColorStop(0,'#000');alpha.addColorStop(1,'#0000');
    c.globalCompositeOperation='destination-in';c.fillStyle=alpha;c.fillRect(0,0,width,height);
    c.globalCompositeOperation='destination-over';c.drawImage(img,width-overlap,0);
    return tile;
  }
  function sky(c,img,p,t){
    const [w,y,h]=p.cloud;
    c.save(); c.clearRect(0,y,w,h); c.beginPath(); c.moveTo(0,y);
    if(p===wide){
      c.lineTo(907,300); c.bezierCurveTo(852,387,831,488,841,588);
      c.bezierCurveTo(851,725,921,853,1031,941);
    }else{
      // The upper and lower contours meet at the tapered wing tip.
      c.lineTo(891,y);c.lineTo(891,922);c.bezierCurveTo(805,904,741,916,673,934);
      c.lineTo(13,1106);c.quadraticCurveTo(0,1111,18,1114);c.lineTo(367,1093);
      c.lineTo(374,1123);c.bezierCurveTo(278,1209,235,1312,235,1420);
      c.bezierCurveTo(235,1562,301,1681,414,1765);
    }
    c.lineTo(0,p.h);c.closePath();c.clip();
    // Each bank runs continuously through the opening, with a feathered overlap.
    function bank(x0,top,width,height,speed,opacity){
      c.globalAlpha=opacity;
      const travel=width, offset=x0-speed*t;
      const left=offset-travel*Math.ceil((offset+width)/travel);
      for(let x=left;x<w;x+=travel){
        if (x+width<=0) continue;
        c.drawImage(img,x,top,width+.35,height);
      }
    }
    c.globalCompositeOperation='screen';
    if(p===wide){
      bank(-435,269,1205,685,8,.40);
      bank(-887,366,1331,612,23,.94);
    }else{
      bank(-644,535,1230,719,9,.52);
      const fade=c.createLinearGradient(0,1020,0,1252);
      fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
      c.globalCompositeOperation='destination-in';c.globalAlpha=1;c.fillStyle=fade;c.fillRect(0,y,w,h);
      c.globalCompositeOperation='screen';
      bank(-770,577,2290,1204,20,.50);
      bank(-1136,1020,1574,778,31,.93);
    }
    c.restore();
  }
  function ellipse(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();
  }
  function radial(c,x,y,r,stops) {
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    for(const [s,color] of stops) grad.addColorStop(s,color);
    return grad;
  }
  function fan(c,atlas,p,t){
    const [x,y,w,h]=p.fan;
    c.save(); c.clearRect(x,y,w,h);
    c.transform(p.rx,0,p.skew,p.ry,p.cx,p.cy);
    c.beginPath(); c.arc(0,0,1,0,TAU); c.clip();
    const turn=t/period, k=Math.floor(turn*24*20+1e-6)%20;
    c.drawImage(atlas,k%5*640,Math.floor(k/5)*832,640,832,-1,-1,1280/832,2);
    // The spinner projects towards the left of the fan axis in this view.
    c.translate(-.037,-.009);
    ellipse(c,0,0,.311,radial(c,-.12,-.23,.57,[[0,'#999592'],[.25,'#3b3a3b'],[.42,'#0f1118'],[.84,'#16171b'],[1,'#4b4540']]));
    ellipse(c,0,0,.300,radial(c,-.16,-.26,.58,[[0,'#454752'],[.23,'#2b2c35'],[.54,'#191a20'],[.8,'#0b0c10'],[1,'#212023']]));
    for(let i=0;i<24;i++){
      const a=TAU*(i/24-turn);
      ellipse(c,.305*Math.cos(a),.305*Math.sin(a),.00245,Math.sin(a)<-.15?'#aaaaaa':'#333335');
    }
    c.translate(-.012,-.005);
    ellipse(c,0,0,.281,radial(c,-.11,-.17,.49,[[0,'#494c57'],[.22,'#30323f'],[.54,'#161821'],[.83,'#0c0d11'],[1,'#202028']]));
    // Project a tapered, painted spiral onto the curved nose surface.
    c.beginPath();
    for(const side of [1,-1]){
      for(let j=0;j<=112;j++){
        const s=side>0?j/112:1-j/112;
        const a=TAU*(-.407+1.48*s-turn);
        const r=.007+.246*Math.pow(s,1.56)+side*.0105*Math.pow(1-s,.45)*Math.min(1,s*16);
        const px=r*Math.cos(a)-.036*Math.sqrt(Math.max(0,1-r*r/.079)),py=r*Math.sin(a);
        if (j===0 && side===1)c.moveTo(px,py);else c.lineTo(px,py);
      }
    }
    c.closePath();c.fillStyle=radial(c,-.16,-.2,.48,[[0,'#ffffff'],[.6,'#f8f8f5'],[1,'#b7b7b5']]);c.fill();
    c.restore();
  }
  if(typeof module!=='undefined' && module.exports) module.exports={fit,sky,fan,makeTile,period};
  else root.AviaMotion={fit,sky,fan,makeTile,period};
})(typeof window === 'undefined' ? null : window);
