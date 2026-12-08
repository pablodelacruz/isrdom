import test from 'node:test';
import assert from 'node:assert/strict';
import { ESCALAS_ISR, MONTOS_TSS, calculoIsrRd, createInitialData, escalaIsr, montosTss, periodoActual } from '../src/lib/isr.ts';
import { limpiarHtml, revisarExencion, revisarFaq, revisarPerCapita, revisarTopes } from '../scripts/verificar-montos.mjs';

const calcular = (sueldo, dependientes = 0, periodo = '2026-12') => calculoIsrRd(createInitialData(), sueldo, 0, dependientes, periodo);

test('ISR 2026 por sueldo', () => {
  const casos = [
    [30000, 0, { isr: 0, cobro: 28227 }],
    [50000, 0, { isr: 1854, cobro: 45191 }],
    [90000, 1, { tss: 7289.42, isr: 9260.58, cobro: 73450 }],
    [300000, 0, { isr: 59665.49, cobro: 224664.72 }],
    [600000, 0, { tss: 20389.79, isr: 133485.49 }],
  ];
  for (const [sueldo, dep, esperado] of casos) {
    const r = calcular(sueldo, dep);
    for (const [k, v] of Object.entries(esperado)) assert.equal(r[k].value, v, `${sueldo} ${k}`);
  }
});

test('el ISR no cae a cero entre X.00 y X.01 de un límite', () => {
  let anterior = 0;
  for (let c = 5527000; c <= 5528000; c++) { // sueldos cerca del límite de 624,329 anuales
    const isr = calcular(c / 100).isr.value;
    assert.ok(isr >= anterior, `${c / 100}: ${isr} < ${anterior}`);
    anterior = isr;
  }
  assert.ok(anterior > 0);
});

test('2027, tramo del 27%', () => {
  // 1,000,000/mes: tss 20,389.79; imponible anual 11,755,322.52
  // (1,048,250 + (11,755,322.52 - 4,800,000.01) * 0.27) / 12 = 243,848.92
  const r = calcular(1000000, 0, '2027-06');
  assert.equal(r.tss.value, 20389.79);
  assert.equal(r.isr.value, 243848.92);
});

test('cuotas de cada escala coinciden con sus tramos (RD$ 2)', () => {
  for (const { anio, tramos } of ESCALAS_ISR) {
    for (let i = 2; i < tramos.length; i++) {
      const calculada = tramos[i - 1].cuota + (tramos[i - 1].hasta - tramos[i - 2].hasta) * tramos[i - 1].tasa;
      assert.ok(Math.abs(calculada - tramos[i].cuota) <= 2, `${anio} tramo ${i}: ${calculada} vs ${tramos[i].cuota}`);
    }
  }
});

test('escalaIsr y periodoActual', () => {
  assert.equal(escalaIsr(2026).anio, 2024);
  assert.equal(escalaIsr(2024).anio, 2024);
  assert.equal(escalaIsr(2027).anio, 2027);
  assert.equal(escalaIsr(2030).anio, 2027);
  assert.equal(escalaIsr(2020).anio, 2024);
  assert.equal(periodoActual(new Date('2027-01-01T03:59:00Z')), '2026-12');
  assert.equal(periodoActual(new Date('2027-01-01T04:00:00Z')), '2027-01');
});

test('limpiarHtml', () => {
  assert.equal(limpiarHtml('<p>RD$&nbsp;<b>1,0</b>\n&#8217;caf&eacute;</p>'), 'RD$ 1,0 ’café');
});

test('exención DGII: coincide, cambió, ilegible', () => {
  assert.equal(revisarExencion('<b>para el año 2026 es de RD$416,220.00.</b>').estado, 'ok');
  assert.equal(revisarExencion('para el año 2026 es de RD$<strong>430,000.00</strong>').estado, 'cambió');
  assert.equal(revisarExencion('<p>otra cosa</p>').estado, 'no se pudo leer');
});

test('FAQ TSS: tope y porcentajes', () => {
  const ok = '<td>10 SMN</td><td>RD$ 232,230.00</td> <td><strong>Trabajador</strong></td><td>3.04%</td><td>2.87%</td>';
  assert.deepEqual(revisarFaq(ok).map((f) => f.estado), ['ok', 'ok', 'ok']);
  const cambio = ok.replace('2.87%', '3.00%').replace('232,230.00', '240,000.00');
  assert.deepEqual(revisarFaq(cambio).map((f) => f.estado), ['cambió', 'ok', 'cambió']);
  assert.deepEqual(revisarFaq('nada').map((f) => f.estado), ['no se pudo leer', 'no se pudo leer', 'no se pudo leer']);
});

