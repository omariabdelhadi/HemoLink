const test=require('node:test');
const assert=require('node:assert/strict');
const {project,reserve}=require('../domain');
test('rejoue les changements de statut',()=>{
  const s=project([{type:'BagCreated',data:{id:'P1'}},{type:'BagStatusChanged',data:{id:'P1',status:'Réservée'}}]);
  assert.equal(s.bags.P1.status,'Réservée');
  assert.equal(s.history.length,2);
});
test('réserve seulement une poche disponible et non expirée',()=>{
  const s={bags:{a:{group:'O−',product:'Plasma',status:'Disponible',expires:'2000-01-01'},b:{id:'b',group:'O−',product:'Plasma',status:'Disponible',expires:'2099-01-01',site:'Rabat'}}};
  assert.equal(reserve(s,{group:'O−',product:'Plasma',site:'Rabat'},new Date('2026-01-01')).id,'b');
});
