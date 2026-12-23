addTranslations(`
Amigos|Friends|Amigos|Amis|الأصدقاء
Pedidos|Requests|Solicitudes|Demandes|الطلبات
Conversas|Chats|Conversaciones|Discussions|المحادثات
Online|Online|En línea|En ligne|متصل
Offline|Offline|Desconectado|Hors ligne|غير متصل
Adicionar amigo|Add friend|Agregar amigo|Ajouter en ami|إضافة صديق
Aceitar|Accept|Aceptar|Accepter|قبول
Recusar|Decline|Rechazar|Refuser|رفض
Cancelar pedido|Cancel request|Cancelar solicitud|Annuler la demande|إلغاء الطلب
Remover amizade|Unfriend|Eliminar amistad|Retirer des amis|إزالة الصديق
Mensagem privada|Private message|Mensaje privado|Message privé|رسالة خاصة
Selecione uma conversa|Select a conversation|Elige una conversación|Choisissez une conversation|اختر محادثة
Mais antigas|Older messages|Mensajes anteriores|Messages précédents|رسائل أقدم
Somente amigos podem enviar mensagens.|Only friends can send messages.|Solo los amigos pueden enviar mensajes.|Seuls les amis peuvent envoyer des messages.|يمكن للأصدقاء فقط إرسال الرسائل.
Selecione um membro da Comunidade para adicionar.|Select a community member to add.|Selecciona a un miembro para agregarlo.|Sélectionnez un membre à ajouter.|اختر عضوًا من المجتمع لإضافته.
`)
let friends=new Map(),threads=new Map(),online=null,peer='',socialTab=0,dmLimit=50
let socialSeq=0,dmSeq=0,socialTimer,heartbeatBusy=false
const accepted=id=>friends.get(id)?.accepted===true
const activeSocial=()=>Boolean(session&&$('dialog').open&&document.getElementById?.('social'))
const newRequests=()=>[...friends.values()].filter(f=>!f.accepted&&f.recipient===session?.user.id).length
function presence(id){
 if(!session||!online)return ''
 const on=online.has(id)
 return '<span class="presence '+(on?'online':'')+'">'+t(on?'Online':'Offline')+'</span>'
}
function resetSocial(){
 ++socialSeq;++dmSeq;clearTimeout(socialTimer)
 friends.clear();threads.clear();online=null;peer='';socialTab=0;dmLimit=50
 if(document.getElementById?.('social')){$('dialog').close();$('dialog').innerHTML=''}
 $('#friends').hidden=true
}
function socialBadge(){
 const count=newRequests()+[...threads.values()].reduce((n,r)=>n+Number(r.unread),0)
 $('#friends').hidden=!session
 $('#friends').textContent=t('Amigos')+(count?' • '+count:'')
 $('#friends').classList?.toggle('hasMail',count>0)
}
async function heartbeat(){
 if(!session||heartbeatBusy)return
 const user=session
 heartbeatBusy=true
 try{await writeRow('rpc/hub_heartbeat',{active:true})}
 catch{if(user===session)online=null}
 finally{heartbeatBusy=false}
}
function stopPresence(){
 if(!session)return
 fetch(url+'/rest/v1/rpc/hub_heartbeat',{method:'POST',keepalive:true,
 headers:{...authHeaders(),'Content-Type':'application/json'},
 body:JSON.stringify({active:false})}).catch(()=>{})
}
async function socialRefresh(){
 if(!session)return
 const user=session,seq=++socialSeq
 const [links,chats,connected]=await Promise.all([readAll('friendships?order=created_at.desc,id.desc'),readAll('rpc/dm_threads?order=latest.desc,peer'),readAll('rpc/online_members?order=user_id')])
 if(seq!==socialSeq||user!==session)return
 friends=new Map(links.map(f=>[f.sender===user.user.id?f.recipient:f.sender,f]))
 threads=new Map(chats.map(c=>[c.peer,c]))
 online=new Set(connected.map(r=>r.user_id))
 socialBadge()
 paintMembers()
 if(activeSocial()){
  paintFriends()
  if(peer){
   if(Boolean(document.getElementById('dmForm'))!==accepted(peer))drawConversation()
   else if($('#dmPane .who'))$('#dmPane .who').innerHTML=identity(peer)
   await loadDM()
  }
 }
}
function socialEvent(){
 if(!session)return
 clearTimeout(socialTimer)
 socialTimer=setTimeout(()=>socialRefresh().catch(()=>{
  online=null
  paintMembers()
  if(activeSocial())paintFriends()
 }),180)
}
function memberCount(){return session&&online?online.size+' '+t('Online')+' / '+directory.size:directory.size}
function friendshipButtons(id){
 if(!session||session.user.id===id)return ''
 const f=friends.get(id)
 if(!f)return btn('invite:'+id,'＋ '+t('Adicionar amigo'),'primary')
 if(f.accepted)return btn('private:'+id,t('Mensagem privada'),'primary')+btn('unfriend:'+id,t('Remover amizade'),'link')
 if(f.sender===session.user.id)return btn('withdraw:'+id,t('Cancelar pedido'))
 return btn('accept:'+id,t('Aceitar'),'primary')+btn('withdraw:'+id,t('Recusar'))
}
function paintFriends(){
 const ids=socialTab===2?[...threads.keys()]:[...friends.keys()].filter(id=>accepted(id)===(socialTab===0))
 if(socialTab===0)ids.sort((a,b)=>Number(online?.has(b))-Number(online?.has(a))||memberName(a).localeCompare(memberName(b),lang))
 $('#socialTabs').innerHTML=['Amigos','Pedidos','Conversas'].map((name,i)=>btn('social:'+i,t(name)+(i===1&&newRequests()?' ('+newRequests()+')':''),i===socialTab?'active':'')).join('')
 $('#friendsList').innerHTML=ids.map(id=>{
 const total=threads.get(id)?.unread
 return socialTab===1?'<div class="request"><div class="person">'+identity(id)+'</div>'+friendshipButtons(id)+'</div>':
 btn('private:'+id,identity(id)+(total?'<b class="counter">'+total+'</b>':''),'person'+(peer===id?' active':''))
 }).join('')||emptyText(socialTab===0?'Selecione um membro da Comunidade para adicionar.':'Nenhum item encontrado.')
}
function drawConversation(){
 $('#dmPane').innerHTML=peer?'<div class="dmHeader"><div class="who">'+identity(peer)+'</div>'+(accepted(peer)?btn('unfriend:'+peer,t('Remover amizade'),'link'):friendshipButtons(peer))+'</div>'+
 '<div id="dmLog" role="log"></div>'+(accepted(peer)?'<form id="dmForm" data-peer="'+peer+'"><input id="dmInput" name="body" required maxlength="2000" autocomplete="off" placeholder="'+t('Mensagem privada')+'"><button class="primary">'+t('Enviar')+'</button></form>':emptyText('Somente amigos podem enviar mensagens.')):emptyText('Selecione uma conversa')
}
async function loadDM(bottom=false,older=false){
 if(!activeSocial()||!peer)return
 const id=peer,user=session,seq=++dmSeq,me=user.user.id
 const path='direct_messages?or=(and(sender.eq.'+me+',recipient.eq.'+id+'),and(sender.eq.'+id+',recipient.eq.'+me+'))&order=created_at.desc,id.desc&limit='+dmLimit
 const rows=await readRows(path)
 if(seq!==dmSeq||peer!==id||user!==session||!activeSocial())return
 const log=$('#dmLog'),h=log.scrollHeight,top=log.scrollTop
 const sticky=bottom||h-top-log.clientHeight<64
 log.innerHTML=(rows.length===dmLimit&&dmLimit<1000?btn('older',t('Mais antigas'),'link'):'')+(rows.reverse().map(row=>
 '<article class="bubble'+(row.sender===me?' mine':'')+'"><p dir="auto">'+esc(row.body)+'</p><time>'+shortDate(row.created_at,'numeric')+'</time></article>'
 ).join('')||emptyText('Comece a conversa'))
 log.scrollTop=older?top+log.scrollHeight-h:sticky?log.scrollHeight:top
 const unseen=rows.filter(r=>r.recipient===me&&!r.seen).map(r=>r.id)
 if(unseen.length&&!document.hidden&&document.hasFocus?.()!==false&&sticky&&!older){
 for(let i=0;i<unseen.length;i+=80){
 if(session!==user||peer!==id||!activeSocial())return
 await writeRow('direct_messages?recipient=eq.'+me+'&sender=eq.'+id+'&id=in.('+unseen.slice(i,i+80).join(',')+')',{seen:true},'PATCH')
 }
 if(session===user&&threads.has(id)){
 const thread=threads.get(id)
 thread.unread=Math.max(0,Number(thread.unread)-unseen.length)
 socialBadge();if(activeSocial())paintFriends()
 }
 }
}
async function sendDM(form,d){
 const id=form.dataset.peer
 if(!session||id!==peer||!accepted(id)||!d.body.trim()||form.dataset.sending)return
 form.dataset.sending='1'
 try{
 await writeRow('direct_messages',{recipient:id,body:d.body.trim()})
 if(activeSocial()&&peer===id){
 if(form.elements.body.value===d.body)form.reset()
 form.elements.body.focus()
 await loadDM(true)
 socialEvent()
 }
 }finally{delete form.dataset.sending}
}
async function openFriends(tab=0,id=''){
 const user=session
 if(!user)return action('account')
 await Promise.all([refreshDirectory(),socialRefresh()])
 if(user!==session)return
 socialTab=tab;peer=id;dmLimit=50
 modal(t('Amigos'),'<div id="social"><div id="socialTabs"></div><div class="socialGrid"><div id="friendsList"></div><div id="dmPane"></div></div></div>')
 paintFriends();drawConversation()
 if(peer)await loadDM(true)
}
async function socialAction(a,id){
 if(!session)return action('account')
 if(a==='social')return openFriends(Number(id))
 if(a==='private')return openFriends(accepted(id)?0:2,id)
 if(a==='older'){dmLimit=Math.min(1000,dmLimit+50);return loadDM(false,true)}
 if(a==='unfriend')return modal(t('Remover amizade'),'<p>'+esc(memberName(id))+'</p>'+btn('close',t('Cancelar'))+btn('withdraw:'+id,t('Confirmar'),'primary'))
 if(a==='invite')await writeRow('friendships',{recipient:id})
 else{
 const link=friends.get(id)
 if(!link)return
 if(a==='accept')await writeRow('friendships?id=eq.'+link.id,{accepted:true},'PATCH')
 if(a==='withdraw')await writeRow('friendships?id=eq.'+link.id,undefined,'DELETE')
 }
 await openFriends(a==='accept'?0:1,a==='accept'?id:'')
}
window.setInterval?.(()=>{if(session){void heartbeat();socialEvent()}},30000)
window.addEventListener?.('pagehide',stopPresence)
window.addEventListener?.('focus',socialEvent)
