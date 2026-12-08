import { getStore } from '@netlify/blobs';
import statusHandler from './status.mjs';
import { publishChange } from './notify.mjs';
// Netlify scheduled function - compares individual live-monitored endpoints.
// First successful check establishes baseline; it does not send notifications.
export default async function handler(){
 const response=await statusHandler();const data=await response.json();
 const store=getStore({name:'leda-monitor-live-snapshots-v1',consistency:'strong'});
 const changes=[];
 for(const [service,current] of Object.entries(data.services||{})){
  if(!['ok','warn','down','unknown'].includes(current.status))continue;
  const key='live-'+service;const old=await store.get(key,{type:'json',consistency:'strong'});
  // Avoid writing a false healthy state on failed checks; unknown is still a valid, explicit status.
  if(old?.status===current.status)continue;
  await store.setJSON(key,{status:current.status,checkedAt:data.checkedAt,note:current.note||''});
  if(!old)continue;
  const hotel=service.endsWith('_frisia')?'frisia':service.endsWith('_hafen')?'hafen':service.endsWith('_delft')?'delft':null;
  const event={eventId:crypto.randomUUID(),source:'live',service,hotel,oldStatus:old.status,newStatus:current.status,time:data.checkedAt,note:String(current.note||'').slice(0,500),dashboardUrl:process.env.LEDA_DASHBOARD_URL||'https://dashing-tartufo-21274d.netlify.app/'};
  changes.push(await publishChange(event));
 }
 return new Response(JSON.stringify({checkedAt:data.checkedAt,changed:changes.length,notifications:changes}),{headers:{'Content-Type':'application/json'}});
}
export const config={schedule:'*/5 * * * *'};
