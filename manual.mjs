import { publishChange } from './notify.mjs';
import { getStore } from '@netlify/blobs';
const hotelMap={
 straiv:['frisia','hafen','delft'],umnify:['frisia','hafen','delft'],dialogshift:['frisia','hafen','delft'],progros:['frisia','hafen','delft'],haefele:['hafen','delft'],schulte:['frisia'],expedia:['frisia','hafen','delft'],check24:['frisia','hafen','delft'],tse1:['frisia','hafen','delft'],tse2:['frisia','hafen','delft'],outlook:['frisia','hafen','delft'],hrs:['frisia','hafen','delft']
};
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default async function handler(req){
try{
 if(req.method==='GET'){
  const store=getStore({name:'leda-monitor-manual-v1',consistency:'strong'});
  const keys=Object.entries(hotelMap).flatMap(([service,hotels])=>hotels.map(hotel=>({service,hotel,key:`${service}::${hotel}`})));
  const found=await Promise.all(keys.map(async ({key})=>[key,await store.get(key,{type:'json',consistency:'strong'})]));
  return json({records:Object.fromEntries(found.filter(([,v])=>v))});
 }
 if(req.method!=='POST')return json({error:'Methode nicht erlaubt'},405);
 const expected=process.env.LEDA_EDIT_KEY;
 if(!expected||expected.length<12)return json({error:'LEDA_EDIT_KEY fehlt oder ist zu kurz. In Netlify als Umgebungsvariable (mindestens 12 Zeichen) setzen.'},503);
 const supplied=req.headers.get('x-leda-edit-key')||'';
 // A shared edit key is a pilot-only measure, not user authentication.
 if(supplied!==expected)return json({error:'Bearbeitungscode ungültig'},401);
 let body;try{body=await req.json()}catch{return json({error:'Ungültige Eingabe'},400)}
 if(body.action==='verify')return json({ok:true,editor:true});
 const store=getStore({name:'leda-monitor-manual-v1',consistency:'strong'});
 const {service,hotel,status,reset}=body;
 if(!hotelMap[service]?.includes(hotel))return json({error:'System und Hotel nicht erlaubt oder live-geprüft'},400);
 if(!['ok','warn','down'].includes(status))return json({error:'Ungültiger Status'},400);
 const key=`${service}::${hotel}`;
 const previous=await store.get(key,{type:'json',consistency:'strong'});
 const previousStatus=previous?.status||'ok';
 const time=new Date().toISOString();
 const note=reset?'':String(body.note||'').trim().slice(0,500);
 if(reset){await store.delete(key);}else{await store.setJSON(key,{service,hotel,status,note,time});}
 let notification={sent:false,reason:'Status unverändert'};
 const newStatus=reset?'ok':status;
 if(previousStatus!==newStatus){
  const event={eventId:crypto.randomUUID(),source:'manual',service,hotel,oldStatus:previousStatus,newStatus,time,note,dashboardUrl:process.env.LEDA_DASHBOARD_URL||'https://dashing-tartufo-21274d.netlify.app/'};
  notification=await publishChange(event);
 }
 return json({ok:true,removed:!!reset,record:reset?null:{service,hotel,status,note,time},notification});
}catch(e){return json({error:'Speicherfehler: '+String(e.message).slice(0,150)},500)}
}
export const config={path:'/.netlify/functions/manual'};
