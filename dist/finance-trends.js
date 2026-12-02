(function (root) {
  'use strict';

  const metrics = [
    ['trips', 'Caronas realizadas', 'number'],
    ['passengers', 'Passageiros', 'number'],
    ['occupancy', 'Ocupação', 'percent'],
    ['charged', 'Total cobrado', 'money'],
    ['paid', 'Recebido', 'money'],
    ['pending', 'Pendente', 'money'],
    ['fuel', 'Combustível estimado', 'money'],
    ['net', 'Resultado estimado', 'money'],
    ['distance', 'Distância considerada', 'distance'],
    ['average', 'Média de passageiros', 'decimal']
  ];
  const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Fortaleza' });
  const dateKey = value => value.length === 10 ? value : dateFormat.format(new Date(value));
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

  function calculate(trips, repo, year, month) {
    const monthly = !month;
    const count = monthly ? 12 : new Date(year, month, 0).getDate();
    const prefix = String(year) + (monthly ? '-' : '-' + String(month).padStart(2, '0') + '-');
    const buckets = Array.from({ length: count }, (_, i) => ({
      key: prefix + String(i + 1).padStart(2, '0'),
      label: monthly ? months[i] : String(i + 1),
      trips: 0, passengers: 0, seats: 0, charged: 0, paid: 0,
      fuel: 0, knownCosts: 0, distance: 0
    }));
    const byKey = new Map(buckets.map(bucket => [bucket.key, bucket]));
    const payments = new Map();
    for (const payment of repo.data.receipts) {
      payments.set(payment.request, (payments.get(payment.request) || 0) + payment.amount);
    }
    const requests = new Map();
    for (const request of repo.data.requests) {
      if (!request.present) continue;
      if (!requests.has(request.offer)) requests.set(request.offer, []);
      requests.get(request.offer).push(request);
    }
    for (const trip of trips) {
      const bucket = byKey.get(dateKey(trip.completed || trip.date).slice(0, monthly ? 7 : 10));
      if (!bucket) continue;
      bucket.trips++;
      bucket.seats += trip.seats;
      bucket.distance += trip.actualKm || trip.plannedKm || 0;
      const fuel = repo.cost(trip);
      if (fuel !== null) {
        bucket.knownCosts++;
        bucket.fuel += fuel;
      }
      for (const request of requests.get(trip.id) || []) {
        bucket.passengers++;
        bucket.charged += request.servidor ? repo.charge(request) : repo.priceFor(request, trip);
        bucket.paid += request.servidor ? repo.paid(request.id) : payments.get(request.id) || 0;
      }
    }
    return buckets.map(bucket => ({
      ...bucket,
      pending: bucket.charged - bucket.paid,
      occupancy: bucket.seats ? bucket.passengers / bucket.seats * 100 : null,
      average: bucket.trips ? bucket.passengers / bucket.trips : null,
      net: bucket.knownCosts === bucket.trips ? bucket.paid - bucket.fuel : null,
      fuel: bucket.knownCosts === bucket.trips ? bucket.fuel : null
    }));
  }

  function format(value, unit) {
    if (value === null) return 'Sem dados';
    if (unit === 'money') return currency.format(value / 100);
    if (unit === 'percent') return decimal.format(value) + '%';
    if (unit === 'distance') return decimal.format(value) + ' km';
    return decimal.format(value);
  }

  function chart([key, label, unit], buckets) {
    const values = buckets.map(bucket => bucket[key]);
    const top = Math.max(0, ...values);
    const bottom = Math.min(0, ...values);
    const range = top - bottom || 1;
    const scale = value => 10 + (top - value) / range * 105;
    const baseline = scale(0);
    const step = 320 / buckets.length;
    const width = Math.min(17, step * 0.65);
    const marks = buckets.map((bucket, i) => {
      const value = bucket[key];
      const x = 8 + (i + 0.5) * step;
      const caption = `${bucket.label}: ${format(value, unit)}`;
      const bar = value === null ? '' :
        `<rect x="${x - width / 2}" y="${Math.min(scale(value), baseline) - (value === 0 ? 1 : 0)}" width="${width}" height="${Math.max(2, Math.abs(scale(value) - baseline))}" rx="2" class="${value < 0 ? 'negative' : ''}"><title>${caption}</title></rect>`;
      const tick = buckets.length <= 12 || i % 5 === 0 || i === buckets.length - 1 ?
        `<text x="${x}" y="137">${bucket.label}</text>` : '';
      return bar + tick;
    }).join('');
    return `<article class="cc-trend-card"><h3>${label}</h3>
      <svg viewBox="0 0 336 145" role="img" aria-label="${label} por período">
        <line x1="8" x2="328" y1="${baseline}" y2="${baseline}"/>${marks}
      </svg>
      <details><summary>Valores por período</summary><dl>${buckets.map(bucket =>
        `<div><dt>${bucket.label}</dt><dd>${format(bucket[key], unit)}</dd></div>`
      ).join('')}</dl></details></article>`;
  }

  root.CarCesarFinance = { calculate, metrics, chart, dateKey, months };
})(typeof module === 'object' ? module.exports : globalThis);
