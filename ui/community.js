addTranslations(`
Perfil|Profile|Perfil|Profil|الملف الشخصي
Nome público|Display name|Nombre público|Nom public|الاسم العام
Sobre mim|About me|Sobre mí|À propos|نبذة عني
Salvar|Save|Guardar|Enregistrer|حفظ
Capa|Cover|Portada|Couverture|الغلاف
Foto|Avatar|Foto|Avatar|الصورة
Comentários|Comments|Comentarios|Commentaires|التعليقات
Comentar|Comment|Comentar|Commenter|تعليق
Notificações|Notifications|Notificaciones|Notifications|الإشعارات
Denunciar|Report|Denunciar|Signaler|إبلاغ
Motivo|Reason|Motivo|Motif|السبب
Moderação|Moderation|Moderación|Modération|الإشراف
Ocultar|Hide|Ocultar|Masquer|إخفاء
Arquivar|Dismiss|Archivar|Classer|أرشفة
Enviado|Sent|Enviado|Envoyé|تم الإرسال
Imagem inválida|Invalid image|Imagen no válida|Image non valide|صورة غير صالحة
Avaliar|Rate|Valorar|Évaluer|تقييم
`)
const readRows=path=>api('/rest/v1/'+path,undefined,'GET')
async function readAll(path){
 const rows=[]
 for(let offset=0;;offset+=500){
  const part=await readRows(path+(path.includes('?')?'&':'?')+'limit=500&offset='+offset)
  rows.push(...part)
  if(part.length<500)return rows
 }
}
const writeRow=(path,body,method)=>api('/rest/v1/'+path,body,method)
const objectPath=(bucket,id)=>url+'/storage/v1/object/public/'+bucket+'/'+id+'.webp'
const privateKey=name=>url+(session?.user.id||'')+name
const owns=p=>Boolean(session&&p&&p.owner_id===session.user.id)
const imageTypes=['image/jpeg','image/png','image/webp']
let profiles=new Map(),stats=new Map(),socket,unread=0
const author=id=>'<span class="author"><img loading="lazy" src="'+objectPath('avatars',id)+'" alt="">'+esc(profiles.get(id)?.display_name||id.slice(0,8))+'</span>'
const photoInput=(name,title)=>'<label>'+t(title)+'<input type="file" name="'+name+'" accept="'+imageTypes+'"></label>'
async function uploadImage(bucket,id,file){
 if(!file?.size)return
 if(file.size>15728640||!imageTypes.includes(file.type))throw Error(t('Imagem inválida'))
 const bitmap=await createImageBitmap(file)
 const canvas=document.createElement('canvas'),scale=Math.min(1,(bucket==='avatars'?400:1440)/Math.max(bitmap.width,bitmap.height))
 canvas.width=Math.max(1,Math.round(bitmap.width*scale))
 canvas.height=Math.max(1,Math.round(bitmap.height*scale))
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
 bitmap.close()
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.85))
 if(!blob||blob.type!=='image/webp')throw Error(t('Imagem inválida'))
 await ensureLogin()
 const res=await fetch(url+'/storage/v1/object/'+bucket+'/'+id+'.webp',{method:'POST',headers:{...authHeaders(),'Content-Type':'image/webp','x-upsert':'true'},body:blob})
 if(!res.ok)throw Error(t('Erro')+' '+res.status)
}
async function syncCommunity(){
 const current=session,host=url
 const [users,scores,favs,downloads,notices,teamRole]=await Promise.all([
 readRows('profiles'),readRows('post_stats'),...(session?[readRows('favorites?select=post_id'),readRows('downloads?select=post_id'),readRows('notifications?seen=eq.false&select=id'),readRows('rpc/my_hub_role')]:[])])
 if(current!==session||host!==url)return
 profiles=new Map(users.map(r=>[r.user_id,r]))
 stats=new Map(scores.map(r=>[r.id,r]))
 if(session){
 save('Favoritos',favs.map(r=>r.post_id))
 save('Meus Downloads',downloads.map(r=>r.post_id))
 session.hubRole=teamRole
 void heartbeat();socialEvent()
 unread=notices.length
 }
 render()
}
function live(){
 socket?.close()
 socket=null
 if(!url||!window.WebSocket)return
 const client=socket=new WebSocket(url.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(key)+'&vsn=1.0.0')
 let ref=0,beat
 const send=(topic,event,payload)=>client.send(JSON.stringify({topic,event,payload,ref:String(++ref)}))
 client.onopen=()=>{
 const watch=(event,table,extra)=>({event,schema:'public',table,...extra})
 const changes=[watch('*','comments')]
 if(session)changes.push(watch('*','friendships'),watch('INSERT','direct_messages'),watch('*','chat_messages'),watch('INSERT','notifications',{filter:'user_id=eq.'+session.user.id}))
 send('realtime:community','phx_join',{config:{postgres_changes:changes,broadcast:{self:false},presence:{key:''}},...(session?{access_token:session.access_token}:{})})
 beat=setInterval(()=>send('phoenix','heartbeat',{}),25000)
 }
 client.onclose=()=>{clearInterval(beat);setTimeout(()=>{if(socket===client)live()},5000)}
 client.onmessage=e=>{
 if(socket!==client)return
 const msg=JSON.parse(e.data)
 if(msg.event==='system'&&msg.payload.status==='ok'){chatEvent();socialEvent()}
 if(msg.event!=='postgres_changes')return
 const table=msg.payload.data.table
 if(['friendships','direct_messages'].includes(table))socialEvent()
 else if(table==='chat_messages')chatEvent()
 else if(table==='notifications'){unread++;render()}
 else if(itemId)loadComments(itemId).catch(e=>toast(String(e)))
 }
}
async function communityAction(act){
 const [a,id,n]=act.split(':'),user=session.user
 switch(a){
 case 'profile':{
 const p=profiles.get(user.id)
 return modal(t('Perfil'),'<form id="profile"><input required maxlength="40" name="display_name" placeholder="'+t('Nome público')+'" value="'+esc(p?.display_name||'')+'"><textarea name="bio" maxlength="400" placeholder="'+t('Sobre mim')+'">'+esc(p?.bio||'')+'</textarea>'+photoInput('avatar','Foto')+'<button class="primary">'+t('Salvar')+'</button></form>')
 }
 case 'rate':{
 const path='ratings?post_id=eq.'+id+'&user_id=eq.'+user.id
 if((await readRows(path)).length)await writeRow(path,{score:+n},'PATCH')
 else await writeRow('ratings',{post_id:id,score:+n})
 await syncCommunity();return action('show:'+id)
 }
 case 'flagPost':case 'flagComment':
 return modal(t('Denunciar'),'<form id="report"><input type="hidden" name="'+(a==='flagPost'?'post_id':'comment_id')+'" value="'+id+'"><textarea name="reason" required maxlength="500" placeholder="'+t('Motivo')+'"></textarea><button>'+t('Denunciar')+'</button></form>')
 case 'inbox':{
 const rows=await readRows('notifications?select=*,comments(post_id,body)&order=created_at.desc')
 modal(t('Notificações'),rows.map(r=>r.comments&&items.some(p=>p.id===r.comments.post_id)?btn('show:'+r.comments.post_id,esc(r.comments.body),'row'):'').join('')||t('Nenhum item encontrado.'))
 if(unread)await writeRow('notifications?seen=eq.false',{seen:true},'PATCH')
 unread=0;render();return
 }
 case 'moderation':{
 const rows=await readRows('reports?state=eq.open&select=*,comments(body),posts(title)')
 return modal(t('Moderação'),rows.map(r=>'<p>'+esc(r.posts?.title||r.comments?.body||'—')+'</p><b>'+esc(r.reason)+'</b><div>'+btn('review:'+r.id+':hide',t('Ocultar'))+btn('review:'+r.id+':dismiss',t('Arquivar'))+'</div>').join('')||t('Nenhum item encontrado.'))
 }
 case 'review':
 await api('/functions/v1/moderate',{report:id,hide:n==='hide'})
 await connect(url,key);return communityAction('moderation')
 }
}
async function communitySubmit(form,d){
 if(form.id==='comment'){
 await writeRow('comments',{post_id:form.dataset.id,body:d.body})
 form.reset();return loadComments(form.dataset.id)
 }
 if(form.id==='profile'){
 const {avatar,...values}=d,id=session.user.id
 if(profiles.has(id))await writeRow('profiles?user_id=eq.'+id,values,'PATCH')
 else await writeRow('profiles',values)
 await syncCommunity()
 await uploadImage('avatars',id,avatar)
 }
 if(form.id==='report')await writeRow('reports',d)
 $('dialog').close();toast(t('Enviado'))
}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.hidden=true},true)
