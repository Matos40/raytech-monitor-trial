import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {initializeAuth,inMemoryPersistence,browserPopupRedirectResolver,GoogleAuthProvider,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

const origin='https://matos40.github.io';
const endpoint='https://raytech-monitor-production-gateway-w53q6gh2xq-uc.a.run.app/api/workspaceInvoiceMonitorAdmin';
const button=document.querySelector('#consult');
const status=document.querySelector('#status');
try {
  if(location.origin!==origin)throw Error();
  const controls=await fetch('./window.json',{cache:'no-store',redirect:'error'});
  if(!controls.ok)throw Error();
  const windowConfig=await controls.json();
  const opens=Date.parse(windowConfig.opensAt),closes=Date.parse(windowConfig.closesAt);
  const open=()=>windowConfig.enabled===true&&closes-opens<=20*60*1000&&Date.now()>=opens&&Date.now()<closes;
  if(!open()){
    status.textContent='Consulta desativada. A janela do ensaio ainda não está aberta.';
    throw new Error('TRIAL_CLOSED');
  }
  const config=await fetch('./firebase-web-config.json',{cache:'no-store',redirect:'error'});
  if(!config.ok)throw Error();
  const firebase=await config.json();
  if(firebase.projectId!=='raytech-cg-producao'||firebase.authDomain!=='raytech-cg-producao.firebaseapp.com')throw Error();
  const auth=initializeAuth(initializeApp(firebase,'monitor-origin-trial'),{
    persistence:inMemoryPersistence,popupRedirectResolver:browserPopupRedirectResolver,
  });
  button.disabled=false;
  status.textContent='Pronto para o login Owner/Admin.';
  button.addEventListener('click',async()=>{
    button.disabled=true;
    status.textContent='Aguardando login e resposta.';
    try {
      if(!open())throw Error();
      const {user}=await signInWithPopup(auth,new GoogleAuthProvider());
      if(!open())throw Error();
      const response=await fetch(endpoint,{
        method:'POST',redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000),
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
        body:JSON.stringify({period:new Date().toISOString().slice(0,7),uids:[]}),
      });
      status.textContent='HTTP '+response.status+(response.status===410?' · Consulta suspensa.':'');
    } catch {
      status.textContent='Resposta não confirmada. Aguarde a verificação antes de tentar novamente.';
    } finally {
      await signOut(auth).catch(()=>{});
    }
  },{once:true});
} catch (error) {
  if(error.message!=='TRIAL_CLOSED')status.textContent='Configuração da página indisponível.';
}
