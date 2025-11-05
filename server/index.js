const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const Database = require('better-sqlite3');
const { analyzeVideo } = require('./services/videoAnalysis');
const { exportToExcel } = require('./services/excelExport');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/results', express.static(path.join(__dirname, '../results')));

// Create necessary directories
const directories = [
  'uploads',
  'results',
  'temp',
  'exports'
];

directories.forEach(dir => {
  const fullPath = path.join(__dirname, `../${dir}`);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
});

// Configure multer for video uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}_${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/') && 
        (file.originalname.toLowerCase().endsWith('.mp4') || 
         file.originalname.toLowerCase().endsWith('.mov') ||
         file.originalname.toLowerCase().endsWith('.avi'))) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de video (MP4, MOV, AVI)'), false);
    }
  }
});

// Initialize database
const db = new Database(path.join(__dirname, '../data/industrial_cycle.db'));
db.pragma('journal_mode = WAL');

// Create tables
const createTables = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      duration REAL,
      resolution TEXT,
      fps REAL,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'pending',
      metadata TEXT
    );

    CREATE TABLE IF NOT EXISTS analyses (
      id TEXT PRIMARY KEY,
      video_id TEXT NOT NULL,
      start_point_id TEXT,
      configuration TEXT,
      results TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      validated_at DATETIME,
      validated_by TEXT,
      FOREIGN KEY (video_id) REFERENCES videos (id)
    );

    CREATE TABLE IF NOT EXISTS cycle_detections (
      id TEXT PRIMARY KEY,
      analysis_id TEXT NOT NULL,
      worker_id INTEGER,
      cycle_number INTEGER,
      start_time REAL,
      end_time REAL,
      duration REAL,
      confidence REAL,
      status TEXT DEFAULT 'detected',
      FOREIGN KEY (analysis_id) REFERENCES analyses (id)
    );

    CREATE TABLE IF NOT EXISTS operators (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      role TEXT DEFAULT 'operator',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      analysis_id TEXT NOT NULL,
      filename TEXT,
      export_type TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (analysis_id) REFERENCES analyses (id)
    );
  `);
};

createTables();

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Upload video
app.post('/api/videos/upload', upload.single('video'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se proporcionó archivo de video' });
    }

    const videoId = uuidv4();
    const { filename, originalname, size } = req.file;
    
    // Insert video record
    db.prepare(`
      INSERT INTO videos (id, filename, original_name, metadata)
      VALUES (?, ?, ?, ?)
    `).run(videoId, filename, originalname, JSON.stringify({
      size,
      uploaded_at: new Date().toISOString()
    }));

    res.json({
      success: true,
      video_id: videoId,
      filename: originalname,
      upload_path: `/uploads/${filename}`
    });
  } catch (error) {
    console.error('Error uploading video:', error);
    res.status(500).json({ error: 'Error al subir el video' });
  }
});

// Get video info
app.get('/api/videos/:videoId', (req, res) => {
  try {
    const { videoId } = req.params;
    const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video no encontrado' });
    }

    res.json({
      ...video,
      metadata: JSON.parse(video.metadata || '{}')
    });
  } catch (error) {
    console.error('Error getting video info:', error);
    res.status(500).json({ error: 'Error al obtener información del video' });
  }
});

// Start analysis
app.post('/api/analyses/start', async (req, res) => {
  try {
    const { video_id, start_point_id, configuration } = req.body;
    
    // Validate video exists
    const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(video_id);
    if (!video) {
      return res.status(404).json({ error: 'Video no encontrado' });
    }

    // Create analysis record
    const analysisId = uuidv4();
    db.prepare(`
      INSERT INTO analyses (id, video_id, start_point_id, configuration)
      VALUES (?, ?, ?, ?)
    `).run(analysisId, video_id, start_point_id, JSON.stringify(configuration));

    // Start analysis in background
    analyzeVideo(analysisId, video_id, configuration)
      .catch(error => {
        console.error('Analysis failed:', error);
        db.prepare('UPDATE analyses SET results = ? WHERE id = ?')
          .run(JSON.stringify({ error: error.message }), analysisId);
      });

    res.json({
      success: true,
      analysis_id: analysisId,
      status: 'processing'
    });
  } catch (error) {
    console.error('Error starting analysis:', error);
    res.status(500).json({ error: 'Error al iniciar el análisis' });
  }
});

// Get analysis results
app.get('/api/analyses/:analysisId', (req, res) => {
  try {
    const { analysisId } = req.params;
    
    const analysis = db.prepare(`
      SELECT a.*, v.original_name, v.filename
      FROM analyses a
      JOIN videos v ON a.video_id = v.id
      WHERE a.id = ?
    `).get(analysisId);
    
    if (!analysis) {
      return res.status(404).json({ error: 'Análisis no encontrado' });
    }

    const cycles = db.prepare(`
      SELECT * FROM cycle_detections
      WHERE analysis_id = ?
      ORDER BY cycle_number
    `).all(analysisId);

    res.json({
      ...analysis,
      configuration: JSON.parse(analysis.configuration || '{}'),
      results: JSON.parse(analysis.results || '{}'),
      cycles
    });
  } catch (error) {
    console.error('Error getting analysis:', error);
    res.status(500).json({ error: 'Error al obtener el análisis' });
  }
});

// Validate cycle
app.post('/api/cycles/:cycleId/validate', (req, res) => {
  try {
    const { cycleId } = req.params;
    const { status, validated_by } = req.body;
    
    db.prepare(`
      UPDATE cycle_detections
      SET status = ?
      WHERE id = ?
    `).run(status, cycleId);

    // If all cycles validated, update analysis
    const cycle = db.prepare('SELECT * FROM cycle_detections WHERE id = ?').get(cycleId);
    if (cycle) {
      const unvalidatedCycles = db.prepare(`
        SELECT COUNT(*) as count
        FROM cycle_detections
        WHERE analysis_id = ? AND status != 'validated'
      `).get(cycle.analysis_id);
      
      if (unvalidatedCycles.count === 0) {
        db.prepare(`
          UPDATE analyses
          SET validated_at = CURRENT_TIMESTAMP, validated_by = ?
          WHERE id = ?
        `).run(validated_by, cycle.analysis_id);
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error validating cycle:', error);
    res.status(500).json({ error: 'Error al validar el ciclo' });
  }
});

// Update cycle times (manual adjustment)
app.put('/api/cycles/:cycleId', (req, res) => {
  try {
    const { cycleId } = req.params;
    const { start_time, end_time, duration } = req.body;
    
    db.prepare(`
      UPDATE cycle_detections
      SET start_time = ?, end_time = ?, duration = ?
      WHERE id = ?
    `).run(start_time, end_time, duration, cycleId);

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating cycle:', error);
    res.status(500).json({ error: 'Error al actualizar el ciclo' });
  }
});

// Export to Excel
app.post('/api/reports/export/:analysisId', async (req, res) => {
  try {
    const { analysisId } = req.params;
    
    const analysis = db.prepare(`
      SELECT a.*, v.original_name
      FROM analyses a
      JOIN videos v ON a.video_id = v.id
      WHERE a.id = ?
    `).get(analysisId);
    
    if (!analysis) {
      return res.status(404).json({ error: 'Análisis no encontrado' });
    }

    const cycles = db.prepare(`
      SELECT * FROM cycle_detections
      WHERE analysis_id = ?
      ORDER BY cycle_number
    `).all(analysisId);

    const filename = await exportToExcel(analysis, cycles);
    
    // Save report record
    const reportId = uuidv4();
    db.prepare(`
      INSERT INTO reports (id, analysis_id, filename, export_type)
      VALUES (?, ?, ?, ?)
    `).run(reportId, analysisId, filename, 'excel');

    res.json({
      success: true,
      download_url: `/results/exports/${filename}`,
      report_id: reportId
    });
  } catch (error) {
    console.error('Error exporting report:', error);
    res.status(500).json({ error: 'Error al exportar el reporte' });
  }
});

// Get dashboard data
app.get('/api/dashboard', (req, res) => {
  try {
    const stats = {
      total_videos: db.prepare('SELECT COUNT(*) as count FROM videos').get(),
      total_analyses: db.prepare('SELECT COUNT(*) as count FROM analyses').get(),
      validated_analyses: db.prepare('SELECT COUNT(*) as count FROM analyses WHERE validated_at IS NOT NULL').get(),
      total_cycles: db.prepare('SELECT COUNT(*) as count FROM cycle_detections').get(),
      avg_cycle_time: db.prepare('SELECT AVG(duration) as avg FROM cycle_detections WHERE duration IS NOT NULL').get()
    };

    const recentAnalyses = db.prepare(`
      SELECT a.id, v.original_name, a.created_at, a.status
      FROM analyses a
      JOIN videos v ON a.video_id = v.id
      ORDER BY a.created_at DESC
      LIMIT 10
    `).all();

    res.json({
      ...stats,
      recent_analyses: recentAnalyses
    });
  } catch (error) {
    console.error('Error getting dashboard data:', error);
    res.status(500).json({ error: 'Error al obtener datos del dashboard' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
  console.log(`📹 API de análisis industrial lista`);
});

module.exports = app;