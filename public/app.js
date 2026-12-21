const one=s=>document.querySelector(s)
const theme=one('#theme')
theme.onclick=()=>{
  localStorage.theme=document.documentElement.dataset.theme==='dark'?'light':'dark'
  document.documentElement.dataset.theme=localStorage.theme
  theme.setAttribute('aria-pressed',localStorage.theme==='dark')
}
theme.setAttribute('aria-pressed',document.documentElement.dataset.theme==='dark')
function link(label,url){
  const a=document.createElement('a')
  a.href=url
  a.textContent=label
  return a
}
if(one('#toc')) document.querySelectorAll('article h2').forEach((h,i)=>{
  h.id ||= 'section-'+(i+1)
  one('#toc').append(link(h.textContent,'#'+h.id))
})
const indexURL=new URL('search.json',document.currentScript.src)
let entries=[]
const input=one('input')
input.oninput=()=>{
  const words=input.value.toLowerCase().trim().split(/\s+/)
  const matches=entries.filter(e=>words.every(w=>(e.title+' '+e.text).toLowerCase().includes(w)))
  one('#results').replaceChildren(...matches.map(e=>link(e.title,e.url)))
  if(!matches.length) one('#results').textContent='No matching pages.'
}
one('#search').onclick=async()=>{
  one('dialog').showModal()
  try{
    if(!entries.length)entries=await (await fetch(indexURL)).json()
    input.oninput()
  }catch{one('#results').textContent='Search unavailable. Please reload and try again.'}
}
