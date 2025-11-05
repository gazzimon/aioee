#!/bin/bash

# Script de instalación automática para Industrial Cycle Analyzer
# Este script configura todo el entorno necesario para ejecutar la aplicación

set -e

echo "🚀 Instalador de Industrial Cycle Analyzer"
echo "=========================================="

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para imprimir con color
print_status() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_info() {
    echo -e "${BLUE}[i]${NC} $1"
}

# Verificar prerrequisitos
check_prerequisites() {
    echo ""
    echo "🔍 Verificando prerrequisitos..."
    
    # Verificar Node.js
    if command -v node >/dev/null 2>&1; then
        NODE_VERSION=$(node --version)
        print_status "Node.js encontrado: $NODE_VERSION"
    else
        print_error "Node.js no está instalado. Por favor instala Node.js 18+ desde https://nodejs.org"
        exit 1
    fi
    
    # Verificar Python
    if command -v python3 >/dev/null 2>&1; then
        PYTHON_VERSION=$(python3 --version)
        print_status "Python encontrado: $PYTHON_VERSION"
    else
        print_error "Python 3 no está instalado. Por favor instala Python 3.8+ desde https://python.org"
        exit 1
    fi
    
    # Verificar pip
    if command -v pip3 >/dev/null 2>&1; then
        print_status "pip3 encontrado"
    else
        print_error "pip3 no está instalado"
        exit 1
    fi
    
    # Verificar FFmpeg (opcional pero recomendado)
    if command -v ffmpeg >/dev/null 2>&1; then
        FFMPEG_VERSION=$(ffmpeg -version | head -n1)
        print_status "FFmpeg encontrado: $FFMPEG_VERSION"
    else
        print_warning "FFmpeg no está instalado. Se recomienda para mejor procesamiento de video"
        print_info "En Ubuntu/Debian: sudo apt install ffmpeg"
        print_info "En macOS: brew install ffmpeg"
        print_info "En Windows: Descarga desde https://ffmpeg.org"
    fi
}

# Instalar dependencias de Node.js
install_nodejs_dependencies() {
    echo ""
    echo "📦 Instalando dependencias de Node.js..."
    
    if [ ! -f "package.json" ]; then
        print_error "package.json no encontrado. ¿Estás en el directorio correcto?"
        exit 1
    fi
    
    npm install
    print_status "Dependencias de Node.js instaladas"
}

# Instalar dependencias de Python
install_python_dependencies() {
    echo ""
    echo "🐍 Instalando dependencias de Python..."
    
    # Crear virtual environment (opcional)
    read -p "¿Crear virtual environment para Python? (recomendado) [y/N]: " create_venv
    
    if [[ $create_venv =~ ^[Yy]$ ]]; then
        python3 -m venv venv
        source venv/bin/activate
        print_status "Virtual environment creado y activado"
    fi
    
    # Instalar dependencias
    pip3 install --upgrade pip
    pip3 install opencv-python mediapipe numpy scipy scikit-learn
    
    print_status "Dependencias de Python instaladas"
}

# Instalar dependencias del cliente
install_client_dependencies() {
    echo ""
    echo "🌐 Instalando dependencias del cliente React..."
    
    cd client
    
    if [ ! -f "package.json" ]; then
        print_error "client/package.json no encontrado"
        exit 1
    fi
    
    npm install
    cd ..
    print_status "Dependencias del cliente instaladas"
}

# Crear directorios necesarios
create_directories() {
    echo ""
    echo "📁 Creando directorios..."
    
    mkdir -p uploads
    mkdir -p results/exports
    mkdir -p temp
    mkdir -p logs
    mkdir -p data
    
    print_status "Directorios creados"
}

# Configurar variables de entorno
setup_environment() {
    echo ""
    echo "⚙️ Configurando variables de entorno..."
    
    if [ ! -f ".env" ]; then
        cp .env.example .env
        print_status "Archivo .env creado desde .env.example"
        print_warning "Por favor edita .env con tus configuraciones específicas"
    else
        print_info "Archivo .env ya existe, manteniendo configuración actual"
    fi
}

# Verificar instalación de Python
verify_python_installation() {
    echo ""
    echo "🧪 Verificando instalación de Python..."
    
    python3 -c "
import sys
try:
    import cv2
    import mediapipe as mp
    import numpy as np
    import scipy
    import sklearn
    print('✓ Todas las dependencias de Python están correctamente instaladas')
except ImportError as e:
    print(f'✗ Error: {e}')
    sys.exit(1)
" || {
        print_error "Error en la verificación de Python. Algunas dependencias pueden estar faltando"
        return 1
    }
    
    print_status "Verificación de Python completada"
}

# Mostrar resumen final
show_summary() {
    echo ""
    echo "🎉 ¡Instalación completada!"
    echo "=========================="
    echo ""
    echo "📋 Resumen de instalación:"
    echo "   • Node.js y npm: ✓"
    echo "   • Dependencias de servidor: ✓"
    echo "   • Dependencias de cliente: ✓"
    echo "   • Dependencias de Python: ✓"
    echo "   • Directorios creados: ✓"
    echo "   • Variables de entorno: ✓"
    echo ""
    echo "🚀 Para ejecutar la aplicación:"
    echo "   npm run dev          # Modo desarrollo"
    echo "   npm run build        # Construir para producción"
    echo "   npm start            # Ejecutar en producción"
    echo ""
    echo "📖 Para más información, consulta README.md"
    echo ""
    echo "¡Disfruta usando Industrial Cycle Analyzer! 🤖"
}

# Función principal
main() {
    echo "Iniciando instalación..."
    
    check_prerequisites
    install_nodejs_dependencies
    install_client_dependencies
    install_python_dependencies
    create_directories
    setup_environment
    verify_python_installation
    show_summary
}

# Ejecutar instalación
main