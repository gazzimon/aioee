# Industrial Cycle Analyzer

Sistema completo de análisis de tiempo ciclo en operaciones industriales usando pose estimation y inteligencia artificial.

## 🎯 Características Principales

- **Análisis Automático de Video**: Procesamiento inteligente de videos MP4 usando MediaPipe para detección de pose
- **Detección de Ciclos**: Algoritmos avanzados para identificar ciclos repetitivos en operaciones
- **Alta Precisión**: Cálculo de tiempo con precisión de ±0.01 segundos
- **Validación Manual**: Interfaz para operadores revisar y validar cálculos automáticos
- **Reportes Avanzados**: Generación de reportes Excel con estadísticas detalladas
- **Dashboard Profesional**: Interfaz dark mode optimizada para entornos industriales
- **Multi-trabajador**: Soporte para análisis de múltiples trabajadores por video

## 🏗️ Arquitectura

### Frontend (React + TypeScript)
- **Framework**: React 18 + TypeScript
- **Estilos**: Tailwind CSS con diseño dark mode profesional
- **Navegación**: React Router con navegación lateral
- **Componentes**: Recharts para gráficos, React Dropzone para subida de archivos
- **Estado**: Context API y hooks personalizados

### Backend (Node.js + Express)
- **API REST**: Express.js con endpoints para todas las funcionalidades
- **Base de Datos**: SQLite con tablas optimizadas para análisis industrial
- **Procesamiento**: Python script con MediaPipe para pose estimation
- **Almacenamiento**: Sistema de archivos para videos y resultados
- **Exportación**: ExcelJS para generación de reportes

### Análisis de Video (Python)
- **Pose Detection**: MediaPipe para análisis corporal (sin manos)
- **Cycle Detection**: Algoritmos personalizados para detección de patrones
- **Precisión**: Configurable desde ±0.1s hasta ±0.01s
- **Optimización**: Procesamiento por frames con skip configurable

## 🚀 Instalación y Configuración

### Prerrequisitos

```bash
# Node.js (versión 18 o superior)
node --version

# Python 3.8+ con pip
python3 --version

# FFmpeg para procesamiento de video
ffmpeg -version
```

### Instalación Automática

```bash
# Clonar el repositorio
git clone <repository-url>
cd industrial-cycle-analyzer

# Instalar dependencias del servidor y cliente
npm run setup

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus configuraciones específicas
```

### Instalación Manual

#### Servidor
```bash
cd industrial-cycle-analyzer
npm install

# Instalar dependencias de Python
pip3 install opencv-python mediapipe numpy scipy scikit-learn
```

#### Cliente
```bash
cd client
npm install
```

## 🏃‍♂️ Ejecución

### Desarrollo
```bash
# Ejecutar servidor y cliente en paralelo
npm run dev

# O por separado:
# Servidor (puerto 3001)
npm run dev:server

# Cliente (puerto 3000)
npm run dev:client
```

### Producción
```bash
# Construir cliente
npm run build

# Ejecutar servidor
npm start
```

## 📋 Uso del Sistema

### 1. Subida de Video
1. Ir a "Subir Video" en la navegación
2. Arrastrar archivo MP4 al área de dropzone
3. Configurar parámetros de análisis:
   - Duración mínima/máxima de ciclo
   - Frecuencia de procesamiento
   - Número de trabajadores
   - Nivel de precisión
4. Hacer clic en "Iniciar Análisis"

### 2. Procesamiento
- El sistema procesará el video usando pose estimation
- Detectará automáticamente ciclos repetitivos
- Calculará tiempos con alta precisión
- Progreso visible en tiempo real

### 3. Validación
1. Ir a "Validación" para revisar resultados
2. Reproducir video y revisar ciclos detectados
3. Validar, rechazar o ajustar manualmente cada ciclo
4. Confirmar análisis completado

### 4. Reportes
- Generar reportes Excel con estadísticas
- Visualizar métricas en dashboard
- Comparar rendimiento entre operadores
- Exportar datos para análisis adicional

## ⚙️ Configuración

### Variables de Entorno (.env)
```bash
# Puerto del servidor
PORT=3001

# Configuración de base de datos
DB_PATH=./data/industrial_cycle.db

# Límites de subida
UPLOAD_MAX_SIZE=500MB

# Configuración de video
FFMPEG_PATH=ffmpeg
PYTHON_PATH=python3

# Seguridad
JWT_SECRET=your-secret-key
CORS_ORIGIN=http://localhost:3000
```

