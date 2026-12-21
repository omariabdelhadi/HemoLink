const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {groups,project,reserve} = require('./domain');
const dir = path.join(__dirname,'data');
fs.mkdirSync(dir,{recursive:true});
const file = path.join(dir,'events.jsonl');
let events = fs.existsSync(file) ? fs.readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
function emit(type,data,at=new Date().toISOString()) {
  const e={id:randomUUID(),type,at,data};
  fs.appendFileSync(file,JSON.stringify(e)+'\n'); events.push(e); return e;
}
if (!events.length) {
  const sites=['Rabat · CRTS','CHU Ibn Sina','Salé · Hôpital','Casablanca · CRTS'];
  const products=['Globules rouges','Plaquettes','Plasma'];
  const base=Date.now();
  for(let i=0;i<96;i++){
    const at=new Date(base-(100-i)*3600000).toISOString();
    emit('BagCreated',{id:'PL-'+String(1001+i),group:groups[(i*5+3)%8],
      product:products[i%3],site:sites[i%4],fridge:'FR-'+(i%4+1),
      expires:new Date(base+(1+i%12)*86400000).toISOString()},at);
  }
  for(let i=0;i<4;i++) emit('SensorReading',{fridge:'FR-'+(i+1),temperature:3.6+i*.2},new Date().toISOString());
}
function json(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));}
function body(req){return new Promise((resolve,reject)=>{let s='';req.on('data',c=>{s+=c;if(s.length>10000)reject(Error('Requête trop grande'))});req.on('end',()=>{try{resolve(JSON.parse(s||'{}'))}catch(e){reject(e)}})});}
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    if(req.method==='GET' && url.pathname==='/api/state'){
      const cutoff=url.searchParams.get('at');
      return json(res,200,project(cutoff ? events.filter(e=>e.at<=cutoff) : events));
    }
    if(req.method==='POST' && url.pathname==='/api/orders'){
      const d=await body(req);
      if(!groups.includes(d.group)||!['Globules rouges','Plaquettes','Plasma'].includes(d.product)||
        !['Rabat · CRTS','CHU Ibn Sina','Salé · Hôpital','Casablanca · CRTS'].includes(d.site))
        return json(res,400,{error:'Demande invalide'});
      const bag=reserve(project(events),d,new Date());
      const id='CMD-'+randomUUID().slice(0,6).toUpperCase();
      emit('OrderCreated',{id,group:d.group,product:d.product,site:d.site,urgent:!!d.urgent});
      if(bag){
        emit('BagStatusChanged',{id:bag.id,status:'Réservée'});
        emit('OrderStatusChanged',{id,status:'Activée',bagId:bag.id});
      }
      return json(res,201,{id,reserved:bag?.id||null});
    }
    if(req.method==='POST' && url.pathname==='/api/advance'){
      const {id}=await body(req); const s=project(events), o=s.orders[id];
      const next={'Activée':'En préparation','En préparation':'Expédiée','Expédiée':'Livrée'};
      if(!o||!next[o.status])return json(res,400,{error:'Transition impossible'});
      emit('OrderStatusChanged',{id,status:next[o.status]});
      if(next[o.status]==='Livrée')emit('BagStatusChanged',{id:o.bagId,status:'Transfusée'});
      return json(res,200,{ok:true});
    }
    if(req.method==='POST' && url.pathname==='/api/sensor'){
      const {fridge,temperature}=await body(req);
      if(!['FR-1','FR-2','FR-3','FR-4'].includes(fridge)||!Number.isFinite(temperature))return json(res,400,{error:'Capteur invalide'});
      emit('SensorReading',{fridge,temperature});
      if(temperature>8 || temperature<2){
        const s=project(events);
        for(const b of Object.values(s.bags).filter(b=>b.fridge===fridge && ['Disponible','Réservée'].includes(b.status))){
          emit('BagStatusChanged',{id:b.id,status:'Quarantaine'});
          for(const o of Object.values(s.orders).filter(o=>o.bagId===b.id && o.status==='Activée'))
            emit('OrderStatusChanged',{id:o.id,status:'Abandonnée'});
        }
      }
      return json(res,200,{ok:true});
    }
    const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
    if(!['index.html','app.js','style.css'].includes(name))return json(res,404,{error:'Introuvable'});
    const p=path.join(__dirname,'public',name);
    res.writeHead(200,{'Content-Type':{'html':'text/html','js':'text/javascript','css':'text/css'}[name.split('.').pop()]+'; charset=utf-8'});
    fs.createReadStream(p).pipe(res);
  }catch(e){json(res,400,{error:e.message});}
});
server.listen(process.env.PORT||3000,()=>console.log('HemoLink : http://localhost:'+(process.env.PORT||3000)));
