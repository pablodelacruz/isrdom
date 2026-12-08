export interface ISRData {
  isr: { name: string; value: number };
  imponible: { name: string; value: number };
  tss: { name: string; value: number };
  afp: { name: string; value: number };
  sfs: { name: string; value: number };
  percapita: { name: string; value: number };
  cobro: { name: string; value: number };
}

export interface Tramo {
  hasta: number;
  tasa: number;
  cuota: number;
}

export interface EscalaIsr {
  anio: number;
  tramos: Tramo[];
}

export const TAX_CONFIG = {
  afpPorciento: 2.87,
  sfsPorciento: 3.04,
  topeAfpMultiplier: 20,
  topeSfsMultiplier: 10,
};

// Montos TSS por período. Un cambio nuevo es una fila nueva; nunca se edita una anterior.
export const MONTOS_TSS = [
  { desde: '2024-01', salarioMinimoCotizable: 18702.00, descuentoPorDependiente: 1715.46 }, // Res. TSS 01-2023; Res. CNSS 581-03
  { desde: '2024-02', salarioMinimoCotizable: 19352.50, descuentoPorDependiente: 1715.46 }, // Res. TSS 01-2024
  { desde: '2025-04', salarioMinimoCotizable: 21674.80, descuentoPorDependiente: 1715.46 }, // Res. TSS 01-2025
  { desde: '2025-11', salarioMinimoCotizable: 21674.80, descuentoPorDependiente: 1919.78 }, // Res. CNSS 624-02
  { desde: '2026-02', salarioMinimoCotizable: 23223.00, descuentoPorDependiente: 1919.78 }, // Res. TSS 01-2025
  { desde: '2026-10', salarioMinimoCotizable: 23223.00, descuentoPorDependiente: 1970.42 }, // Res. CNSS 645-16
];

// Fila vigente en el período 'YYYY-MM' (si es anterior a todas, la primera)
export function montosTss(periodo: string) {
  return MONTOS_TSS.filter((m) => m.desde <= periodo).pop() ?? MONTOS_TSS[0];
}

// Escalas anuales de ISR; anio = primer año en que rige. 2027: Ley 30-26, art. 10
export const ESCALAS_ISR: EscalaIsr[] = [
  {
    anio: 2024, // igual para 2024, 2025 y 2026
    tramos: [
      { hasta: 416220, tasa: 0, cuota: 0 },
      { hasta: 624329, tasa: 0.15, cuota: 0 },
      { hasta: 867123, tasa: 0.20, cuota: 31216 },
      { hasta: Infinity, tasa: 0.25, cuota: 79776 },
    ],
  },
  {
    anio: 2027,
    tramos: [
      { hasta: 480000, tasa: 0, cuota: 0 },
      { hasta: 685000, tasa: 0.15, cuota: 0 },
      { hasta: 910000, tasa: 0.20, cuota: 30750 },
      { hasta: 4800000, tasa: 0.25, cuota: 75750 },
      { hasta: Infinity, tasa: 0.27, cuota: 1048250 },
    ],
  },
];

// La escala más reciente cuyo año es <= anio (si no hay, la primera)
export function escalaIsr(anio: number): EscalaIsr {
  return ESCALAS_ISR.filter((e) => e.anio <= anio).pop() ?? ESCALAS_ISR[0];
}

// 'YYYY-MM' en hora de Santo Domingo
export function periodoActual(fecha: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santo_Domingo', year: 'numeric', month: '2-digit' }).format(fecha);
}

export function createInitialData(): ISRData {
  return {
    isr: { name: 'Monto ISR', value: 0 },
    imponible: { name: 'Monto Imponible', value: 0 },
    tss: { name: 'Monto TSS', value: 0 },
    afp: { name: 'Monto AFP', value: 0 },
    sfs: { name: 'Monto SFS', value: 0 },
    percapita: { name: 'Monto Percapita', value: 0 },
    cobro: { name: 'Monto A Cobrar', value: 0 }
  };
}

export function setValue(data: ISRData, name: keyof ISRData, value: number): void {
  data[name].value = Math.round(value * 100) / 100;
}

export function calculoTssRd(bodyData: ISRData, totalIngresos: number = 0, numeroDependientes: number = 0, periodo: string = periodoActual()): ISRData {
  const config = TAX_CONFIG;
  const { salarioMinimoCotizable, descuentoPorDependiente } = montosTss(periodo);
  const topeAfp = salarioMinimoCotizable * config.topeAfpMultiplier;
  const topeSfs = salarioMinimoCotizable * config.topeSfsMultiplier;
  const descuentoPercapitaTss = numeroDependientes * descuentoPorDependiente;

  const totalIngresosTssAfp = totalIngresos > topeAfp ? topeAfp : totalIngresos;
  const totalIngresosTssSfs = totalIngresos > topeSfs ? topeSfs : totalIngresos;

  const afpCalculo = (totalIngresosTssAfp * config.afpPorciento) / 100;
  const sfsCalculo = (totalIngresosTssSfs * config.sfsPorciento) / 100;

  setValue(bodyData, 'tss', afpCalculo + sfsCalculo + descuentoPercapitaTss);
  setValue(bodyData, 'afp', afpCalculo);
  setValue(bodyData, 'sfs', sfsCalculo);
  setValue(bodyData, 'percapita', descuentoPercapitaTss);

  return bodyData;
}

export function calculoIsrRd(bodyData: ISRData, totalIngresos: number = 0, totalIngresosTss: number = 0, numeroDependientes: number = 0, periodo: string = periodoActual()): ISRData {
  if (totalIngresosTss === 0) totalIngresosTss = totalIngresos;

  calculoTssRd(bodyData, totalIngresosTss, numeroDependientes, periodo);

  const totalIngresosImponible = Math.max(0, (totalIngresos - bodyData.tss.value) * 12);

  // Primer tramo con imponible <= hasta (sin huecos entre X.00 y X.01)
  const { tramos } = escalaIsr(Number(periodo.slice(0, 4)));
  const i = tramos.findIndex((t) => totalIngresosImponible <= t.hasta);
  const { tasa, cuota } = tramos[i];
  const excedente = i === 0 ? 0 : Math.max(0, totalIngresosImponible - tramos[i - 1].hasta - 0.01);
  setValue(bodyData, 'isr', (cuota + excedente * tasa) / 12);

  setValue(bodyData, 'cobro', totalIngresos - bodyData.isr.value - bodyData.tss.value);
  setValue(bodyData, 'imponible', totalIngresosImponible / 12);

  return bodyData;
}