const post = (date, rendered, link = 'https://tss.gob.do/x/') => ({ date, link, content: { rendered } });

test('topes TSS: el más nuevo con monto, aunque haya posts ajenos', () => {
  const viejo = post('2025-04-04T00:00:00', 'Seguro Familiar de Salud,&nbsp; RD$216,748.00 ;');
  const ajeno = post('2026-05-01T00:00:00', 'nada de topes');
  const nuevo = post('2026-02-05T00:00:00', 'Seguro Familiar de Salud, RD$<b>232,230.00</b>, y otros');
  assert.equal(revisarTopes([viejo, ajeno, nuevo]).estado, 'ok');
  assert.equal(revisarTopes([viejo, ajeno]).estado, 'cambió');
  assert.equal(revisarTopes([ajeno]).estado, 'no se pudo leer');
  assert.equal(revisarTopes([post('2026-02-05T00:00:00', 'Seguro Familiar de Salud: RD$232,230.00', 'http://malo/')]).fuente.startsWith('https://tss.gob.do/'), true);
});

test('per cápita TSS', () => {
  const ajeno = post('2026-05-01T00:00:00', 'para un total de RD$9.00 sin el tema');
  const viejo = post('2025-11-05T00:00:00', 'dependientes adicionales, para un total de  RD$1,919.78');
  const nuevo = post('2026-10-05T00:00:00', 'dependientes adicionales, para un total de RD$1,970.42');
  assert.equal(revisarPerCapita([viejo, ajeno, nuevo]).estado, 'ok');
  assert.equal(revisarPerCapita([viejo, ajeno]).estado, 'cambió');
  assert.equal(revisarPerCapita([ajeno]).estado, 'no se pudo leer');
});

test('montosTss: límites de cada fila', () => {
  const smn = (p) => montosTss(p).salarioMinimoCotizable;
  const pc = (p) => montosTss(p).descuentoPorDependiente;
  assert.equal(smn('2023-06'), 18702);
  assert.equal(smn('2024-01'), 18702);
  assert.equal(smn('2024-02'), 19352.5);
  assert.equal(smn('2025-03'), 19352.5);
  assert.equal(smn('2025-04'), 21674.8);
  assert.equal(pc('2025-10'), 1715.46);
  assert.equal(pc('2025-11'), 1919.78);
  assert.equal(smn('2026-01'), 21674.8);
  assert.equal(smn('2026-02'), 23223);
  assert.equal(pc('2026-09'), 1919.78);
  assert.equal(pc('2026-10'), 1970.42);
  assert.equal(montosTss('2027-05'), MONTOS_TSS.at(-1));
});

test('MONTOS_TSS en orden ascendente', () => {
  for (let i = 1; i < MONTOS_TSS.length; i++) assert.ok(MONTOS_TSS[i - 1].desde < MONTOS_TSS[i].desde);
});

test('tope SFS según el período', () => {
  assert.equal(calcular(300000, 0, '2026-01').sfs.value, 6589.14);
  assert.equal(calcular(300000, 0, '2026-01').afp.value, 8610);
  assert.equal(calcular(300000, 0, '2026-02').sfs.value, 7059.79);
});

test('avisos TSS: vale la fila vigente o una futura, no una pasada', () => {
  const tope = (v) => [post('2026-01-01T00:00:00', `Seguro Familiar de Salud, RD$${v}`)];
  const cap = (v) => [post('2026-01-01T00:00:00', `dependientes adicionales, para un total de RD$${v}`)];
  assert.equal(revisarTopes(tope('232,230.00'), '2025-06').estado, 'ok'); // fila futura
  assert.equal(revisarTopes(tope('216,748.00'), '2025-06').estado, 'ok'); // vigente
  assert.equal(revisarTopes(tope('216,748.00'), '2026-12').estado, 'cambió'); // pasada
  assert.equal(revisarPerCapita(cap('1,970.42'), '2025-06').estado, 'ok');
  assert.equal(revisarPerCapita(cap('1,715.46'), '2026-12').estado, 'cambió');
});
