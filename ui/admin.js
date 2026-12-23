addTranslations(`
Administrador|Administrator|Administrador|Administrateur|المسؤول
Painel de administração|Admin dashboard|Panel de administración|Panneau d’administration|لوحة الإدارة
Denúncias|Reports|Denuncias|Signalements|البلاغات
Restaurar|Restore|Restaurar|Restaurer|استعادة
Oculto|Hidden|Oculto|Masqué|مخفي
Confirmar|Confirm|Confirmar|Confirmer|تأكيد
Alterar cargo|Change role|Cambiar rol|Modifier le rôle|تغيير الدور
Buscar|Search|Buscar|Rechercher|بحث
`)
const adminTabs=['Membros','Publicações','Denúncias','Chat geral']
let panelRows=[],panelTab=0,panelQuery='',panelRequest=0
function isAdmin(){return session?.hubRole==='admin'}
function adminVisibility(){
 $('#admin').hidden=!isAdmin()
 $('#admin').title=t('Painel de administração')
}
function resetPanel(){
 panelRequest++;panelRows=[];panelQuery=''
 if(document.querySelector('dialog:has(.adminPanel)')?.open)$('dialog').close()
 adminVisibility()
}
function adminList(){
 const q=panelQuery.trim().toLowerCase()
 return panelRows.map((row,i)=>{
  const id=row.user_id||row.owner_id
  const name=memberName(id)
  const title=[name,row.title,row.reason,row.body,row.posts?.title,row.comments?.body,id,row.id].join(' ')
  if(q&&!title.toLowerCase().includes(q))return ''
  const button=(action,label)=>btn('adminConfirm:'+i+':'+action,t(label))
  let text='',controls=''
  if(panelTab===0){
   text='<div class="who">'+identity(id)+'</div><small dir="ltr">'+esc(id)+'</small>'
   if(id!==session.user.id&&row.team_role!=='admin'){
    controls=['member','staff','moderator'].filter(role=>role!==row.team_role).map(role=>button(role,roles[role])).join('')
   }
  }else if(panelTab===1){
   text='<strong>'+esc(row.title)+'</strong><small>'+esc(name)+' · '+t(row.hidden?'Oculto':'Publicado')+'</small>'
   controls=row.hidden?button('restore','Restaurar'):button('hide','Ocultar')
  }else if(panelTab===2){
   text='<strong>'+esc(row.posts?.title||row.comments?.body||row.post_id||row.comment_id)+'</strong><p>'+esc(row.reason)+'</p><small>'+esc(name)+'</small>'
   controls=button('hide','Ocultar')+button('dismiss','Arquivar')
  }else{
   text='<strong>'+esc(name)+'</strong><p>'+esc(row.body)+'</p><small>'+new Date(row.created_at).toLocaleString(lang)+'</small>'
   controls=button('delete','Excluir mensagem')
  }
  return '<div class="adminRow"><div>'+text+'</div><div>'+controls+'</div></div>'
 }).join('')||emptyText('Nenhum item encontrado.')
}
function drawPanel(){
 modal(t('Painel de administração'),'<div class="adminPanel"><div class="adminTabs">'+adminTabs.map((label,i)=>btn('admin:'+i,t(label),i===panelTab?'active':'')).join('')+'</div><div class="line"><input id="adminQuery" placeholder="'+t('Buscar')+'" value="'+esc(panelQuery)+'">'+btn('admin:'+panelTab,'↻ '+t('Atualizar'),'link')+'</div><div id="adminList">'+adminList()+'</div></div>')
 $('#adminQuery').oninput=e=>{panelQuery=e.target.value;$('#adminList').innerHTML=adminList()}
}
async function openPanel(index){
 const user=session,request=++panelRequest
 if(!user||await readRows('rpc/my_hub_role')!=='admin'||user!==session)throw Error('403')
 const tab=Number(index||0)
 if(tab!==panelTab)panelQuery=''
 await refreshDirectory()
 if(memberError)throw Error(t('Não foi possível carregar.'))
 let data
 if(tab===0){
  data=[...directory.values()].sort((a,b)=>rolePriority(a.team_role)-rolePriority(b.team_role))
 }else{
  data=tab===3?await readRows('chat_messages?order=created_at.desc,id.desc&limit=80'):
   await readAll(tab===1?'rpc/admin_posts?order=created_at.desc,id.desc':'reports?state=eq.open&select=*,comments(body),posts(title)&order=created_at.desc,id.desc')
 }
 if(request!==panelRequest||user!==session)return
 panelRows=data;panelTab=tab;drawPanel()
}
async function adminAction(act){
 if(!isAdmin())throw Error('403')
 const [name,index,op]=act.split(':')
 if(name==='admin')return openPanel(index)
 if(name==='adminCancel')return drawPanel()
 const row=panelRows[Number(index)]
 const labels={staff:roles.staff,moderator:roles.moderator,member:roles.member,hide:'Ocultar',restore:'Restaurar',dismiss:'Arquivar',delete:'Excluir mensagem'}
 if(!row||!Object.hasOwn(labels,op))return
 if(name==='adminConfirm'){
  const target=[row.title,row.posts?.title,row.comments?.body,row.body,row.reason,memberName(row.user_id||row.owner_id),row.user_id||row.owner_id].filter(Boolean).join('\n')
  const title=panelTab===0?t('Alterar cargo')+' → '+t(labels[op]):t(labels[op])
  return modal(title,'<div class="adminPanel"><p>'+esc(target)+'</p>'+btn('adminCancel',t('Cancelar'))+btn('adminApply:'+index+':'+op,t('Confirmar'),'primary')+'</div>')
 }
 if(name!=='adminApply')return
 const current=session
 if(panelTab===0)await writeRow('rpc/admin_set_role',{target:row.user_id,new_role:op})
 if(panelTab===1)await writeRow('rpc/admin_visibility',{target:row.id,hide:op==='hide'})
 if(panelTab===2)await api('/functions/v1/moderate',{report:row.id,hide:op==='hide'})
 if(panelTab===3)await writeRow('chat_messages?id=eq.'+row.id,undefined,'DELETE')
 if(current!==session)return
 $('dialog').close()
 toast(t('Alterações salvas'))
 if(panelTab===1||panelTab===2)await connect(url,key)
 if(panelTab===3)await refreshChat()
 await openPanel(panelTab)
}
