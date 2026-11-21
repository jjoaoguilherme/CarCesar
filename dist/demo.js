(() => {
  const role = new URLSearchParams(location.search).get('demo');
  const active = role === 'motorista' || role === 'passageiro';
  const driver = 'demo-driver';
  const passenger = 'demo-passenger';
  const user = role === 'passageiro' ? passenger : driver;
  const storageKey = 'carcesar.demo.data.v2';
  const profiles = {
    [driver]: { name: 'Marina Lima', academic: '2026001', email: 'marina.demo@cesar.school', phone: '81900000001' },
    [passenger]: { name: 'Ana Silva', academic: '2026002', email: 'ana.demo@cesar.school', phone: '81900000002' }
  };
  const point = (lat, lon) => ({ lat, lon });
  const brum = point(-8.0542, -34.8678);
  const pina = point(-8.0897, -34.8847);
  const boaViagem = point(-8.1216, -34.8986);
  const derby = point(-8.058, -34.899);
  const madalena = point(-8.0581, -34.9069);
  const dateIn = days => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Fortaleza' }).format(date);
  };
  function offerExample(vehicle) {
    return { direction:'to-campus', campus:'Brum', origin:'Praça da Madalena',
      originPoint:madalena, destinationPoint:brum, date:dateIn(2), time:'08:00',
      vehicle, seats:3, price:8, approval:'Manual', fuelPrice:6.2 };
  }
  function seed() {
    const repo = new CarCesarDomain.Repository();
    const vehicle = owner => repo.vehicle(owner, {
      model: owner === driver ? 'Fiat Argo' : 'Hyundai HB20',
      plate: owner === driver ? 'DEM1O23' : 'ABC1D23',
      color: 'Prata', capacity: 4, consumption: 10, fuel: 'Flex'
    });
    const marina = vehicle(driver);
    const renato = vehicle('demo-renato');
    const secondCar = repo.vehicle(driver, {
      model:'Renault Kwid', plate:'DEM2O24', color:'Branco', capacity:3, consumption:14, fuel:'Gasolina'
    });
    const offer = (owner, car, values) => repo.offer(owner, {
      vehicle: car.id, origin: 'Boa Viagem', campus: 'Brum', originPoint: boaViagem,
      destinationPoint: brum, date: dateIn(1), time: '08:30', seats: 3, price: 8,
      approval: 'Manual', fuelPrice: 6.2, driverName: owner === driver ? 'Marina Lima' : 'Renato Alves',
      ...values
    });
    const open = offer(driver, marina, {});
    repo.request(passenger, open.id, 'Shopping RioMar', pina, 'Ana Silva', '81900000002');
    repo.request('demo-bruno', open.id, 'Praça do Derby', derby, 'Bruno Costa', '81900000003');
    repo.request('demo-camila', open.id, 'Rua Benfica, Madalena', madalena, 'Camila Rocha', '81900000004');
    repo.request('demo-joao', open.id, 'Ilha do Leite', point(-8.0631, -34.8924), 'João Melo', '81900000005');
    repo.request('demo-bia', open.id, 'Praça de Boa Viagem', point(-8.1301, -34.9015), 'Bia Santos', '81900000006');
    const returnTrip = offer(driver, marina, {
      direction: 'from-campus', origin: 'Portaria do Brum', destination: 'Madalena',
      originPoint: brum, destinationPoint: madalena, time: '18:30', seats: 4
    });
    const chatRequest = repo.request(passenger, returnTrip.id, 'Praça da Madalena', madalena, 'Ana Silva', '81900000002');
    repo.decide(driver, chatRequest.id, true);
    repo.sendMessage(driver, chatRequest.id, 'Oi, Ana! Encontro você na portaria do Brum às 18h30.');
    repo.sendMessage(passenger, chatRequest.id, 'Combinado, Marina! Vou esperar perto da entrada principal.');
    const prepare = offer(driver, secondCar, {
      origin:'Ilha do Leite', originPoint:point(-8.0631,-34.8924), time:'09:00'
    });
    const underway = offer(driver, secondCar, { origin:'Derby', originPoint:derby, time:'10:00' });
    for (const ride of [prepare,underway]) {
      const request = repo.request('demo-camila', ride.id, 'Praça do Derby', derby, 'Camila Rocha', '81900000004');
      repo.decide(driver, request.id, true);
      ride.route = simulatedRoute([ride.originPoint,derby,brum]);
      repo.transition(driver, ride.id, 'Fechada');
    }
    repo.transition(driver, underway.id, 'Em andamento', { fuelPrice:6.2 });
    offer('demo-renato', renato, { origin: 'Pina', originPoint: pina, time: '08:10', price: 7 });
    offer('demo-renato', renato, {
      direction: 'from-campus', origin: 'Portaria do Brum', destination: 'Boa Viagem',
      originPoint: brum, destinationPoint: boaViagem, time: '18:10', price: 9
    });

    const pixRecipient = { key: '123e4567-e12b-12d1-a456-426655440000', name: 'Motorista Exemplo', city: 'Recife' };
    const completed = offer(driver, marina, { origin: 'Pina', originPoint: pina, price: 12, paymentMode: 'pix', pixRecipient });
    const ana = repo.request(passenger, completed.id, 'Pina', pina, 'Ana Silva', '81900000002');
    const bruno = repo.request('demo-bruno', completed.id, 'Derby', derby, 'Bruno Costa', '81900000003');
    for (const request of [ana, bruno]) repo.decide(driver, request.id, true);
    repo.transition(driver, completed.id, 'Fechada');
    repo.transition(driver, completed.id, 'Em andamento', { fuelPrice: 6.2 });
    repo.transition(driver, completed.id, 'Concluída', { actualKm: 14, present: [ana.id, bruno.id] });
    const paymentDate = dateIn(-1);
    completed.date = paymentDate;
    completed.completed = paymentDate + 'T12:00:00-03:00';
    repo.reportPayment('demo-bruno', bruno.id, { amount: 8, date: paymentDate, reference: 'DEMO-0821' });
    repo.saveRideReview(driver, ana.id, 5, 'Ana chegou no horário combinado.');
    repo.fuel(driver, { vehicle: marina.id, liters: 25, total: 155, date: paymentDate });
    repo.fuel(driver, { vehicle: secondCar.id, liters: 20, total: 126, date: dateIn(-5) });
    repo.fuel(driver, { vehicle: marina.id, liters: 30, total: 180, date: dateIn(-15) });
    let csvRequest;
    for (const [i, days] of [32, 61, 91, 122].entries()) {
      const past = offer(driver, marina, { price: 7 + i });
      const request = repo.request('demo-bruno', past.id, 'Pina', pina, 'Bruno Costa', '81900000003');
      repo.decide(driver, request.id, true);
      repo.transition(driver, past.id, 'Fechada');
      repo.transition(driver, past.id, 'Em andamento', { fuelPrice: 6.2 });
      repo.transition(driver, past.id, 'Concluída', { actualKm: 10 + i, present: [request.id] });
      past.date = dateIn(-days);
      past.completed = past.date + 'T12:00:00-03:00';
      repo.receipt(driver, request.id, i%2 ? 4 : 7 + i, past.date);
      if(i===1)csvRequest=request.id;
    }
    repo.data.demoExamples = { approval:open.id, prepare:prepare.id, underway:underway.id,
      completed:completed.id, chat:chatRequest.id, csvRequest };
    return repo.data;
  }
  function simulatedRoute(points) {
    const radians = degrees => degrees * Math.PI / 180;
    const km = points.slice(1).reduce((sum, p, i) => {
      const q = points[i];
      const angle = Math.sin(radians((p.lat-q.lat)/2))**2 +
        Math.cos(radians(p.lat))*Math.cos(radians(q.lat))*Math.sin(radians((p.lon-q.lon)/2))**2;
      return sum+6371*2*Math.asin(Math.sqrt(Math.min(1, angle)))*1.35;
    },0);
    return { km, minutes: km*3, geometry: { type:'LineString', coordinates: points.map(p=>[p.lon,p.lat]) } };
  }
  window.CCDemo = { active, role, user, profile: profiles[user], storageKey, seed, simulatedRoute, offerExample };
})();
