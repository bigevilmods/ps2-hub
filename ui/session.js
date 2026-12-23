addTranslations(`
Não foi possível salvar o login neste dispositivo.|Could not save sign-in on this device.|No se pudo guardar la sesión en este dispositivo.|Impossible de mémoriser la connexion sur cet appareil.|تعذر حفظ تسجيل الدخول على هذا الجهاز.
Sessão expirada. Entre novamente.|Session expired. Sign in again.|Sesión caducada. Inicia sesión de nuevo.|Session expirée. Reconnectez-vous.|انتهت الجلسة. سجل الدخول مجددًا.
`)
let refreshTimer,refreshTask,authEpoch=0,restoring=false
const authLock=task=>window.navigator?.locks?.request
 ?window.navigator.locks.request('ps2hub-session',task):task()
function scheduleRefresh(delay){
 clearTimeout(refreshTimer)
 refreshTimer=setTimeout(()=>refreshLogin().then(changed=>{
  if(changed){live();render()}
 }).catch(()=>{}),Math.max(5000,delay))
}
async function activateLogin(result){
 const {refresh_token,access_token,user}=result
 if(!access_token||!user?.id||!refresh_token)throw Error(t('Sessão expirada. Entre novamente.'))
 const expires=Number(result.expires_at)*1000||Date.now()+Number(result.expires_in||3600)*1000
 try{await invoke('session_write',{token:refresh_token})}
 catch{
  await invoke('session_write',{token:null}).catch(()=>{})
  toast(t('Não foi possível salvar o login neste dispositivo.'))
 }
 const state={access_token,user,expires}
 if(session?.user.id===user.id)Object.assign(session,state)
 else session=state
 scheduleRefresh(expires-Date.now()-90000)
}
async function rememberLogin(result){
 ++authEpoch
 await authLock(()=>activateLogin(result))
}
function clearLogin(){
 clearTimeout(refreshTimer)
 session=null;unread=0;forgetChat();resetPanel();resetSocial()
}
function dropLogin(){clearLogin();live();render()}
function refreshLogin(){
 if(refreshTask)return refreshTask
 const epoch=authEpoch
 refreshTask=authLock(async()=>{
  if(epoch!==authEpoch)return false
  const token=await invoke('session_read')
  if(!token){
   if(session){dropLogin()}
   return false
  }
  const response=await fetch(url+'/auth/v1/token?grant_type=refresh_token',{
   method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
   body:JSON.stringify({refresh_token:token}),signal:AbortSignal.timeout(12000)
  })
  const result=await response.json()
  if(epoch!==authEpoch)return false
  if(!response.ok){
   if(['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','user_not_found','user_banned'].includes(result.error_code)||result.error==='invalid_grant'){
    await invoke('session_write',{token:null})
    dropLogin()
    toast(t('Sessão expirada. Entre novamente.'))
    return false
   }
   throw Error(t('Sem conexão'))
  }
  if(session&&session.user.id!==result.user?.id){dropLogin();return false}
  await activateLogin(result)
  return true
 }).catch(e=>{
  if(epoch===authEpoch)scheduleRefresh(30000)
  throw e
 }).finally(()=>{refreshTask=null})
 return refreshTask
}
async function ensureLogin(){
 if(!session||session.expires>Date.now()+30000)return
 if(!await refreshLogin())throw Error(t('Sessão expirada. Entre novamente.'))
 live()
}
async function signOut(){
 ++authEpoch
 await authLock(()=>invoke('session_write',{token:null}))
 const headers=session&&authHeaders()
 await disconnectGithub().catch(()=>{})
 stopPresence()
 clearLogin()
 live()
 if(headers)fetch(url+'/auth/v1/logout?scope=local',{
  method:'POST',headers
 }).catch(()=>{})
}
