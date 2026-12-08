import { useState, useCallback, useMemo, useEffect } from 'react';
import { DollarSign, TrendingUp, Download, RotateCcw, ChevronDown, ChevronRight } from 'lucide-react';
import { ESCALAS_ISR, MONTOS_TSS, TAX_CONFIG, calculoIsrRd, createInitialData, escalaIsr, montosTss, periodoActual } from '../lib/isr';

// Types
interface CalculationInputs {
  totalIngresos: number;
  numeroDependientes: number;
}

// Utility functions
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    minimumFractionDigits: 2
  }).format(value);
}

function formatNumber(value: number): string {
  if (value === 0) return '';
  return new Intl.NumberFormat('es-DO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(value);
}

// Clases completas (no armadas con texto) para que Tailwind las genere
const COLORES_TRAMO = [
  { fondo: 'bg-green-50', texto: 'text-green-600' },
  { fondo: 'bg-yellow-50', texto: 'text-yellow-600' },
  { fondo: 'bg-orange-50', texto: 'text-orange-600' },
  { fondo: 'bg-red-50', texto: 'text-red-600' },
  { fondo: 'bg-red-100', texto: 'text-red-700' },
];

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
// Años desde la primera fila TSS hasta el último año con escala (o el actual si es posterior)
const ANIO_MIN = Number(MONTOS_TSS[0].desde.slice(0, 4));
const anioMax = (actual: number) => Math.max(ESCALAS_ISR[ESCALAS_ISR.length - 1].anio, actual);
const claseCampo = 'w-full px-4 py-3 lg:py-4 border border-gray-300 bg-white text-gray-900 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 text-base lg:text-lg font-medium';

const monto = (n: number) => `RD$ ${n.toLocaleString('es-DO')}`;

export default function ISRCalculator({ periodoInicial }: { periodoInicial: string }) {
  const [periodo, setPeriodo] = useState(periodoInicial);
  const [actual, setActual] = useState(periodoInicial);
  // La página es estática: al abrirla en otro mes se corrige tras montar
  useEffect(() => { setPeriodo(periodoActual()); setActual(periodoActual()); }, []);
  const anio = Number(periodo.slice(0, 4));
  const mes = Number(periodo.slice(5));
  const escala = escalaIsr(anio);
  const { salarioMinimoCotizable, descuentoPorDependiente } = montosTss(periodo);
  const nombrePeriodo = `${MESES[mes - 1]} ${anio}`;
  const anios = Array.from({ length: anioMax(Number(actual.slice(0, 4))) - ANIO_MIN + 1 }, (_, i) => ANIO_MIN + i);

  const [inputs, setInputs] = useState<CalculationInputs>({
    totalIngresos: 0,
    numeroDependientes: 0
  });

  const [displayValue, setDisplayValue] = useState('');
  const [isTssExpanded, setIsTssExpanded] = useState(false);

  const results = useMemo(() => {
    if (!inputs.totalIngresos || inputs.totalIngresos <= 0) {
      return createInitialData();
    }

    const bodyData = createInitialData();
    return calculoIsrRd(bodyData, inputs.totalIngresos, 0, inputs.numeroDependientes, periodo);
  }, [inputs.totalIngresos, inputs.numeroDependientes, periodo]);

  const handleInputChange = useCallback((field: keyof CalculationInputs, value: number) => {
    setInputs(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  const handleClearAll = useCallback(() => {
    setInputs({
      totalIngresos: 0,
      numeroDependientes: 0
    });
    setDisplayValue('');
  }, []);

  const handleSalaryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/[^\d.]/g, '');
    
    // Prevent leading zeros (except for decimal numbers like 0.5)
    if (value.length > 1 && value.startsWith('0') && !value.startsWith('0.')) {
      value = value.replace(/^0+/, '');
    }
    
    // Limit to reasonable length (max 12 digits before decimal)
    const parts = value.split('.');
    if (parts[0].length > 12) {
      parts[0] = parts[0].substring(0, 12);
      value = parts.join('.');
    }
    
    // Limit decimal places to 2
    if (parts.length > 1 && parts[1].length > 2) {
      parts[1] = parts[1].substring(0, 2);
      value = parts.join('.');
    }
    
    // Prevent multiple decimal points
    const decimalCount = (value.match(/\./g) || []).length;
    if (decimalCount > 1) {
      const firstDecimalIndex = value.indexOf('.');
      value = value.substring(0, firstDecimalIndex + 1) + value.substring(firstDecimalIndex + 1).replace(/\./g, '');
    }
    
    setDisplayValue(value);
    const numericValue = parseFloat(value) || 0;
    
    // Limit maximum value to prevent overflow
    const maxValue = 999999999999; // 12 digits max
    if (numericValue > maxValue) {
      setDisplayValue(maxValue.toString());
      handleInputChange('totalIngresos', maxValue);
    } else {
      handleInputChange('totalIngresos', numericValue);
    }
  };

  const handleSalaryBlur = () => {
    setDisplayValue(formatNumber(inputs.totalIngresos));
  };

  const handleSalaryFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    setDisplayValue(inputs.totalIngresos ? inputs.totalIngresos.toString() : '');
    // Reescribir el valor pierde la selección: se reselecciona para que escribir lo reemplace
    requestAnimationFrame(() => input.select());
  };

  const handleExport = useCallback(() => {
    const exportData = `
Calculadora ISR República Dominicana
===================================

Período: ${nombrePeriodo}
Datos de Entrada:
- Ingresos Mensuales: ${formatCurrency(inputs.totalIngresos)}
- Dependientes Adicionales: ${inputs.numeroDependientes}

Resultados:
- Monto Neto a Cobrar: ${formatCurrency(results.cobro.value)}
- ISR: ${formatCurrency(results.isr.value)}
- TSS Total: ${formatCurrency(results.tss.value)}
  - AFP: ${formatCurrency(results.afp.value)}
  - SFS: ${formatCurrency(results.sfs.value)}
  - Percápita: ${formatCurrency(results.percapita.value)}
- Monto Imponible: ${formatCurrency(results.imponible.value)}

Total Descuentos: ${formatCurrency(results.isr.value + results.tss.value)}

Generado el: ${new Date().toLocaleDateString('es-DO')}
    `.trim();

    const blob = new Blob([exportData], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calculo-isr-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [inputs, results, nombrePeriodo]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50">
      <div className="container mx-auto px-4 py-6 lg:py-8">
        {/* Header */}
        <div className="text-center mb-6 lg:mb-8">
          <div className="flex items-center justify-center mb-3 lg:mb-4">
            <img 
              src="/adding-machine.png" 
              alt="Calculadora ISR" 
              className="w-16 lg:w-24 h-16 lg:h-24 object-contain"
            />
          </div>
          <h1 className="text-2xl lg:text-4xl font-bold text-gray-900 mb-2 lg:mb-3">
            Calculadora ISR República Dominicana
          </h1>
          <p className="text-base lg:text-xl text-gray-600 max-w-2xl mx-auto px-4">
            Calcula tu Impuesto Sobre la Renta, TSS, AFP, SFS y monto neto a cobrar
            según las escalas vigentes de la DGII
          </p>
        </div>

        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-4 lg:gap-6">
          {/* Input Form */}
          <div className="bg-white rounded-2xl shadow-xl p-4 lg:p-6 border border-gray-100">
            <div className="flex items-center mb-4">
              <DollarSign className="w-6 h-6 text-primary-600 mr-3" />
              <h2 className="text-xl lg:text-2xl font-semibold text-gray-900">
                Datos de Entrada
              </h2>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mes" className="block text-sm font-semibold text-gray-700 mb-2">Mes</label>
                  <select id="mes" value={mes} onChange={(e) => setPeriodo(`${anio}-${e.target.value.padStart(2, '0')}`)} className={claseCampo}>
                    {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="anio" className="block text-sm font-semibold text-gray-700 mb-2">Año</label>
                  <select id="anio" value={anio} onChange={(e) => setPeriodo(`${e.target.value}-${periodo.slice(5)}`)} className={claseCampo}>
                    {anios.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                {periodo > actual && (
                  <p className="col-span-2 text-sm text-gray-500">Mes futuro: se usan los últimos montos de la TSS publicados.</p>
                )}
              </div>

              <div>
                <label htmlFor="totalIngresos" className="block text-sm font-semibold text-gray-700 mb-2">
                  Ingresos Totales Mensuales
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium pointer-events-none">
                    RD$
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    id="totalIngresos"
                    value={displayValue}
                    onChange={handleSalaryChange}
                    onBlur={handleSalaryBlur}
                    onFocus={handleSalaryFocus}
                    className="w-full pl-12 pr-4 py-3 lg:py-4 border border-gray-300 bg-white text-gray-900 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 text-base lg:text-lg font-medium"
                    placeholder="90,000.00"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Equivalente anual: {formatCurrency(inputs.totalIngresos * 12)}
                </p>
              </div>

              <div>
                <label htmlFor="numeroDependientes" className="block text-sm font-semibold text-gray-700 mb-2">
                  Dependientes Adicionales
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium pointer-events-none">
                    👥
                  </span>
                  <input
                    type="number"
                    id="numeroDependientes"
                    value={inputs.numeroDependientes || ''}
                    onChange={(e) => {
                      const value = parseInt(e.target.value) || 0;
                      // Limit dependents to reasonable range (0-99)
                      const limitedValue = Math.min(Math.max(value, 0), 99);
                      handleInputChange('numeroDependientes', limitedValue);
                    }}
                    className="w-full pl-12 pr-4 py-3 lg:py-4 border border-gray-300 bg-white text-gray-900 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 text-base lg:text-lg font-medium"
                    placeholder="0"
                    min="0"
                    max="99"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Descuento: {formatCurrency(inputs.numeroDependientes * descuentoPorDependiente)} (RD$ {descuentoPorDependiente.toLocaleString('es-DO', { minimumFractionDigits: 2 })} por dependiente adicional). Solo padres, suegros u otros dependientes adicionales; no incluye cónyuge ni hijos menores.
                </p>
              </div>

              <div className="flex justify-center pt-2">
                <button
                  onClick={handleClearAll}
                  disabled={inputs.totalIngresos === 0 && inputs.numeroDependientes === 0}
                  className="inline-flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Limpiar Todo</span>
                </button>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="bg-white rounded-2xl shadow-xl p-4 lg:p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <TrendingUp className="w-6 h-6 text-green-600 mr-3" />
                <h2 className="text-xl lg:text-2xl font-semibold text-gray-900">
                  Resultados del Cálculo
                </h2>
              </div>
              <button
                onClick={handleExport}
                disabled={inputs.totalIngresos === 0}
                className="inline-flex items-center space-x-2 px-3 py-2 text-sm font-medium text-primary-600 bg-primary-50 hover:bg-primary-100 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              >
                <Download className="w-4 h-4" />
                <span>Exportar</span>
              </button>
            </div>
            
            <div className="space-y-3">
              {/* Net Salary - Made smaller */}
              <div className="p-3 lg:p-4 bg-gradient-to-r from-green-500 to-green-600 rounded-xl text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <TrendingUp className="w-5 h-5 text-white" />
                    <div>
                      <h3 className="text-sm lg:text-base font-semibold">Monto Neto a Cobrar</h3>
                      <p className="text-green-100 text-xs">Salario después de impuestos</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-base lg:text-xl font-bold">
                      {formatCurrency(results.cobro.value)}
                    </span>
                    <p className="text-green-100 text-xs mt-1">Mensual</p>
                  </div>
                </div>
              </div>

              {/* Other Results */}
              {[
                { key: 'isr', item: results.isr },
                { key: 'imponible', item: results.imponible }
              ].map(({ key, item }) => (
                <div key={key} className={`p-3 rounded-xl border transition-all duration-200 hover:shadow-md ${
                  key === 'isr' ? 'bg-red-50 border-red-200' :
                  'bg-blue-50 border-blue-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-base">
                        {key === 'isr' ? '📊' : '💰'}
                      </span>
                      <span className="font-medium text-gray-800 text-sm lg:text-base">{item.name}</span>
                    </div>
                    <span className={`text-sm lg:text-base font-bold ${
                      key === 'isr' ? 'text-red-700' :
                      'text-blue-700'
                    }`}>
                      {formatCurrency(item.value)}
                    </span>
                  </div>
                </div>
              ))}

              {/* TSS with expandable details */}
              <div className="space-y-2">
                <button
                  type="button"
                  aria-expanded={isTssExpanded}
                  className="w-full text-left block p-3 rounded-xl border transition-all duration-200 hover:shadow-md cursor-pointer bg-orange-50 border-orange-200"
                  onClick={() => setIsTssExpanded(!isTssExpanded)}
                >
                  <span className="flex items-center justify-between">
                    <span className="flex items-center space-x-3">
                      <span className="text-base">🏥</span>
                      <span className="font-medium text-gray-800 text-sm lg:text-base">{results.tss.name}</span>
                      {isTssExpanded ? (
                        <ChevronDown className="w-4 h-4 text-gray-500" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-500" />
                      )}
                    </span>
                    <span className="text-sm lg:text-base font-bold text-orange-700">
                      {formatCurrency(results.tss.value)}
                    </span>
                  </span>
                </button>
                
                {/* TSS Breakdown */}
                {isTssExpanded && (
                  <div className="ml-4 space-y-2 animate-in slide-in-from-top-2 duration-200">
                    {[
                      { key: 'afp', item: results.afp, icon: '🏦' },
                      { key: 'sfs', item: results.sfs, icon: '🏥' },
                      { key: 'percapita', item: results.percapita, icon: '👥' }
                    ].map(({ key, item, icon }) => (
                      <div
                        key={key}
                        className="p-3 rounded-lg border border-gray-200 bg-gray-50"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm">{icon}</span>
                            <span className="text-sm font-medium text-gray-700">
                              {item.name}
                            </span>
                          </div>
                          <span className="text-sm font-semibold text-gray-600">
                            {formatCurrency(item.value)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Total Deductions */}
              <div className="p-3 rounded-xl border transition-all duration-200 bg-gray-100 border-gray-300">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-base">📉</span>
                    <span className="font-medium text-gray-800 text-sm lg:text-base">Total Descuentos</span>
                  </div>
                  <span className="text-sm lg:text-base font-bold text-gray-800">
                    {formatCurrency(results.isr.value + results.tss.value)}
                  </span>
                </div>
              </div>

              {/* Summary */}
              <div className="mt-4 p-3 lg:p-4 bg-gradient-to-r from-primary-600 to-secondary-600 rounded-xl text-white">
                <h3 className="text-sm lg:text-base font-semibold mb-3">Resumen del Cálculo</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs lg:text-sm">
                  <div>
                    <p className="opacity-90">Total Descuentos:</p>
                    <p className="text-base lg:text-lg font-bold">
                      {formatCurrency(results.isr.value + results.tss.value)}
                    </p>
                  </div>
                  <div>
                    <p className="opacity-90">Porcentaje Descuentos:</p>
                    <p className="text-base lg:text-lg font-bold">
                      {inputs.totalIngresos > 0 
                        ? `${(((results.isr.value + results.tss.value) / inputs.totalIngresos) * 100).toFixed(1)}%`
                        : '0%'
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tax Information */}
        <div className="max-w-4xl mx-auto mt-6 lg:mt-8 bg-white rounded-2xl shadow-xl p-4 lg:p-6 border border-gray-100">
          <h2 className="text-lg lg:text-xl font-semibold text-gray-900 mb-4">
            📋 Información sobre las Escalas de ISR
          </h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Escalas de Impuesto {anio} (Anuales)
              </h3>
              <div className="space-y-2 text-sm">
                {escala.tramos.map((t, i, tramos) => (
                  <div key={i} className={`flex justify-between p-3 ${COLORES_TRAMO[i].fondo} rounded-lg`}>
                    <span className="text-xs sm:text-sm text-gray-700">
                      {i === 0 ? `RD$ 0 - ${monto(t.hasta)}`
                        : i === tramos.length - 1 ? `Más de ${monto(tramos[i - 1].hasta)}`
                        : `${monto(tramos[i - 1].hasta + 0.01)} - ${monto(t.hasta)}`}
                    </span>
                    <span className={`font-semibold ${COLORES_TRAMO[i].texto}`}>{+(t.tasa * 100).toFixed(2)}%</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Contribuciones TSS
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between p-3 bg-blue-50 rounded-lg">
                  <span className="text-gray-700">AFP (Pensiones)</span>
                  <span className="font-semibold text-blue-600">{TAX_CONFIG.afpPorciento}% <span className="text-xs font-normal text-gray-500">(tope {monto(salarioMinimoCotizable * TAX_CONFIG.topeAfpMultiplier)})</span></span>
                </div>
                <div className="flex justify-between p-3 bg-indigo-50 rounded-lg">
                  <span className="text-gray-700">SFS (Salud)</span>
                  <span className="font-semibold text-indigo-600">{TAX_CONFIG.sfsPorciento}% <span className="text-xs font-normal text-gray-500">(tope {monto(salarioMinimoCotizable * TAX_CONFIG.topeSfsMultiplier)})</span></span>
                </div>
                <div className="flex justify-between p-3 bg-purple-50 rounded-lg">
                  <span className="text-gray-700">Descuento por Dependiente Adicional</span>
                  <span className="font-semibold text-purple-600">RD$ {descuentoPorDependiente.toLocaleString('es-DO', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 lg:mt-8 text-gray-500">
          <p className="text-sm">
            Calculadora basada en las escalas de ISR y valores TSS de {nombrePeriodo}
          </p>
          <p className="text-xs mt-2">
            Esta herramienta es solo para fines informativos. Consulte con un profesional para asesoría fiscal específica.
          </p>
        </div>
      </div>
    </div>
  );
}