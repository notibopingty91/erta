const $ = selector => document.querySelector(selector);
const message = $('#error');

const volume = $('#volume');
const dialog = $('dialog');
export const video={playing:false,volume:.35,loaded:false};
export function nativeView(open){
  $('#projection').classList.toggle('preview',open);
  $('#preview').setAttribute('aria-pressed',String(open));
  $('#preview-close').hidden=!open;
  if(open && document.pointerLockElement)document.exitPointerLock();
}
$('#preview').onclick=()=>nativeView(!$('#projection').classList.contains('preview'));
$('#preview-close').onclick=()=>nativeView(false);
$('#pause').onclick=()=>{
  if(video.local){
    if(video.local.paused)startLocal(video.local);
    else video.local.pause();
  }else command(video.playing?'pauseVideo':'playVideo');
};
$('#max').onclick=()=>{volume.value=100;volume.oninput()};
function playState(value){
  video.playing=value===1;
  $('#pause span').textContent=video.playing?'Pause':'Lecture';
}

$('#info').onclick = () => dialog.showModal();
$('#close').onclick = () => dialog.close();
if (!document.fullscreenEnabled) $('#full').hidden = true;
$('#full').onclick = () => document.fullscreenElement
  ? document.exitFullscreen() : document.documentElement.requestFullscreen();

function videoID(text) {
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
    const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
    const [kind, id] = url.pathname.substring(1).split('/');
    if (url.username || url.password || url.port) return;
    let key;
    if (host === 'youtu.be') key = kind;
    else if (host === 'youtube.com') {
      if (kind === 'watch') key = url.searchParams.get('v');
      if (['live', 'shorts', 'embed'].includes(kind)) key = id;
    }
    if (/^[A-Za-z0-9_-]{11}$/.test(key || '')) return key;
  } catch { return; }
}

const youtube = 'https://www.youtube-nocookie.com';
let frame, timeout, handshake, buffering;
function send(payload) {
  frame?.contentWindow?.postMessage(JSON.stringify({id: 1, channel: 'widget', ...payload}), youtube);
}
function command(func, ...args) {
  send({event: 'command', func, args});
}
function done() {
  clearInterval(handshake);
  clearTimeout(timeout);
  clearTimeout(buffering);
}
window.addEventListener('message', event => {
  if (!frame || event.origin !== youtube || event.source !== frame.contentWindow) return;
  let data;
  try { data = JSON.parse(event.data); } catch { return; }
  if (data?.event === 'onReady' || data?.event === 'initialDelivery') {
    if (!volume.disabled) return;
    done();
    volume.disabled = false;
    message.textContent = '';
    command('addEventListener', 'onError');
    command('addEventListener', 'onAutoplayBlocked');
    command('addEventListener', 'onStateChange');
    volume.oninput();
    command('playVideo');
    buffering=setTimeout(()=>{
      if (!message.textContent) message.textContent='Lecture en attente. Ouvre le lecteur et appuie sur ▶ ou utilise le lien YouTube.';
    },12000);
  }
  if (data?.event === 'onStateChange') playState(data.info);
  if (data?.event === 'infoDelivery' && typeof data.info?.playerState==='number') playState(data.info.playerState);
  if (data?.event === 'onStateChange' && [1,2].includes(data.info)) {
    clearTimeout(buffering);
    if (!$('#link').matches(':focus')) message.textContent='';
  }
  if (data?.event === 'onAutoplayBlocked') message.textContent = 'Ouvre le lecteur (Y) et appuie sur ▶ pour autoriser le son.';
  if (data?.event === 'onError' || data?.info?.errorCode > 0) {
    done();
    playState(0);
    message.textContent = 'Vidéo indisponible ici. Essaie un autre lien ou ouvre-la sur YouTube.';
  }
  if (data?.event === 'infoDelivery' && typeof data.info?.volume === 'number') {
    volume.value = data.info.muted ? 0 : data.info.volume;
    video.volume=+volume.value/100;
    $('.volume output').textContent = volume.value + ' %';
  }
});

