// One owner of the virtual hand. An epoch also invalidates delayed worker replies.
export class Inventory {
  held=null;
  epoch=0;
  objects=new Map();
  constructor(stop){this.stop=stop}
  add(tool){
    if(!tool.id||this.objects.has(tool.id))throw Error('Identifiant déjà utilisé');
    this.objects.set(tool.id,tool);
  }
  select(id){
    const next=this.objects.get(id);
    if(!next)throw Error('Objet inconnu');
    this.stow();
    this.held=next;
    next.take();
  }
  use(){return this.held?.use()}
  stow(){
    if(!this.held)return;
    ++this.epoch;
    this.stop();
    this.held.put();
    this.held=null;
  }
}
