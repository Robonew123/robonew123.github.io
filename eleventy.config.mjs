import fs from 'node:fs'
import md from 'markdown-it'
import {katex} from '@mdit/plugin-katex'
import hl from 'highlight.js'
import sharp from 'sharp'

const site=JSON.parse(fs.readFileSync('profile.json'))
const base=(process.env.SITE_URL||site.url||'https://example.invalid').replace(/\/$/,'')
const prefix=new URL(base).pathname.replace(/\/$/,'')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const photos=new Set()
const markdown=md({html:true,highlight:(s,lang)=>hl.getLanguage(lang)?hl.highlight(s,{language:lang}).value:''}).use(katex)
function photo(key,caption='',style=''){
    const src=prefix+'/images/'+key
    const image=photos.has(key)?`<img alt="${escape(caption)}" src="${src}1440.webp" srcset="${src}640.webp 640w, ${src}1440.webp 1440w" sizes="(max-width:740px) 94vw, 920px" loading="${['cover','portrait'].includes(style)?'eager':'lazy'}">`:site.preview?`<div class="slot"><span>Photo · ${key}</span></div>`:''
    if(!image && style==='cover')return '<figure class="cover"><div class="slot" aria-hidden="true"></div></figure>'
  return image?`<figure class="${style}">${image}${caption&&style!=='portrait'?'<figcaption>'+escape(caption)+'</figcaption>':''}</figure>`:''
}
// Keep Markdown portable across root and repository-scoped Pages URLs.
markdown.core.ruler.after('inline','site-links',state=>{
  for(const block of state.tokens){
    for(const token of block.children||[]){
      const href=token.type==='link_open' && token.attrGet('href')
      if(href && /^\/(?!\/)/.test(href))token.attrSet('href',prefix+href)
    }
  }
  // A standalone photo renders with a responsive source set and its caption.
  for(let i=0;i<state.tokens.length-2;i++){
    const [open,line,close]=state.tokens.slice(i,i+3)
    const image=line.children?.[0]
    if(open.type!=='paragraph_open'||close.type!=='paragraph_close'||
       line.children?.length!==1||image?.type!=='image')continue
    const key=image.attrGet('src')?.match(/^photo:([a-z0-9-]+)$/i)?.[1]
    if(!key)continue
    const figure=new state.Token('html_block','',0)
    figure.content=photo(key,image.content)
    state.tokens.splice(i,3,figure)
  }
})
export default function(config){
  if(process.env.GITHUB_ACTIONS && site.preview) throw Error("Review content and disable preview before deploying")
  if(!site.preview && (base.includes('example.invalid')||site.name==='Your name')) throw Error('Set profile name and site URL')
  config.addGlobalData('site',{...site,base,prefix})
  config.setLibrary('md',markdown)
  config.addFilter('renderMarkdown',s=>markdown.render(s||''))
  config.addPassthroughCopy({'node_modules/js-yaml/dist/js-yaml.min.js':'edit/yaml.js','public':'/','node_modules/katex/dist/katex.min.css':'katex.min.css','node_modules/katex/dist/fonts':'fonts'})
  for(const family of ['source-serif-4','source-sans-3']){
    const folder='node_modules/@fontsource-variable/'+family
    config.addPassthroughCopy({[folder+'/files/'+family+'-latin-wght-*.woff2']:'fonts',[folder+'/LICENSE']:'fonts/'+family+'.txt'})
  }
  config.addWatchTarget('photos')
  config.on('eleventy.before',async()=>{
    fs.mkdirSync('_site/images',{recursive:true})
    photos.clear()
    for(const file of fs.readdirSync('photos').filter(f=>/^[\w-]+\.(jpg|jpeg|png|webp)$/i.test(f))){
      const key=file.split('.')[0]
      const img=sharp('photos/'+file).rotate()
      for(const w of [640,1440]) await img.clone().resize(w).webp({quality:83}).toFile('_site/images/'+key+w+'.webp')
      await img.clone().resize(1200,630).jpeg().toFile('_site/images/'+key+'.jpg')
      photos.add(key)
    }
  })
  config.addFilter('share',k=>base+(photos.has(k)?'/images/'+k+'.jpg':'/share.png'))
  config.addFilter('dateLabel',d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}))
  config.addFilter('iso',d=>new Date(d).toISOString())
  config.addFilter('plain',s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim())
  config.addFilter('minutes',s=>Math.max(1,Math.ceil(s.replace(/<[^>]+>/g,' ').trim().split(/\s+/).length/210)))
  config.addShortcode('photo',photo)
  for(const group of ['posts','research','publications']) config.addCollection(group,c=>c.getFilteredByGlob('content/'+group+'/*.md').reverse())
  return {dir:{input:'content'},markdownTemplateEngine:false,htmlTemplateEngine:'njk'}
}
