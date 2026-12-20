let audio;
export function sound(){
  if(!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume();
  return audio;
}
