import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  FileVideo, 
  Settings, 
  Play, 
  Clock,
  Users,
  Gauge,
  CheckCircle
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface VideoUpload {
  file: File;
  preview: string;
  duration?: number;
  resolution?: string;
}

interface AnalysisConfig {
  min_cycle_duration: number;
  max_cycle_duration: number;
  frame_skip: number;
  num_workers: number;
  precision_level: 'standard' | 'high' | 'ultra';
}

const UploadVideo: React.FC = () => {
  const navigate = useNavigate();
  const [video, setVideo] = useState<VideoUpload | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [config, setConfig] = useState<AnalysisConfig>({
    min_cycle_duration: 2.0,
    max_cycle_duration: 60.0,
    frame_skip: 3,
    num_workers: 1,
    precision_level: 'high'
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const videoUrl = URL.createObjectURL(file);
      setVideo({
        file,
        preview: videoUrl
      });
      
      // Obtener metadatos del video
      const video = document.createElement('video');
      video.onloadedmetadata = () => {
        setVideo(prev => prev ? {
          ...prev,
          duration: video.duration,
          resolution: `${video.videoWidth}x${video.videoHeight}`
        } : null);
      };
      video.src = videoUrl;
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.mov', '.avi']
    },
    maxFiles: 1,
    maxSize: 500 * 1024 * 1024 // 500MB
  });

  const uploadVideo = async () => {
    if (!video) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('video', video.file);

      const response = await axios.post('/api/videos/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / (progressEvent.total || 1)
          );
          setUploadProgress(percentCompleted);
        }
      });

      if (response.data.success) {
        toast.success('Video subido exitosamente');
        startAnalysis(response.data.video_id);
      }
    } catch (error) {
      console.error('Error uploading video:', error);
      toast.error('Error al subir el video');
    } finally {
      setUploading(false);
    }
  };

  const startAnalysis = async (videoId: string) => {
    setProcessing(true);

    try {
      const response = await axios.post('/api/analyses/start', {
        video_id: videoId,
        start_point_id: null, // Se definirá automáticamente
        configuration: config
      });

      if (response.data.success) {
        setAnalysisId(response.data.analysis_id);
        toast.success('Análisis iniciado exitosamente');
        
        // Redirect to validation page after a delay
        setTimeout(() => {
          navigate(`/analysis/${response.data.analysis_id}`);
        }, 2000);
      }
    } catch (error) {
      console.error('Error starting analysis:', error);
      toast.error('Error al iniciar el análisis');
      setProcessing(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPrecisionLabel = (level: string) => {
    switch (level) {
      case 'standard': return 'Estándar (±0.1s)';
      case 'high': return 'Alta (±0.05s)';
      case 'ultra': return 'Ultra (±0.01s)';
      default: return 'Estándar';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-neutral-400">Subir y Analizar Video</h1>
        <p className="text-neutral-500">Sube un video MP4 para análisis automático de tiempo ciclo</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Upload */}
        <div className="lg:col-span-2 space-y-6">
          {/* Drop Zone */}
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all duration-200
              ${isDragActive 
                ? 'border-primary-500 bg-primary-500/10' 
                : 'border-neutral-700 hover:border-neutral-600 hover:bg-neutral-800/50'
              }
            `}
          >
            <input {...getInputProps()} />
            <div className="space-y-4">
              <div className="w-16 h-16 mx-auto bg-neutral-800 rounded-full flex items-center justify-center">
                <Upload className="w-8 h-8 text-neutral-500" />
              </div>
              
              {isDragActive ? (
                <div>
                  <p className="text-lg font-medium text-primary-500">
                    Suelta el video aquí...
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-lg font-medium text-neutral-400">
                    Arrastra un video aquí o haz clic para seleccionar
                  </p>
                  <p className="text-sm text-neutral-500 mt-2">
                    Formatos soportados: MP4, MOV, AVI (máx. 500MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Video Preview */}
          {video && (
            <div className="bg-neutral-900 p-6 rounded-lg">
              <h3 className="text-lg font-semibold text-neutral-400 mb-4">Video Seleccionado</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Video Player */}
                <div className="space-y-4">
                  <video
                    src={video.preview}
                    controls
                    className="w-full rounded-lg bg-black"
                    style={{ maxHeight: '300px' }}
                  />
                  
                  <div className="flex items-center space-x-2">
                    <FileVideo className="w-5 h-5 text-neutral-500" />
                    <span className="text-sm text-neutral-500">{video.file.name}</span>
                  </div>
                </div>

                {/* Video Info */}
                <div className="space-y-4">
                  <h4 className="font-medium text-neutral-400">Información del Video</h4>
                  
                  <div className="space-y-3">
                    {video.duration && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-neutral-500">Duración:</span>
                        <span className="text-sm text-neutral-400">{formatDuration(video.duration)}</span>
                      </div>
                    )}
                    
                    {video.resolution && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-neutral-500">Resolución:</span>
                        <span className="text-sm text-neutral-400">{video.resolution}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-neutral-500">Tamaño:</span>
                      <span className="text-sm text-neutral-400">
                        {(video.file.size / (1024 * 1024)).toFixed(1)} MB
                      </span>
                    </div>
                  </div>

                  {/* Upload Progress */}
                  {uploading && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-neutral-500">Subiendo...</span>
                        <span className="text-neutral-400">{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-neutral-700 rounded-full h-2">
                        <div 
                          className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Process Status */}
                  {processing && (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-sm text-primary-500">Procesando video...</span>
                      </div>
                      <p className="text-xs text-neutral-500">
                        El análisis puede tomar varios minutos dependiendo de la duración del video
                      </p>
                    </div>
                  )}

                  {/* Action Button */}
                  {!uploading && !processing && (
                    <button
                      onClick={uploadVideo}
                      className="w-full bg-primary-500 hover:bg-primary-400 text-white py-3 px-4 rounded-lg font-medium transition-all duration-250 hover:transform hover:-translate-y-0.5 flex items-center justify-center space-x-2"
                    >
                      <Play className="w-5 h-5" />
                      <span>Iniciar Análisis</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Configuration Panel */}
        <div className="space-y-6">
          <div className="bg-neutral-900 p-6 rounded-lg">
            <div className="flex items-center space-x-2 mb-4">
              <Settings className="w-5 h-5 text-neutral-400" />
              <h3 className="text-lg font-semibold text-neutral-400">Configuración de Análisis</h3>
            </div>

            <div className="space-y-6">
              {/* Cycle Duration Range */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-neutral-400">
                  Duración de Ciclo (segundos)
                </label>
                <div className="space-y-2">
                  <div>
                    <label className="text-xs text-neutral-500">Mínimo</label>
                    <input
                      type="number"
                      value={config.min_cycle_duration}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        min_cycle_duration: parseFloat(e.target.value) || 2.0
                      }))}
                      min="0.5"
                      max="30"
                      step="0.5"
                      className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-neutral-500">Máximo</label>
                    <input
                      type="number"
                      value={config.max_cycle_duration}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        max_cycle_duration: parseFloat(e.target.value) || 60.0
                      }))}
                      min="5"
                      max="300"
                      step="5"
                      className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Frame Skip */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-neutral-400">
                  Frecuencia de Procesamiento
                </label>
                <select
                  value={config.frame_skip}
                  onChange={(e) => setConfig(prev => ({
                    ...prev,
                    frame_skip: parseInt(e.target.value)
                  }))}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                >
                  <option value={1}>Cada frame (máxima precisión)</option>
                  <option value={3}>Cada 3 frames (equilibrado)</option>
                  <option value={5}>Cada 5 frames (rápido)</option>
                  <option value={10}>Cada 10 frames (ultra rápido)</option>
                </select>
                <p className="text-xs text-neutral-500">
                  Procesar cada N frames para optimizar velocidad
                </p>
              </div>

              {/* Number of Workers */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-neutral-400">
                  Número de Trabajadores
                </label>
                <input
                  type="number"
                  value={config.num_workers}
                  onChange={(e) => setConfig(prev => ({
                    ...prev,
                    num_workers: parseInt(e.target.value) || 1
                  }))}
                  min="1"
                  max="10"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                />
                <p className="text-xs text-neutral-500">
                  Número máximo de trabajadores a detectar
                </p>
              </div>

              {/* Precision Level */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-neutral-400">
                  Nivel de Precisión
                </label>
                <div className="space-y-2">
                  {[
                    { value: 'standard', label: 'Estándar', desc: '±0.1s, rápido' },
                    { value: 'high', label: 'Alta', desc: '±0.05s, equilibrado' },
                    { value: 'ultra', label: 'Ultra', desc: '±0.01s, detallado' }
                  ].map((level) => (
                    <label key={level.value} className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="precision"
                        value={level.value}
                        checked={config.precision_level === level.value}
                        onChange={(e) => setConfig(prev => ({
                          ...prev,
                          precision_level: e.target.value as any
                        }))}
                        className="text-primary-500 focus:ring-primary-500"
                      />
                      <div>
                        <div className="text-sm text-neutral-400">{level.label}</div>
                        <div className="text-xs text-neutral-500">{level.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Info Panel */}
          <div className="bg-neutral-900 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-neutral-400 mb-4">Información del Proceso</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-neutral-500" />
                <span className="text-neutral-500">Tiempo estimado: 2-5 minutos</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-neutral-500" />
                <span className="text-neutral-500">Análisis de pose corporal</span>
              </div>
              <div className="flex items-center space-x-2">
                <Gauge className="w-4 h-4 text-neutral-500" />
                <span className="text-neutral-500">Detección automática de ciclos</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-neutral-500" />
                <span className="text-neutral-500">Validación manual requerida</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadVideo;