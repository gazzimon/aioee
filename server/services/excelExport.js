const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

/**
 * Servicio para exportar análisis a Excel
 * Genera reportes detallados con estadísticas, gráficos y datos de ciclos
 */

class ExcelExportService {
  constructor() {
    this.exportDir = path.join(__dirname, '../../exports');
    this.ensureExportDirectory();
  }

  /**
   * Asegura que el directorio de exportación existe
   */
  ensureExportDirectory() {
    if (!fs.existsSync(this.exportDir)) {
      fs.mkdirSync(this.exportDir, { recursive: true });
    }
  }

  /**
   * Exporta un análisis completo a Excel
   * @param {Object} analysis - Datos del análisis
   * @param {Array} cycles - Ciclos detectados
   * @returns {Promise<string>} - Nombre del archivo generado
   */
  async exportToExcel(analysis, cycles) {
    try {
      const workbook = new ExcelJS.Workbook();
      
      // Configurar propiedades del workbook
      workbook.creator = 'Industrial Cycle Analyzer';
      workbook.created = new Date();
      workbook.modified = new Date();
      workbook.lastModifiedBy = 'MiniMax Agent';

      // Crear hojas
      const summarySheet = workbook.addWorksheet('Resumen');
      const cyclesSheet = workbook.addWorksheet('Ciclos Detectados');
      const statisticsSheet = workbook.addWorksheet('Estadísticas');
      const rawDataSheet = workbook.addWorksheet('Datos Raw');

      // Generar contenido
      await this.createSummarySheet(summarySheet, analysis, cycles);
      await this.createCyclesSheet(cyclesSheet, cycles);
      await this.createStatisticsSheet(statisticsSheet, analysis, cycles);
      await this.createRawDataSheet(rawDataSheet, analysis, cycles);

      // Generar nombre único del archivo
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `analisis_${analysis.id}_${timestamp}.xlsx`;
      const filepath = path.join(this.exportDir, filename);

      // Guardar archivo
      await workbook.xlsx.writeFile(filepath);

      console.log(`📊 Reporte Excel generado: ${filename}`);
      return filename;

    } catch (error) {
      console.error('Error exportando a Excel:', error);
      throw new Error(`Error generando reporte Excel: ${error.message}`);
    }
  }

  /**
   * Crea la hoja de resumen
   */
  async createSummarySheet(sheet, analysis, cycles) {
    sheet.name = 'Resumen';
    sheet.columns = [
      { header: 'Campo', key: 'campo', width: 30 },
      { header: 'Valor', key: 'valor', width: 50 }
    ];

    // Información del análisis
    const summaryData = [
      { campo: 'ID del Análisis', valor: analysis.id },
      { campo: 'Video Original', valor: analysis.original_name },
      { campo: 'Fecha de Análisis', valor: new Date(analysis.created_at).toLocaleString() },
      { campo: 'Estado', valor: analysis.status },
      { campo: 'Validado', valor: analysis.validated_at ? 'Sí' : 'No' },
      { campo: '', valor: '' },
      { campo: 'MÉTRICAS PRINCIPALES', valor: '' },
      { campo: 'Total de Ciclos Detectados', valor: cycles.length },
      { campo: 'Tiempo Promedio de Ciclo', valor: this.formatTime(this.calculateAverageCycle(cycles)) },
      { campo: 'Tiempo Mínimo de Ciclo', valor: this.formatTime(this.calculateMinCycle(cycles)) },
      { campo: 'Tiempo Máximo de Ciclo', valor: this.formatTime(this.calculateMaxCycle(cycles)) },
      { campo: 'Desviación Estándar', valor: this.formatTime(this.calculateStdDev(cycles)) },
      { campo: 'Coeficiente de Variación', valor: this.formatPercentage(this.calculateCV(cycles)) },
      { campo: '', valor: '' },
      { campo: 'ESTADÍSTICAS DE VALIDACIÓN', valor: '' },
      { campo: 'Ciclos Validados', valor: cycles.filter(c => c.status === 'validated').length },
      { campo: 'Ciclos Pendientes', valor: cycles.filter(c => c.status === 'detected').length },
      { campo: 'Tasa de Validación', valor: this.formatPercentage(this.calculateValidationRate(cycles)) }
    ];

    summaryData.forEach(row => {
      const worksheetRow = sheet.addRow(row);
      
      // Aplicar formato condicional
      if (row.campo.includes('MÉTRICAS') || row.campo.includes('ESTADÍSTICAS')) {
        worksheetRow.font = { bold: true, size: 12 };
        worksheetRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE6E6FA' }
        };
      }
    });

