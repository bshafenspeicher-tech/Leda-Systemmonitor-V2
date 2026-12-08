import { getStore } from '@netlify/blobs';
// Sends only normalized events. Never include API credentials or guest/payment records.
export async function publishChange(event){
 const store=getStore({name:'leda-monitor-events-v1',consistency:'strong'});
 const key='event-'+event.eventId;
 const log={...event,delivery:'pending',attempts:0};
 await store.setJSON(key,log);
 const url=process.env.LEDA_FLOW_URL;
 if(!url){await store.setJSON(key,{...log,delivery:'not-configured'});return {sent:false,reason:'LEDA_FLOW_URL nicht gesetzt',eventId:event.eventId};}
 try{
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),9000);
  let response;
  try{response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(event),signal:controller.signal});}finally{clearTimeout(timer);}
  if(!response.ok)throw Error('HTTP '+response.status);
  await store.setJSON(key,{...log,delivery:'accepted',attempts:1,deliveredAt:new Date().toISOString()});
  return {sent:true,eventId:event.eventId};
 }catch(e){await store.setJSON(key,{...log,delivery:'failed',attempts:1,error:String(e.message).slice(0,150)});return {sent:false,reason:'Workflow-Aufruf fehlgeschlagen',eventId:event.eventId};}
}
