const el=id=>document.getElementById(id)
let p,late=false,closed=[]
function show(id){
 const t=p.tables[id-1]
 document.querySelectorAll('#hall button').forEach(b=>b.classList.toggle('active',+b.value===id))
 el('detail').innerHTML='<h3>Table '+id+'</h3>'+(t.closed?'Closed due to cold draught':t.used+' / 10 · '+(t.access?'Accessible & warm':t.warm?'Warm':'Cooler'))+t.groups.map(f=>'<p>Family '+f.id+' · '+f.size+' guests'+(f.access?'<br>Wheelchair access':'')+(f.warm?'<br>Warmth required':'')+'</p>').join('')
}
function render(){
 p=plan(late,closed,p?.seats)
 const n=p.waiting.reduce((s,f)=>s+f.size,0)
 el('stats').textContent=(p.total-n)+' seated　·　'+n+' waiting　·　'+p.moves.reduce((s,m)=>s+m.size,0)+' moved　·　'+(440-10*closed.length-p.total+n)+' available'
 el('add').disabled=late;el('wind').disabled=!!closed.length
 el('hall').replaceChildren()
 for(const t of p.tables){
  const b=document.createElement('button')
  b.value=t.id;b.className=t.closed?'off':t.access?'access':t.warm?'':'cool'
  b.innerHTML=(p.moves.some(m=>m.to===t.id)?'◇':'')+'T'+t.id+'<small>'+(t.closed?'×':t.used+'/10')+'</small>'
  b.onclick=()=>show(t.id);el('hall').append(b)
 }
 el('log').innerHTML=p.moves.map(m=>'<p>Family '+m.family+' · T'+m.from+' → T'+m.to+'</p>').join('')||'<p>No existing guests moved.</p>'
 show(p.moves[0]?.to||p.seats[81]||1)
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();let n=document.querySelector('input').valueAsNumber;if(p.seats[n])show(p.seats[n]);else el('detail').textContent='Family not seated.'}
el('add').onclick=()=>{late=true;render()}
el('wind').onclick=()=>{closed=[1,2];render()}
el('reset').onclick=()=>{p=null;late=false;closed=[];render()}
render()