function stop() {
  done();
  if(video.local){
    const media=video.local;
    video.local=null;
    media.pause();
    URL.revokeObjectURL(media.src);
    media.removeAttribute('src');media.load();
  }
  $('#preview').hidden=$('#external').hidden=false;
  video.loaded=false;
  playState(0);
  nativeView(false);
  frame = null;
  $('#screen iframe')?.remove();
  $('#video-actions').hidden=true;
  volume.disabled=false;
  message.textContent = '';
}
$('#stop').onclick=()=>{stop();video.onSource?.('youtube')};
volume.oninput = () => {
  video.volume=+volume.value/100;
  if(video.local)video.local.volume=video.volume;
  $('.volume output').textContent = volume.value + ' %';
  command('setVolume', +volume.value);
  command(+volume.value ? 'unMute' : 'mute');
};

async function startLocal(media){
  try{await media.play()}
  catch(e){if(video.local===media)message.textContent='Lecture locale impossible · '+e.message}
}
export function openLocal(file){
  stop();
  const media=video.local=document.createElement('video');
  media.playsInline=true;media.loop=true;
  media.volume=video.volume;
  media.onplaying=()=>{if(media===video.local){message.textContent='';playState(1)}};
  media.onpause=()=>{if(media===video.local)playState(0)};
  media.onerror=()=>{
    if(media!==video.local)return;
    $('#stop').click();
    message.textContent='Vidéo illisible. Essaie un fichier WebM ou MP4 compatible.';
  };
  media.src=URL.createObjectURL(file);
  video.loaded=true;
  $('#preview').hidden=$('#external').hidden=true;
  $('#video-actions').hidden=false;
  video.onSource('local');
  startLocal(media);
}

$('#music').onsubmit = event => {
  event.preventDefault();
  const id = videoID($('#link').value.trim());
  if (!id) {
    message.textContent = 'Lien YouTube invalide. Colle une URL de vidéo, un lien youtu.be, un Short ou un live.';
    $('#link').focus();
    return;
  }
  stop();
  video.loaded=true;
  video.onSource?.('youtube');
  $('#video-actions').hidden=false;
  $('#link').blur();
  volume.disabled = true;
  $('#external').href = 'https://www.youtube.com/watch?v=' + id;
  frame = document.createElement('iframe');
  frame.title = 'Lecteur YouTube';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  const params = new URLSearchParams({
    enablejsapi: 1, origin: location.origin, controls: 1, playsinline: 1, autoplay: 1, rel: 0
  });
  frame.src = youtube + '/embed/' + id + '?' + params;
  const active = frame;
  frame.onload = () => {
    if (frame !== active) return;
    clearInterval(handshake);
    if (frame && volume.disabled) handshake = setInterval(() => send({event: 'listening'}), 250);
  };
  $('#screen').append(frame);
  frame.tabIndex=-1;
  timeout = setTimeout(() => {
    done();
    message.textContent = 'YouTube ne répond pas. Utilise les commandes de la vidéo ou ouvre-la sur YouTube.';
  }, 12000);
};

// Low-level fluorescent hum. No sound is created before the first click.
let audio;
$('#buzz').onclick = async function () {
  if (!audio) {
    audio = new AudioContext();
    const hum = audio.createOscillator(), gain = audio.createGain();
    hum.type = 'sawtooth';
    hum.frequency.value = 100;
    gain.gain.value = 0.012;
    const tremolo = audio.createOscillator(), intensity = audio.createGain();
    tremolo.frequency.value = 7.3;
    intensity.gain.value = 0.003;
    tremolo.connect(intensity).connect(gain.gain);
    hum.connect(gain).connect(audio.destination);
    hum.start();
    tremolo.start();
  }
  if (this.getAttribute('aria-pressed') === 'true') await audio.suspend();
  else await audio.resume();
  this.setAttribute('aria-pressed', String(audio.state === 'running'));
};
