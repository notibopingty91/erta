// The capture stream is local, ephemeral, and never connected to the speakers.
export class Listening {
  capture=null;
  pending=false;
  async toggle(){
    if(this.capture){this.stop();return}
    if(this.pending)return;
    const label=document.querySelector('#audio-note');
    label.textContent='';
    this.pending=true;
    let stream,context;
    try{
      if(!navigator.mediaDevices?.getDisplayMedia || !window.AudioContext)throw Error();
      const request=navigator.mediaDevices.getDisplayMedia({
        video:true,audio:{suppressLocalAudioPlayback:false},preferCurrentTab:true,systemAudio:'exclude'
      });
      stream=await request;
      const track=stream.getAudioTracks()[0];
      if(!track || track.readyState!=='live' || !stream.active) throw Error();
      context=new AudioContext();
      // The chooser may stay open indefinitely. Only bound the subsequent audio start.
      let timer;
      try{
        await Promise.race([context.resume(),new Promise((_,reject)=>{
          timer=setTimeout(()=>reject(Error('Audio suspendu')),10000);
        })]);
      }finally{clearTimeout(timer)}
      if(track.readyState!=='live'||!stream.active)throw Error('Partage terminé');
      const input=context.createMediaStreamSource(stream);
      const analyser=context.createAnalyser();
      analyser.fftSize=2048;
      analyser.smoothingTimeConstant=.48;
      input.connect(analyser);
      this.capture={stream,context,input,analyser,track,
        samples:new Float32Array(analyser.fftSize),bins:new Uint8Array(analyser.frequencyBinCount)};
      for(const item of stream.getTracks())item.onended=()=>{
        if(this.capture?.stream===stream)this.stop();
      };
    }catch{
      stream?.getTracks().forEach(x=>x.stop());
      if(context)await context.close();
      label.textContent='Audio simulé. Pour mesurer le son, partage cet onglet avec son audio.';
    }finally{
      this.pending=false;
    }
  }
  stop(){
    const c=this.capture;
    this.capture=null;
    if(!c)return;
    c.input.disconnect();
    c.stream.getTracks().forEach(x=>x.stop());
    c.context.close();
  }
  sample(t,playing,volume){
    const c=this.capture;
    if(!c){
      const gain=playing?volume:0;
      const pulse=Math.pow(Math.max(0,Math.cos(t*11.7)),6);
      return {level:gain*(.53+.11*Math.sin(t*5)),bass:gain*(.2+.65*pulse),peak:gain*pulse};
    }
    const {analyser,context,samples,bins}=c;
    analyser.getFloatTimeDomainData(samples);
    analyser.getByteFrequencyData(bins);
    let sum=0, peak=0, bass=0;
    for(const x of samples){
      sum+=x*x;
      peak=Math.max(peak,Math.abs(x));
    }
    const rms=Math.sqrt(sum/samples.length);
    const cutoff=Math.ceil(220*analyser.fftSize/context.sampleRate);
    for(let i=1;i<cutoff;i++)bass+=bins[i]/255;
    return {level:Math.min(1,3.8*rms),bass:bass/(cutoff-1),
      peak:Math.min(1,Math.max(0,(peak-rms)*2))};
  }
}
