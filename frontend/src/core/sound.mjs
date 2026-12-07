let ctx=null;
const KEY='adenly.sound';

export function isSoundEnabled(){
 try{return localStorage.getItem(KEY)!=='off';}catch{return true;}
}

export function setSoundEnabled(on){
 try{localStorage.setItem(KEY,on?'on':'off');}catch{/* Private mode may block storage. */}
}

function tone(freq,dur,delay=0,gainVal=0.055,type='triangle'){
 if(!isSoundEnabled()||typeof window==='undefined')return;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return;
 try{
  if(!ctx)ctx=new AC();
  if(ctx.state==='suspended')void ctx.resume();
  const t0=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,t0);
  gain.gain.setValueAtTime(0.0001,t0);
  gain.gain.exponentialRampToValueAtTime(gainVal,t0+0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  osc.connect(gain);gain.connect(ctx.destination);
  osc.start(t0);osc.stop(t0+dur+0.01);
 }catch{/* Ignore autoplay or Web Audio restrictions cleanly. */}
}

export function playFlip(){
 tone(480,0.045,0,0.035,'sine');
}

export function playCorrect(combo=1){
 const step=Math.min(5,Math.max(0,(Number(combo)||1)-1));
 const base=523.25*Math.pow(1.059463,step);
 tone(base,0.09,0,0.055,'sine');
 tone(base*1.25,0.12,0.055,0.055,'sine');
}

export function playWrong(){
 tone(190,0.08,0,0.055,'triangle');
 tone(150,0.11,0.065,0.05,'triangle');
}

export function playFanfare(){
 tone(523.25,0.11,0,0.06,'sine');
 tone(659.25,0.12,0.085,0.06,'sine');
 tone(783.99,0.22,0.17,0.065,'sine');
}