    // Configurar estilo de la tabla
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    sheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };

    // Ajustar anchos de columna
    sheet.columns.forEach(column => {
      column.width = 35;
    });
  }

  /**
   * Crea la hoja de ciclos detectados
   */
  async createCyclesSheet(sheet, cycles) {
    sheet.columns = [
      { header: 'Ciclo #', key: 'cycle_number', width: 10 },
      { header: 'Trabajador', key: 'worker_id', width: 12 },
      { header: 'Tiempo Inicio (s)', key: 'start_time', width: 15 },
      { header: 'Tiempo Fin (s)', key: 'end_time', width: 15 },
      { header: 'Duración (s)', key: 'duration', width: 12 },
      { header: 'Duración (mm:ss)', key: 'formatted_duration', width: 15 },
      { header: 'Confianza (%)', key: 'confidence', width: 12 },
      { header: 'Estado', key: 'status', width: 12 }
    ];

    cycles.forEach((cycle, index) => {
      sheet.addRow({
        cycle_number: index + 1,
        worker_id: cycle.worker_id || 1,
        start_time: parseFloat(cycle.start_time).toFixed(3),
        end_time: parseFloat(cycle.end_time).toFixed(3),
        duration: parseFloat(cycle.duration).toFixed(3),
        formatted_duration: this.formatTime(cycle.duration),
        confidence: parseFloat(cycle.confidence * 100).toFixed(1),
        status: this.translateStatus(cycle.status)
      });
    });

    // Formato de encabezados
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    sheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };

    // Formato condicional para estados
    cycles.forEach((cycle, index) => {
      const rowNumber = index + 2; // +2 porque hay encabezados y array es 0-indexed
      const confidence = cycle.confidence;
      
      if (confidence > 0.8) {
        sheet.getRow(rowNumber).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF90EE90' } // Verde claro para alta confianza
        };
      } else if (confidence < 0.5) {
        sheet.getRow(rowNumber).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFB6C1' } // Rosa claro para baja confianza
        };
      }
    });

    // Ajustar anchos
    sheet.columns.forEach(column => {
      if (column.header === 'Ciclo #') column.width = 10;
      else if (column.header.includes('Tiempo')) column.width = 15;
      else if (column.header === 'Duración (s)') column.width = 12;
      else if (column.header === 'Duración (mm:ss)') column.width = 15;
      else if (column.header === 'Confianza (%)') column.width = 12;
      else column.width = 12;
    });
  }

  /**
   * Crea la hoja de estadísticas detalladas
   */
  async createStatisticsSheet(sheet, analysis, cycles) {
    const stats = this.calculateDetailedStatistics(cycles);

    sheet.columns = [
      { header: 'Métrica', key: 'metric', width: 25 },
      { header: 'Valor', key: 'value', width: 15 },
      { header: 'Unidad', key: 'unit', width: 12 },
      { header: 'Descripción', key: 'description', width: 40 }
    ];

    const statisticsData = [
      { metric: 'Número de Ciclos', value: cycles.length, unit: 'ciclos', description: 'Total de ciclos detectados en el video' },
      { metric: 'Tiempo Promedio', value: this.formatTime(stats.mean), unit: 'segundos', description: 'Duración promedio de un ciclo' },
      { metric: 'Mediana', value: this.formatTime(stats.median), unit: 'segundos', description: 'Valor central de la distribución' },
      { metric: 'Desviación Estándar', value: this.formatTime(stats.stdDev), unit: 'segundos', description: 'Medida de variabilidad' },
      { metric: 'Coeficiente de Variación', value: this.formatPercentage(stats.cv), unit: '%', description: 'Variabilidad relativa' },
      { metric: 'Tiempo Mínimo', value: this.formatTime(stats.min), unit: 'segundos', description: 'Ciclo más rápido detectado' },
      { metric: 'Tiempo Máximo', value: this.formatTime(stats.max), unit: 'segundos', description: 'Ciclo más lento detectado' },
      { metric: 'Rango', value: this.formatTime(stats.range), unit: 'segundos', description: 'Diferencia entre máximo y mínimo' },
      { metric: 'Primer Cuartil (Q1)', value: this.formatTime(stats.q1), unit: 'segundos', description: '25% de los datos están por debajo' },
      { metric: 'Tercer Cuartil (Q3)', value: this.formatTime(stats.q3), unit: 'segundos', description: '75% de los datos están por debajo' },
      { metric: 'Rango Intercuartílico', value: this.formatTime(stats.iqr), unit: 'segundos', description: 'Diferencia entre Q3 y Q1' },
      { metric: 'Ciclos Validados', value: stats.validated, unit: 'ciclos', description: 'Ciclos confirmados manualmente' },
      { metric: 'Tasa de Validación', value: this.formatPercentage(stats.validationRate), unit: '%', description: 'Porcentaje de ciclos validados' },
      { metric: 'Confianza Promedio', value: this.formatPercentage(stats.avgConfidence), unit: '%', description: 'Confianza promedio del análisis' },
      { metric: 'Eficiencia del Proceso', value: this.formatPercentage(stats.efficiency), unit: '%', description: 'Ciclos dentro del rango normal' }
    ];

    statisticsData.forEach(row => {
      sheet.addRow(row);
    });

    // Formato de encabezados
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    sheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };
  }

  /**
   * Crea la hoja de datos raw
   */
  async createRawDataSheet(sheet, analysis, cycles) {
    sheet.columns = [
      { header: 'Análisis ID', key: 'analysis_id', width: 35 },
      { header: 'Video Original', key: 'video_name', width: 25 },
      { header: 'Fecha Análisis', key: 'analysis_date', width: 20 },
      { header: 'Estado', key: 'status', width: 15 },
      { header: 'Ciclo #', key: 'cycle_number', width: 10 },
      { header: 'Trabajador ID', key: 'worker_id', width: 12 },
      { header: 'Start Time', key: 'start_time', width: 12 },
      { header: 'End Time', key: 'end_time', width: 12 },
      { header: 'Duration (s)', key: 'duration', width: 12 },
      { header: 'Confidence', key: 'confidence', width: 12 },
      { header: 'Cycle Status', key: 'cycle_status', width: 15 }
    ];

    cycles.forEach((cycle, index) => {
      sheet.addRow({
        analysis_id: analysis.id,
        video_name: analysis.original_name,
        analysis_date: new Date(analysis.created_at).toISOString(),
        status: analysis.status,
        cycle_number: index + 1,
        worker_id: cycle.worker_id || 1,
        start_time: cycle.start_time,
        end_time: cycle.end_time,
        duration: cycle.duration,
        confidence: cycle.confidence,
        cycle_status: cycle.status
      });
    });

    // Formato de encabezados
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    sheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };
  }

  /**
   * Calcula estadísticas detalladas
   */
  calculateDetailedStatistics(cycles) {
    if (cycles.length === 0) {
      return {
        mean: 0, median: 0, stdDev: 0, cv: 0,
        min: 0, max: 0, range: 0, q1: 0, q3: 0, iqr: 0,
        validated: 0, validationRate: 0, avgConfidence: 0, efficiency: 0
      };
    }

    const durations = cycles.map(c => parseFloat(c.duration));
    const validated = cycles.filter(c => c.status === 'validated').length;
    const confidences = cycles.map(c => c.confidence || 0);

    // Ordenar para cálculos de quartiles
    const sortedDurations = [...durations].sort((a, b) => a - b);
    
    return {
      mean: durations.reduce((a, b) => a + b, 0) / durations.length,
      median: this.calculateMedian(sortedDurations),
      stdDev: this.calculateStandardDeviation(durations),
      cv: this.calculateStandardDeviation(durations) / (durations.reduce((a, b) => a + b, 0) / durations.length),
      min: Math.min(...durations),
      max: Math.max(...durations),
      range: Math.max(...durations) - Math.min(...durations),
      q1: this.calculateQuartile(sortedDurations, 0.25),
      q3: this.calculateQuartile(sortedDurations, 0.75),
      iqr: this.calculateQuartile(sortedDurations, 0.75) - this.calculateQuartile(sortedDurations, 0.25),
      validated,
      validationRate: (validated / cycles.length) * 100,
      avgConfidence: confidences.reduce((a, b) => a + b, 0) / confidences.length,
      efficiency: this.calculateProcessEfficiency(durations)
    };
  }

  /**
   * Funciones auxiliares de cálculo
   */
  calculateAverageCycle(cycles) {
    if (cycles.length === 0) return 0;
    const total = cycles.reduce((sum, c) => sum + parseFloat(c.duration), 0);
    return total / cycles.length;
  }

  calculateMinCycle(cycles) {
    if (cycles.length === 0) return 0;
    return Math.min(...cycles.map(c => parseFloat(c.duration)));
  }

  calculateMaxCycle(cycles) {
    if (cycles.length === 0) return 0;
    return Math.max(...cycles.map(c => parseFloat(c.duration)));
  }

  calculateStdDev(cycles) {
    if (cycles.length < 2) return 0;
    const mean = this.calculateAverageCycle(cycles);
    const squaredDiffs = cycles.map(c => Math.pow(parseFloat(c.duration) - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / squaredDiffs.length;
    return Math.sqrt(avgSquaredDiff);
  }

  calculateCV(cycles) {
    const mean = this.calculateAverageCycle(cycles);
    const stdDev = this.calculateStdDev(cycles);
    return mean > 0 ? (stdDev / mean) * 100 : 0;
  }

  calculateValidationRate(cycles) {
    if (cycles.length === 0) return 0;
    const validated = cycles.filter(c => c.status === 'validated').length;
    return (validated / cycles.length) * 100;
  }

  calculateMedian(sortedArray) {
    const middle = Math.floor(sortedArray.length / 2);
    if (sortedArray.length % 2 === 0) {
      return (sortedArray[middle - 1] + sortedArray[middle]) / 2;
    } else {
      return sortedArray[middle];
    }
  }

  calculateQuartile(sortedArray, quartil) {
    const position = (sortedArray.length - 1) * quartil;
    const base = Math.floor(position);
    const rest = position - base;
    
    if (sortedArray[base + 1] !== undefined) {
      return sortedArray[base] + rest * (sortedArray[base + 1] - sortedArray[base]);
    } else {
      return sortedArray[base];
    }
  }

  calculateStandardDeviation(values) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / squaredDiffs.length;
    return Math.sqrt(avgSquaredDiff);
  }

  calculateProcessEfficiency(durations) {
    if (durations.length === 0) return 0;
    
    const mean = durations.reduce((a, b) => a + b, 0) / durations.length;
    const stdDev = this.calculateStandardDeviation(durations);
    
    // Eficiencia = % de ciclos dentro de ±1 desviación estándar
    const withinRange = durations.filter(d => Math.abs(d - mean) <= stdDev).length;
    return (withinRange / durations.length) * 100;
  }

  /**
   * Funciones de formato
   */
  formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00.000';
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }

  formatPercentage(value) {
    if (!value || isNaN(value)) return '0.0%';
    return `${value.toFixed(1)}%`;
  }

  translateStatus(status) {
    const translations = {
      'detected': 'Detectado',
      'validated': 'Validado',
      'manual': 'Manual',
      'rejected': 'Rechazado'
    };
    return translations[status] || status;
  }
}

module.exports = new ExcelExportService();