const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

/**
 * Servicio principal para análisis de videos industriales
 * Utiliza MediaPipe y algoritmos personalizados para detectar ciclos y calcular tiempo
 */

class VideoAnalysisService {
  constructor() {
    this.db = new Database(path.join(__dirname, '../../data/industrial_cycle.db'));
    this.tempDir = path.join(__dirname, '../../temp');
  }

  /**
   * Analiza un video completo para detectar ciclos repetitivos
   * @param {string} analysisId - ID del análisis
   * @param {string} videoId - ID del video
   * @param {object} config - Configuración del análisis
   */
  async analyzeVideo(analysisId, videoId, config) {
    try {
      console.log(`🔄 Iniciando análisis ${analysisId} para video ${videoId}`);

      // Actualizar estado del análisis
      this.updateAnalysisStatus(analysisId, 'processing', { message: 'Iniciando procesamiento de video' });

      // Obtener información del video
      const video = this.db.prepare('SELECT * FROM videos WHERE id = ?').get(videoId);
      if (!video) {
        throw new Error('Video no encontrado');
      }

      const videoPath = path.join(__dirname, '../../uploads', video.filename);
      
      // Ejecutar script de Python para análisis
      const analysisResult = await this.runPythonAnalysis(videoPath, analysisId, config);
      
      // Procesar resultados
      await this.processAnalysisResults(analysisId, analysisResult);
      
      this.updateAnalysisStatus(analysisId, 'completed', { 
        message: 'Análisis completado exitosamente',
        cycles_detected: analysisResult.cycles.length
      });

      console.log(`✅ Análisis ${analysisId} completado`);
    } catch (error) {
      console.error(`❌ Error en análisis ${analysisId}:`, error);
      this.updateAnalysisStatus(analysisId, 'error', { 
        error: error.message,
        stack: error.stack 
      });
      throw error;
    }
  }

  /**
   * Ejecuta el análisis usando Python y MediaPipe
   */
  async runPythonAnalysis(videoPath, analysisId, config) {
    return new Promise((resolve, reject) => {
      const pythonScript = path.join(__dirname, '../python/analyze_video.py');
      
      const args = [
        pythonScript,
        videoPath,
        analysisId,
        JSON.stringify(config)
      ];

      const python = spawn('python3', args, {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let output = '';
      let error = '';

      python.stdout.on('data', (data) => {
        output += data.toString();
        console.log(`[Python] ${data.toString().trim()}`);
      });

      python.stderr.on('data', (data) => {
        error += data.toString();
        console.error(`[Python Error] ${data.toString().trim()}`);
      });

      python.on('close', (code) => {
        if (code === 0) {
          try {
            const result = JSON.parse(output);
            resolve(result);
          } catch (e) {
            reject(new Error(`Error parseando respuesta de Python: ${e.message}`));
          }
        } else {
          reject(new Error(`Python script failed with code ${code}: ${error}`));
        }
      });

      python.on('error', (error) => {
        reject(new Error(`Error ejecutando Python script: ${error.message}`));
      });
    });
  }

  /**
   * Procesa y guarda los resultados del análisis
   */
  async processAnalysisResults(analysisId, analysisResult) {
    try {
      // Guardar resultados completos en la base de datos
      this.db.prepare(`
        UPDATE analyses
        SET results = ?
        WHERE id = ?
      `).run(JSON.stringify(analysisResult), analysisId);

      // Guardar cada ciclo detectado
      const insertCycle = this.db.prepare(`
        INSERT INTO cycle_detections (id, analysis_id, worker_id, cycle_number, start_time, end_time, duration, confidence)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      analysisResult.cycles.forEach((cycle, index) => {
        insertCycle.run(
          this.generateId(),
          analysisId,
          cycle.worker_id || 1,
          index + 1,
          cycle.start_time,
          cycle.end_time,
          cycle.duration,
          cycle.confidence
        );
      });

      console.log(`📊 Guardados ${analysisResult.cycles.length} ciclos detectados`);
    } catch (error) {
      console.error('Error procesando resultados:', error);
      throw error;
    }
  }

  /**
   * Actualiza el estado del análisis
   */
  updateAnalysisStatus(analysisId, status, data = {}) {
    try {
      this.db.prepare(`
        UPDATE analyses
        SET results = ?
        WHERE id = ?
      `).run(JSON.stringify({ status, ...data }), analysisId);
    } catch (error) {
      console.error('Error actualizando estado:', error);
    }
  }

  /**
   * Genera un ID único
   */
  generateId() {
    return require('uuid').v4();
  }

  /**
   * Valida un ciclo específico
   */
  async validateCycle(cycleId, validatorId) {
    try {
      this.db.prepare(`
        UPDATE cycle_detections
        SET status = 'validated', validated_at = CURRENT_TIMESTAMP, validated_by = ?
        WHERE id = ?
      `).run(validatorId, cycleId);

      return { success: true };
    } catch (error) {
      throw new Error(`Error validando ciclo: ${error.message}`);
    }
  }

  /**
   * Actualiza manualmente un ciclo
   */
  async updateCycle(cycleId, updates) {
    try {
      const { start_time, end_time, duration } = updates;
      
      this.db.prepare(`
        UPDATE cycle_detections
        SET start_time = ?, end_time = ?, duration = ?, status = 'manual'
        WHERE id = ?
      `).run(start_time, end_time, duration, cycleId);

      return { success: true };
    } catch (error) {
      throw new Error(`Error actualizando ciclo: ${error.message}`);
    }
  }

  /**
   * Obtiene estadísticas del análisis
   */
  getAnalysisStats(analysisId) {
    try {
      const stats = this.db.prepare(`
        SELECT 
          COUNT(*) as total_cycles,
          AVG(duration) as avg_duration,
          MIN(duration) as min_duration,
          MAX(duration) as max_duration,
          SUM(CASE WHEN status = 'validated' THEN 1 ELSE 0 END) as validated_cycles,
          AVG(confidence) as avg_confidence
        FROM cycle_detections
        WHERE analysis_id = ?
      `).get(analysisId);

      return {
        ...stats,
        validation_rate: (stats.validated_cycles / stats.total_cycles * 100).toFixed(1)
      };
    } catch (error) {
      throw new Error(`Error obteniendo estadísticas: ${error.message}`);
    }
  }
}

module.exports = new VideoAnalysisService();