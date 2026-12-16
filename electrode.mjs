// Lookup on demand only. Body IDs are identifiers, never array offsets.
export function locate(c,q){
  const {net:{get,columns:{xyz}},n,groups}=c;
  if(q.group)return (groups[q.group]||[]).filter(i=>i<n);
  const hits=[];
  if(q.point){
    if(!xyz)return hits;
    const [x,y]=q.point;
    for(let i=0;i<n;i++)if(xyz[i*3]>=0&&Math.hypot(xyz[i*3]-x,xyz[i*3+1]-y)<=q.radius)hits.push(i);
    return hits;
  }
  const terms=new Set(String(q.search||'').trim().toLowerCase().split(/[,;\s]+/).filter(Boolean));
  if(!terms.size)return hits;
  for(let i=0;i<n;i++){
    const name=String(get('type',i)||'').toLowerCase();
    if(terms.has(name)||terms.has(String(get('bodyId',i))))hits.push(i);
  }
  return hits;
}
export function suggestions(c,text){
  const out=[],q=text.toLowerCase().trim(),seen=new Set();
  for(let i=0;q&&i<c.n&&out.length<20;i++){
    const type=c.net.get('type',i)||'',id=String(c.net.get('bodyId',i));
    if(!type.toLowerCase().includes(q)&&!id.startsWith(q))continue;
    if(type&&!seen.has(type)){out.push([type,'Type entier']);seen.add(type)}
    out.push([id,type||'Sans type']);
  }
  return out;
}
