const groups = ['O−','O+','A−','A+','B−','B+','AB−','AB+'];
function project(events) {
  const state = {bags:{}, orders:{}, sensors:{}, history:[]};
  for (const e of events) {
    const d = e.data;
    if (e.type === 'BagCreated') state.bags[d.id] = {...d, status:'Disponible'};
    if (e.type === 'BagStatusChanged' && state.bags[d.id]) state.bags[d.id].status = d.status;
    if (e.type === 'OrderCreated') state.orders[d.id] = {...d, status:'Créée'};
    if (e.type === 'OrderStatusChanged' && state.orders[d.id]) Object.assign(state.orders[d.id], d);
    if (e.type === 'SensorReading') state.sensors[d.fridge] = d;
    state.history.push(e);
  }
  return state;
}
function reserve(state, order, now) {
  // Démonstration conservatrice : groupe identique, sans validation clinique.
  return Object.values(state.bags).filter(b => b.status === 'Disponible' &&
    b.group === order.group && b.product === order.product && new Date(b.expires) > now)
    .sort((a,b) => (a.site === order.site ? 0 : 1) - (b.site === order.site ? 0 : 1)
      || new Date(a.expires)-new Date(b.expires))[0];
}
module.exports = {groups, project, reserve};
