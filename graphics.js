import {mobile} from './mobile.js';

// Register before getContext. Some drivers dispatch the error synchronously.
const canvas=document.querySelector('#scene');
export const graphics={attempts:[],events:[],renderer:'inconnu'};
canvas.addEventListener('webglcontextcreationerror',e=>{
  graphics.events.push(e.statusMessage||'refus sans détail du pilote');
});
export let context=null;
try{
  context=canvas.getContext('webgl2',{alpha:true,antialias:!mobile,powerPreference:mobile?'default':'high-performance'});
}catch(e){graphics.events.push(e.message)}
if(context){
  const debug=context.getExtension('WEBGL_debug_renderer_info');
  graphics.renderer=context.getParameter(debug?.UNMASKED_RENDERER_WEBGL??context.RENDERER);
}
export const software=/swiftshader|llvmpipe|softpipe|software|lavapipe|swrast/i.test(graphics.renderer);
