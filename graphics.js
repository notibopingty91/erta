import {mobile} from './mobile.js';

// Register before getContext. Some drivers dispatch the error synchronously.
const canvas=document.querySelector('#scene');
export const graphics={attempts:[],events:[],renderer:'inconnu',profile:'aucun'};
canvas.addEventListener('webglcontextcreationerror',e=>{
  graphics.events.push(e.statusMessage||'refus sans détail du pilote');
});
export let context=null;
const defaults={alpha:true,antialias:false,powerPreference:'default'};
for(const [profile,options] of [
  ['standard',{...defaults,antialias:!mobile,powerPreference:mobile?'default':'high-performance'}],
  ['sans anticrénelage',{...defaults,failIfMajorPerformanceCaveat:true}],
  ['compatible',{...defaults,failIfMajorPerformanceCaveat:false}]
]){
  try{context=canvas.getContext('webgl2',options)}
  catch(e){graphics.events.push(e.message)}
  graphics.attempts.push(profile+(context?' ✓':' ×'));
  if(context){graphics.profile=profile;break}
}
if(context){
  const debug=context.getExtension('WEBGL_debug_renderer_info');
  graphics.renderer=context.getParameter(debug?.UNMASKED_RENDERER_WEBGL??context.RENDERER);
}
export const software=/swiftshader|llvmpipe|softpipe|software|lavapipe|swrast/i.test(graphics.renderer);
console.info('WebGL 2',graphics.attempts.join(' · '),graphics.renderer);
