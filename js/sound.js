/* أصوات مركّبة من المتصفح، بدون ملفات */
(()=>{let ctx,muted=false;
const tone=(f,t,d,type='triangle',v=.18,to)=>{const o=ctx.createOscillator(),g=ctx.createGain(),s=ctx.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.015);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(ctx.destination);o.start(s);o.stop(s+d+.02)};
const S={open(){tone(260,0,.22,'triangle',.2,620)},pass(){tone(520,0,.14);tone(390,.13,.2)},reveal(){tone(440,0,.12);tone(660,.1,.25)},
points(){[523,659,784,1047].forEach((f,i)=>tone(f,i*.08,.24))},none(){tone(300,0,.25,'triangle',.16,200)},tick(){tone(880,0,.06,'square',.05)},
up(){tone(220,0,.5,'sawtooth',.13,110)},pit(){tone(700,0,.5,'sawtooth',.1,90)},tap(){tone(600,0,.05,'triangle',.08)},
win(){[523,523,523,698,880,784,880,1047].forEach((f,i)=>tone(f,i*.14,i===7?.9:.2,'triangle',.22))}};
window.Sound={play(n){if(muted)return;try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();S[n]()}catch(e){}},get muted(){return muted},set muted(v){muted=v}}})();
