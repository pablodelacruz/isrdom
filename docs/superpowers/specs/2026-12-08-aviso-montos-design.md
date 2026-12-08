# Aviso de cambios en los montos DGII/TSS y escala ISR 2027

## Decisiones
- Cuando un monto oficial cambie, la app **solo avisa** con un issue de GitHub. Una persona cambia el valor. Nada se publica solo.
- La comprobación corre cada semana en GitHub Actions y también se puede lanzar a mano.
- Si una fuente no se puede leer o cambió de formato, también se avisa. Nunca se da por buena una lectura fallida.
- Hay un solo issue abierto a la vez. Si ya existe, se actualiza su texto.
- La escala ISR depende del año fiscal (hora de Santo Domingo). La de 2027 se activa sola el 1 de enero de 2027.

## Fuentes
| Monto | Fuente | Regla |
|---|---|---|
| Exención ISR | Portal de ayuda DGII, CA333 | «para el año AAAA es de RD$X» = exención de la escala de ese año |
| Tope SFS (= 10 salarios mínimos cotizables) | Preguntas frecuentes TSS | «10 SMN RD$X» = tope configurado |
| Tope SFS anunciado | Aviso más reciente de la TSS sobre topes (API wp-json) | El tope configurado aparece en el aviso |
| Per cápita | Aviso más reciente de la TSS sobre dependientes adicionales (API wp-json) | «para un total de RD$X» = per cápita configurado |
| % AFP y SFS | Preguntas frecuentes TSS | «Trabajador 3.04% 2.87%» = porcentajes configurados |

`dgii.gov.do` bloquea los scripts (403) y no se intenta evadir ese bloqueo. Las preguntas frecuentes de la TSS muestran un per cápita viejo, por eso ese monto se lee de los avisos.

## Escala desde 2027 (Ley 30-26, art. 10)
Exento hasta 480,000; 15% hasta 685,000; 30,750 + 20% hasta 910,000; 75,750 + 25% hasta 4,800,000; 1,048,250 + 27% en adelante.

## Límites conocidos
- De la DGII solo se vigila la exención. Un cambio en otro tramo que no la toque no se detecta.
- La ley prevé un ajuste anual por inflación, que se ha suspendido cada año desde 2017. Si se aplica en 2027, la exención cambia y salta el aviso.
- GitHub desactiva las tareas programadas de repos públicos tras 60 días sin actividad.

## Selector de período (mes y año)
- El usuario elige **mes y año**, porque la TSS cambia montos a mitad de año. Al abrir sale el mes actual (hora de Santo Domingo).
- Rango: de enero de 2024 a diciembre del último año con escala publicada, o del año actual si es posterior.
- Un cambio futuro se agrega como fila nueva con su mes de inicio. Los meses anteriores no cambian.
- En un mes futuro se usan los últimos montos TSS publicados, y la pantalla lo dice.
- El aviso semanal compara con los montos vigentes hoy. Para los avisos de la TSS también vale una fila futura ya cargada.

| Desde | Salario mínimo cotizable | Per cápita | Fuente |
|---|---|---|---|
| 2024-01 | 18,702.00 | 1,715.46 | Res. TSS 01-2023; Res. CNSS 581-03 (notificaciones de enero 2024) |
| 2024-02 | 19,352.50 | 1,715.46 | Res. TSS 01-2024 |
| 2025-04 | 21,674.80 | 1,715.46 | Res. TSS 01-2025 |
| 2025-11 | 21,674.80 | 1,919.78 | Res. CNSS 624-02 |
| 2026-02 | 23,223.00 | 1,919.78 | Res. TSS 01-2025 |
| 2026-10 | 23,223.00 | 1,970.42 | Res. CNSS 645-16 |

El per cápita de cada fila rige desde el mes de la notificación de pago. La escala ISR de 2024 y 2025 es la misma que la de 2026. 18,702.00 y 1,715.46 salen de prensa y del CNSS, no de un aviso de la TSS.
