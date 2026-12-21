const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
module.exports=class{
 data(){return {layout:false,formats:['feed.xml','sitemap.xml','search.json'],pagination:{data:'formats',size:1,alias:'format'},permalink:d=>d.format,eleventyExcludeFromCollections:true}}
 render({format,collections,site}){
 const pages=collections.all.filter(p=>p.url?.endsWith('/'))
 if(format==='search.json')return JSON.stringify(pages.map(p=>({title:p.data.title,url:site.prefix+p.url,text:[p.data.topics,p.data.category,p.templateContent.replace(/<[^>]*>/g,' ')].join(' ')})))
 if(format==='sitemap.xml')return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(p=>'<url><loc>'+site.base+p.url+'</loc></url>').join('')+'</urlset>'
 return '<rss version="2.0"><channel><title>'+xml(site.name)+'</title><link>'+site.base+'/</link><description>Writing and research notes</description>'+collections.posts.map(p=>'<item><title>'+xml(p.data.title)+'</title><link>'+site.base+p.url+'</link><guid>'+site.base+p.url+'</guid><pubDate>'+p.date.toUTCString()+'</pubDate><description>'+xml(p.data.summary||'')+'</description></item>').join('')+'</channel></rss>'
 }}
