addTranslations(`
Downloads|Downloads|Descargas|Téléchargements|تنزيلات
Alterações salvas|Changes saved|Cambios guardados|Modifications enregistrées|تم حفظ التغييرات
Não foi possível salvar. Atualize a publicação.|Could not save. Refresh the post.|No se pudo guardar. Actualiza la publicación.|Enregistrement impossible. Actualisez la publication.|تعذر الحفظ. حدّث المنشور.
Categoria|Category|Categoría|Catégorie|الفئة
Visão geral|Overview|Resumen|Aperçu|نظرة عامة
Instalação|Installation|Instalación|Installation|التثبيت
Imagens|Images|Imágenes|Images|الصور
Vídeo|Video|Vídeo|Vidéo|الفيديو
Descrição|Description|Descripción|Description|الوصف
Versão|Version|Versión|Version|الإصدار
Publicado|Published|Publicado|Publié|تاريخ النشر
Tamanho|Size|Tamaño|Taille|الحجم
Formato|Format|Formato|Format|الصيغة
Compatibilidade|Compatibility|Compatibilidad|Compatibilité|التوافق
Autor|Author|Autor|Auteur|المؤلف
Requisitos|Requirements|Requisitos|Configuration requise|المتطلبات
Compartilhar|Share|Compartir|Partager|مشاركة
Seguir|Follow|Seguir|Suivre|متابعة
Seguindo|Following|Siguiendo|Abonné|متابَع
Publicações|Posts|Publicaciones|Publications|المنشورات
Editar publicação|Edit post|Editar publicación|Modifier la publication|تعديل المنشور
Não informado|Not provided|Sin información|Non renseigné|غير متوفر
Copiar código do item|Copy item code|Copiar código del artículo|Copier le code du projet|نسخ رمز العنصر
Copiado|Copied|Copiado|Copié|تم النسخ
Voltar|Back|Volver|Retour|رجوع
Tags separadas por vírgulas|Comma-separated tags|Etiquetas separadas por comas|Tags séparés par des virgules|وسوم مفصولة بفواصل
Substituir galeria (até 8 imagens)|Replace gallery (up to 8 images)|Reemplazar galería (hasta 8 imágenes)|Remplacer la galerie (8 images max.)|استبدال المعرض (حتى 8 صور)
Cole o código na busca do PS2 HUB.|Paste the code into PS2 HUB search.|Pega el código en la búsqueda de PS2 HUB.|Collez le code dans la recherche PS2 HUB.|ألصق الرمز في بحث PS2 HUB.
Abrir no YouTube|Open on YouTube|Abrir en YouTube|Ouvrir dans YouTube|فتح في يوتيوب
`)
let itemId=null,itemTab=0,photo=0,fromY=0,previousQuery='',comments=[],revision=0
const tabs=['Visão geral','Instalação','Imagens','Vídeo','Comentários']
const paths={
 back:'M20 12H4m7-7-7 7 7 7',get down(){return navPaths[8]},
 doc:'M5 3h10l4 4v14H5ZM9 11h6m-6 5h6M14 3v5h5',
 image:'M2 4h20v16H2ZM2 17l7-7 5 5 3-3 5 5M16 8h1',
 play:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 8l6 4-6 4Z',
 chat:'M3 4h18v13H9l-6 4ZM7 10h1m3 0h1m3 0h1',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0Z',
 save:'M5 3h14v18l-7-5-7 5Z',check:'M4 12l5 5L20 6',
 share:'M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 11l8-5m-8 7 8 5',
 date:'M3 5h18v16H3ZM3 10h18M8 3v4m8-4v4',get chip(){return navPaths[2]},
 disk:'M3 16l3-12h12l3 12v4H3ZM3 15h18M7 17h1'
}
const glyph=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'
const coverImage=p=>objectPath('covers',p.id)+'?v='+revision
const pictures=p=>Array.from({length:p.gallery_count||0},(_,i)=>objectPath('covers',p.id+'/'+(i+1))+'?v='+revision)
function gallery(p,all=false){
 const images=pictures(p)
 if(!images.length)return all?'<p>'+t('Não informado')+'</p>':''
 const thumbs=images.map((src,i)=>btn('photo:'+i,'<img src="'+src+'" alt="'+t('Imagens')+' '+(i+1)+'">',photo===i?'chosen':''))
 if(all)return '<div class="shots all">'+thumbs.join('')+'</div>'
 const start=Math.max(0,Math.min(photo-1,thumbs.length-4))
 return '<div class="gallery"><div class="shots">'+thumbs.slice(start,start+4).join('')+'</div>'+
 (images.length>1?btn('step:-1','‹','prev')+btn('step:1','›','next')+'<div class="pager">'+images.map((_,i)=>btn('photo:'+i,'<span>'+ (i+1)+'</span>',photo===i?'chosen':'')).join('')+'</div>':'')+'</div>'
}
function itemContent(p){
 if(itemTab===1)return '<h2>'+glyph('down')+t('Instalação')+'</h2><p>'+esc(p.installation||p.description)+'</p>'
 if(itemTab===2)return gallery(p,true)
 if(itemTab===3)return p.video_id?'<iframe title="YouTube" src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(p.video_id)+'" allowfullscreen></iframe>'+btn('video:'+p.id,t('Abrir no YouTube'),'link'):'<p>'+t('Não informado')+'</p>'
 if(itemTab===4)return (session?'<form id="comment" data-id="'+p.id+'"><textarea required maxlength="1500" name="body" placeholder="'+t('Comentar')+'"></textarea><button class="primary">'+t('Comentar')+'</button></form>':btn('account',t('Entrar'),'primary'))+'<div id="thread" data-id="'+p.id+'">'+commentList()+'</div>'
 return gallery(p)+'<h2>'+glyph('doc')+t('Descrição')+'</h2><p>'+esc(p.description)+'</p>'
}
function commentList(){
 return comments.map(c=>'<div class="comment">'+author(c.user_id)+'<p>'+esc(c.body)+'</p>'+(session?btn('flagComment:'+c.id,t('Denunciar'),'link'):'')+'</div>').join('')
}
function itemPage(p){
 const id=p.id,score=stats.get(id),owner=p.owner_id,profile=profiles.get(owner)
 const saved=list('Favoritos').includes(id),following=list('following').includes(owner)
 if(photo>=(p.gallery_count||0))photo=-1
 const cover=photo<0?coverImage(p):pictures(p)[photo]
 const tags=(p.tags||'').split(',').map(s=>s.trim()).filter(Boolean)
 const actions=(!p.github_repo||p.asset&&!p.syncError)?btn('download:'+id,glyph('down')+t('Baixar')+(unsized(p)?'':' ('+size(p)+')'),'primary'):''
 const metadata=[
 ['chip','Versão',p.release?.tag||p.github_tag||p.version],
 ['date','Publicado',p.created_at&&new Date(p.created_at).toLocaleDateString(lang,{dateStyle:'medium'})],
 ['disk','Tamanho',unsized(p)?'—':size(p)],['doc','Formato',(p.asset?.ext||p.ext||p.github_asset?.split('.').pop())?.toUpperCase()],
 ['check','Compatibilidade',p.compatibility]]
 const title=(icon,key)=>'<h3>'+glyph(icon)+t(key)+'</h3>'
 return `<div class="item">
 <div class="trail"><button aria-label="${t('Voltar')}" data-act="back">${glyph('back')}</button>${btn('go:Início',t('Início'))} › ${btn('go:'+p.category,t(p.category))} › <span>${esc(p.title)}</span></div>
 <div class="item-layout"><div class="item-main">
 <div class="summary">
 <div class="poster">${symbol(p.category,2.5)}<img src="${cover}" alt="" data-act="zoom"></div>
 <div class="info"><em>${t(p.category)}</em><h1>${esc(p.title)}</h1>
 <div class="numbers"><b>★ ${score?.rating??'—'}</b> ${glyph('down')} ${(score?.downloads||0).toLocaleString(lang)} ${t('Downloads')}</div>
 <p>${esc(p.description)}</p><div class="tags">${[...new Set([t(p.category),'PS2',...tags])].map(x=>'<span>'+esc(x)+'</span>').join('')}</div></div></div>
 <div class="tabbar">${tabs.map((label,i)=>btn('tab:'+i,glyph(['doc','down','image','play','chat'][i])+t(label)+(i===2?' ('+(p.gallery_count||0)+')':i===4?' (<span id="commentCount">'+comments.length+'</span>)':''),itemTab===i?'active':'')).join('')}</div>
 <div class="item-content">${itemContent(p)}</div>
 </div><div class="item-side">
 <div class="buy">${actions}<button data-act="fav:${id}" title="${t(saved?'Remover dos favoritos':'Favoritar')}" aria-pressed="${saved}">${glyph('save')}</button>
 <button data-act="like" title="${t('Avaliar')}">♥</button></div>
 <div class="facts">${metadata.map(([ic,k,v])=>'<div>'+glyph(ic)+'<span>'+t(k)+'</span><strong>'+esc(v||'—')+'</strong></div>').join('')}</div>
 ${modControls(p)}
 <div class="sidebox">${title('user','Autor')}<div class="byline"><div>${author(owner)}<small>${items.filter(a=>a.owner_id===owner).length} ${t('Publicações')}</small></div>${owns(p)?btn('editItem:'+id,t('Editar publicação')):btn('follow:'+id,t(following?'Seguindo':'Seguir'))}</div>${profile?.bio?'<p>'+esc(profile.bio)+'</p>':''}</div>
 <div class="sidebox">${title('chip','Requisitos')}${(p.requirements||'').split('\n').filter(s=>s.trim()).map(x=>'<div class="req">'+glyph('check')+esc(x)+'</div>').join('')||'<p>'+t('Não informado')+'</p>'}</div>
 <div class="sidebox">${title('share','Compartilhar')}<div class="social">${btn('copyItem:'+id,glyph('share')+t('Copiar código do item'))}${['WhatsApp','Telegram','X'].map(site=>btn('share:'+site,site)).join('')}</div><small>${t('Cole o código na busca do PS2 HUB.')}</small></div>
 ${session?btn('flagPost:'+id,t('Denunciar'),'link'):''}</div></div></div>`
}
async function details(p){
 $('dialog').close()
 if(itemId!==p.id){
 if(!itemId){fromY=window.scrollY||0;previousQuery=$('input[type=search]').value}
 itemId=p.id;itemTab=0;photo=-1;comments=[]
 $('input[type=search]').value=''
 window.scrollTo(0,0)
 }
 render()
 await loadComments(p.id)
}
async function loadComments(id){
 const rows=await readRows('comments?post_id=eq.'+id+'&order=created_at.desc')
 if(itemId!==id)return
 comments=rows
 if($('#commentCount'))$('#commentCount').textContent=rows.length
 if($('#thread'))$('#thread').innerHTML=commentList()
}
function editItem(p){
 if(!owns(p))throw Error('403')
 const basic='<label>'+t('Nome do projeto')+'<input required maxlength="80" name="title" value="'+esc(p.title)+'"></label>'+
 '<label>'+t('Categoria')+'<select name="category">'+categoryOptions(p.category)+'</select></label>'+
 '<label>'+t('Descrição')+'<textarea name="description" rows="5" required maxlength="2000">'+esc(p.description)+'</textarea></label>'
 const fields=[['version','Versão',48],['compatibility','Compatibilidade',160],['tags','Tags separadas por vírgulas',240],['installation','Instalação',6000],['requirements','Requisitos',1500],['video_id','Vídeo',512]]
 modal(t('Editar publicação'),'<form id="itemForm" data-id="'+p.id+'">'+basic+fields.map(([name,label,max])=>{
 const value=esc(p[name]||'')
 return '<label>'+t(label)+(max>1000?'<textarea rows="4" name="'+name+'" maxlength="'+max+'">'+value+'</textarea>':'<input name="'+name+'" maxlength="'+max+'" value="'+value+'" placeholder="'+(name==='video_id'?'YouTube URL':t(label))+'">')+'</label>'
 }).join('')+photoInput('cover','Capa')+'<label>'+t('Substituir galeria (até 8 imagens)')+'<input type="file" multiple name="photos" accept="'+imageTypes+'"></label><button class="primary">'+t('Salvar')+'</button></form>')
}
function videoId(raw){
 if(!raw)return null
 const match=raw.trim().match(/^(?:https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/))?([a-zA-Z0-9_-]{11})(?:[?&].*)?$/)
 if(!match)throw Error('YouTube URL')
 return match[1]
}
async function saveItem(form,d){
 const id=form.dataset.id,p=items.find(x=>x.id===id)
 if(!owns(p))throw Error('403')
 const {photos,cover,...fields}=d,files=Array.from(form.elements.photos.files)
 fields.title=fields.title.trim()
 fields.description=fields.description.trim()
 if(!fields.title||!fields.description||!cats.includes(fields.category))throw Error(t('Não foi possível salvar. Atualize a publicação.'))
 fields.video_id=videoId(fields.video_id)
 if(files.length>8)throw Error(t('Substituir galeria (até 8 imagens)'))
 await uploadImage('covers',id,cover)
 for(let i=0;i<files.length;i++)await uploadImage('covers',id+'/'+(i+1),files[i])
 if(files.length)fields.gallery_count=files.length
 const result=await api('/rest/v1/posts?id=eq.'+id+'&owner_id=eq.'+p.owner_id,fields,'PATCH',{Prefer:'return=representation'})
 if(result?.length!==1||result[0].id!==id)throw Error(t('Não foi possível salvar. Atualize a publicação.'))
 const updated=items.find(row=>row.id===id)
 if(updated)Object.assign(updated,result[0])
 revision=Date.now();photo=-1
 if($('#itemForm')===form)$('dialog').close()
 render();toast(t('Alterações salvas'))
}
async function itemAction(a,v){
 const p=items.find(x=>x.id===itemId)
 if(!p)return
 switch(a){
 case 'back':itemId=null;$('input[type=search]').value=previousQuery;render();window.scrollTo(0,fromY);return
 case 'tab':itemTab=+v;break
 case 'photo':photo=+v;if(itemTab===2){render();return itemAction('zoom')}break
 case 'step':photo=photo<0?(v==='1'?0:p.gallery_count-1):(photo+Number(v)+p.gallery_count)%p.gallery_count;break
 case 'zoom':return modal(p.title,'<img class="zoom" src="'+(photo<0?coverImage(p):pictures(p)[photo])+'" alt="">')
 case 'follow':save('following',toggled(list('following'),p.owner_id));break
 case 'editItem':return editItem(p)
 case 'like':if(!session)return action('account')
 return modal(t('Avaliar'),[1,2,3,4,5].map(n=>btn('rate:'+p.id+':'+n,n+' ★','link')).join(''))
 case 'video':return invoke('open_public',{kind:'YouTube',value:p.video_id})
 case 'share':return invoke('open_public',{kind:v,value:p.id})
 case 'copyItem':await navigator.clipboard.writeText('PS2HUB:'+p.id);return toast(t('Copiado'))
 }
 render()
}