### Configuración de Análisis
Los parámetros de análisis se pueden ajustar desde la interfaz de usuario:

- **Duración de Ciclo**: Rango mínimo y máximo (2-60 segundos por defecto)
- **Frecuencia de Procesamiento**: Cada N frames (1-10 frames)
- **Número de Trabajadores**: 1-10 trabajadores por video
- **Precisión**: Estándar (±0.1s), Alta (±0.05s), Ultra (±0.01s)

## 📊 Estructura de Datos

### Base de Datos (SQLite)
- **videos**: Información de videos subidos
- **analyses**: Configuración y resultados de análisis
- **cycle_detections**: Ciclos detectados con timestamps y confianza
- **operators**: Información de operadores
- **reports**: Historial de reportes generados

### API Endpoints
```
GET    /api/health
POST   /api/videos/upload
GET    /api/videos/:videoId
POST   /api/analyses/start
GET    /api/analyses/:analysisId
POST   /api/cycles/:cycleId/validate
PUT    /api/cycles/:cycleId
POST   /api/reports/export/:analysisId
GET    /api/dashboard
```

## 🛠️ Tecnologías Utilizadas

### Frontend
- **React 18**: Framework de interfaz de usuario
- **TypeScript**: Tipado estático para JavaScript
- **Tailwind CSS**: Framework de estilos utility-first
- **React Router**: Navegación de página única
- **Axios**: Cliente HTTP para API calls
- **Recharts**: Biblioteca de gráficos
- **Lucide React**: Iconos SVG modernos
- **React Hot Toast**: Notificaciones toast

### Backend
- **Node.js**: Runtime de JavaScript
- **Express.js**: Framework web
- **SQLite**: Base de datos ligera
- **Multer**: Middleware para subida de archivos
- **CORS**: Cross-Origin Resource Sharing
- **ExcelJS**: Generación de archivos Excel
- **Fluent-FFmpeg**: Interfaz para FFmpeg

### Análisis de Video
- **Python 3.8+**: Lenguaje de programación
- **MediaPipe**: Framework de Google para pose estimation
- **OpenCV**: Biblioteca de computer vision
- **NumPy**: Computación numérica
- **SciPy**: Algoritmos científicos
- **Scikit-learn**: Machine learning

## 📈 Métricas y Análisis

### Métricas Calculadas
- **Tiempo de Ciclo**: Duración de cada operación repetitiva
- **Confianza**: Nivel de certeza en detección de ciclos
- **Estadísticas**: Promedio, mediana, desviación estándar
- **Eficiencia**: Porcentaje de operaciones dentro del rango normal
- **Validación**: Tasa de validación manual vs automática

### Reportes Generados
- **Resumen Ejecutivo**: Métricas principales y KPIs
- **Detalle de Ciclos**: Lista completa con timestamps
- **Estadísticas Avanzadas**: Cuartiles, rangos, coeficientes
- **Datos Raw**: Información completa para análisis posterior
- **Gráficos**: Visualizaciones de tendencias y distribuciones

## 🔧 Troubleshooting

### Problemas Comunes

#### Error de subida de video
```bash
# Verificar límites de tamaño
# Verificar formato de archivo (MP4, MOV, AVI)
# Verificar permisos de directorio uploads/
```

#### Error de procesamiento Python
```bash
# Instalar dependencias de Python
pip3 install opencv-python mediapipe numpy scipy scikit-learn

# Verificar FFmpeg
ffmpeg -version
```

#### Error de base de datos
```bash
# Crear directorio de datos
mkdir -p data

# Verificar permisos de escritura
chmod 755 data/
```

## 🤝 Contribuir

1. Fork el proyecto
2. Crear rama para feature (`git checkout -b feature/nueva-caracteristica`)
3. Commit cambios (`git commit -am 'Agregar nueva característica'`)
4. Push a la rama (`git push origin feature/nueva-caracteristica`)
5. Crear Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver `LICENSE` para más detalles.

## 👨‍💻 Desarrollado por

**MiniMax Agent** - Sistema de IA especializado en análisis industrial

---

Para soporte técnico o preguntas, por favor crear un issue en el repositorio.