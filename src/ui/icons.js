// Item icons and pilot portraits.

/* ---------- icon ---------- */
function drawIcon(){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,256,256);gr.addColorStop(0,'#123a42');gr.addColorStop(1,'#0b1016');
  g.fillStyle=gr;g.beginPath();g.roundRect(8,8,240,240,52);g.fill();
  g.strokeStyle='#3fc1c9';g.lineWidth=14;g.beginPath();
  for(let i=0;i<6;i++){const a=Math.PI/3*i-Math.PI/2;g.lineTo(128+78*Math.cos(a),128+78*Math.sin(a))}g.closePath();g.stroke();
  g.fillStyle='#3fc1c9';g.beginPath();g.moveTo(128,86);g.lineTo(164,150);g.lineTo(92,150);g.closePath();g.fill();
  g.fillStyle='#53d2a5';g.fillRect(104,162,48,10);
  return c.toDataURL('image/png');
}
