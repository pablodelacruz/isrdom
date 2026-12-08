# Calculadora ISR República Dominicana

Una calculadora moderna y accesible construida con **Astro** para calcular el Impuesto Sobre la Renta (ISR), TSS, AFP, SFS y el monto neto a cobrar según las escalas vigentes de la DGII en República Dominicana.

## 🚀 Características

- **Selector de mes y año**: los montos TSS y la escala ISR cambian según el período
- **Cálculo automático** de ISR, TSS, AFP, SFS y monto neto
- **Interfaz responsive** optimizada para móviles y escritorio
- **Validación inteligente** de datos de entrada
- **Exportación** de resultados en formato texto
- **Rendimiento optimizado** con Astro (sitio estático)
- **Accesibilidad completa** con soporte para lectores de pantalla
- **Diseño moderno** con Tailwind CSS

## 🛠️ Instalación y Ejecución

### Opción 1: Desarrollo Local

```bash
# Clonar el repositorio
git clone <repository-url>
cd isrdom

# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run dev

# Construir para producción
npm run build

# Previsualizar build de producción
npm run preview
```

### Opción 2: Docker (Recomendado)

#### Usando Docker Compose

```bash
# Clonar el repositorio
git clone <repository-url>
cd isrdom

# Ejecutar la aplicación
docker compose up

# Ejecutar en segundo plano
docker compose up -d

# Ver logs
docker compose logs -f

# Detener los contenedores
docker compose down
```

La aplicación estará disponible en: **http://localhost:4000**

#### Usando Docker directamente

```bash
# Construir la imagen
docker build -t isr-calculator .

# Ejecutar el contenedor (disponible en http://localhost:3000)
docker run -p 3000:80 isr-calculator

# Ejecutar en segundo plano con nombre
docker run -d -p 3000:80 --name isr-app isr-calculator

# Ver logs
docker logs -f isr-app

# Detener y eliminar
docker stop isr-app && docker rm isr-app
```

#### Comandos útiles de Docker

```bash
# Ver contenedores en ejecución
docker ps

# Reconstruir la imagen
docker compose build --no-cache

# Limpiar contenedores parados
docker container prune

# Ver uso de recursos
docker stats
```

### Testing

```bash
npm test
```

### Verificación semanal de montos

El workflow `.github/workflows/verificar-montos.yml` corre cada lunes (y a mano desde la pestaña Actions). Compara la exención ISR (DGII) y los topes, porcentajes y per cápita (TSS) con los valores vigentes hoy en `src/lib/isr.ts` (para los avisos de la TSS también vale una fila futura ya cargada). Si algo cambió o una fuente no se puede leer, abre (o actualiza) un único issue "Revisar montos DGII/TSS". Nada se corrige solo.

```bash
node scripts/verificar-montos.mjs   # requiere Node 22.23.4+; exit 0 = todo coincide
```

GitHub desactiva las tareas programadas de los repos públicos tras 60 días sin actividad.

## 📱 Uso

1. **Ingresa tus datos**:
   - Ingresos totales mensuales
   - Número de dependientes adicionales

2. **Visualiza los resultados**:
   - Monto neto a cobrar
   - Desglose de ISR y TSS
   - Información detallada de descuentos

3. **Funciones adicionales**:
   - **Exportar**: Descarga los resultados en formato texto
   - **Limpiar**: Resetea todos los campos

## 🏗️ Arquitectura

```
src/
├── components/          # Componentes React
│   └── ISRCalculator.tsx
├── lib/                # Cálculo de ISR/TSS y escalas por año
│   └── isr.ts
├── layouts/            # Layouts de Astro
│   └── Layout.astro
├── pages/              # Páginas de Astro
│   └── index.astro
└── styles/             # Estilos globales
    └── global.css
scripts/verificar-montos.mjs   # Comparación con DGII/TSS
tests/isr.test.mjs             # Pruebas (npm test)
.github/workflows/             # Verificación semanal
```

## 🎯 Características Técnicas

- **Astro 7** para sitios estáticos optimizados
- **Node.js 22.23.4+** (el Dockerfile usa Node 24)
- **React 18** para componentes interactivos
- **Tailwind CSS** para estilos
- **TypeScript** para type safety
- **Lucide React** para iconos
- **Build optimizado** con tree-shaking automático

## 📊 Escalas de ISR (2024-2026)

- **RD$ 0 - RD$ 416,220**: 0%
- **RD$ 416,220.01 - RD$ 624,329**: 15%
- **RD$ 624,329.01 - RD$ 867,123**: 20%
- **Más de RD$ 867,123**: 25%

Desde el ejercicio fiscal 2027 (Ley 30-26, art. 10): exento hasta RD$ 480,000; 15% hasta 685,000; RD$ 30,750 + 20% hasta 910,000; RD$ 75,750 + 25% hasta 4,800,000; RD$ 1,048,250 + 27% en adelante. La escala se activa sola el 1 de enero de 2027 (hora de Santo Domingo).

## 🔧 Configuración TSS

Los montos dependen del período (`MONTOS_TSS` en `src/lib/isr.ts`). Para agregar un cambio, agrega una fila nueva con su mes de inicio y la escala nueva en `ESCALAS_ISR`; nunca edites una fila anterior. En un mes futuro se usan los últimos montos publicados.

| Desde | Salario mínimo cotizable | Per cápita |
|---|---|---|
| 2024-01 | RD$ 18,702.00 | RD$ 1,715.46 |
| 2024-02 | RD$ 19,352.50 | RD$ 1,715.46 |
| 2025-04 | RD$ 21,674.80 | RD$ 1,715.46 |
| 2025-11 | RD$ 21,674.80 | RD$ 1,919.78 |
| 2026-02 | RD$ 23,223.00 | RD$ 1,919.78 |
| 2026-10 | RD$ 23,223.00 | RD$ 1,970.42 |

Vigente desde octubre 2026:


- **AFP**: 2.87% (tope: 20 salarios mínimos)
- **SFS**: 3.04% (tope: 10 salarios mínimos)
- **Tope AFP**: RD$ 464,460
- **Tope SFS**: RD$ 232,230
- **Descuento por dependiente adicional**: RD$ 1,970.42 (solo padres, suegros u otros dependientes adicionales)
- **Salario mínimo cotizable**: RD$ 23,223

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## ⚠️ Disclaimer

Esta herramienta es solo para fines informativos. Para asesoría fiscal específica, consulte con un profesional contable o fiscal certificado.

## 📄 Licencia

Este proyecto está bajo la Licencia MIT.