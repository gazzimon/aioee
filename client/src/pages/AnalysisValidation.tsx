import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Clock, 
  CheckCircle, 
  XCircle,
  Edit3,
  Save,
  RotateCcw,
  Download,
  Activity
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface Cycle {
  id: string;
  cycle_number: number;
  worker_id: number;
  start_time: number;
  end_time: number;
  duration: number;
  confidence: number;
  status: string;
}

interface Analysis {
  id: string;
  video_id: string;
  original_name: string;
  filename: string;
  status: string;
  created_at: string;
  results: any;
  cycles: Cycle[];
  configuration: {
    min_cycle_duration: number;
    max_cycle_duration: number;
    frame_skip: number;
    num_workers: number;
    precision_level: string;
  };
}

const AnalysisValidation: React.FC = () => {
  const { analysisId } = useParams<{ analysisId: string }>();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCycle, setSelectedCycle] = useState<Cycle | null>(null);
  const [editingCycle, setEditingCycle] = useState<Cycle | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoRef, setVideoRef] = useState<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (analysisId) {
      fetchAnalysis();
    }
  }, [analysisId]);

  const fetchAnalysis = async () => {
    try {
      const response = await axios.get(`/api/analyses/${analysisId}`);
      setAnalysis(response.data);
      if (response.data.cycles.length > 0) {
        setSelectedCycle(response.data.cycles[0]);
      }
    } catch (error) {
      console.error('Error fetching analysis:', error);
      toast.error('Error al cargar el análisis');
    } finally {
      setLoading(false);
    }
  };

  const validateCycle = async (cycleId: string, status: string) => {
    try {
      await axios.post(`/api/cycles/${cycleId}/validate`, {
        status,
        validated_by: 'operator-1' // TODO: Get from auth
      });
      
      // Update local state
      setAnalysis(prev => {
        if (!prev) return null;
        return {
          ...prev,
          cycles: prev.cycles.map(cycle => 
            cycle.id === cycleId ? { ...cycle, status } : cycle
          )
        };
      });
      
      toast.success(`Ciclo ${status === 'validated' ? 'validado' : 'rechazado'}`);
    } catch (error) {
      console.error('Error validating cycle:', error);
      toast.error('Error al validar el ciclo');
    }
  };

  const saveManualAdjustment = async (cycleId: string, startTime: number, endTime: number) => {
    try {
      const duration = endTime - startTime;
      
      await axios.put(`/api/cycles/${cycleId}`, {
        start_time: startTime,
        end_time: endTime,
        duration
      });
      
      // Update local state
      setAnalysis(prev => {
        if (!prev) return null;
        return {
          ...prev,
          cycles: prev.cycles.map(cycle => 
            cycle.id === cycleId 
              ? { ...cycle, start_time: startTime, end_time: endTime, duration, status: 'manual' }
              : cycle
          )
        };
      });
      
      setEditingCycle(null);
      toast.success('Ajuste manual guardado');
    } catch (error) {
      console.error('Error saving manual adjustment:', error);
      toast.error('Error al guardar el ajuste');
    }
  };

  const exportReport = async () => {
    try {
      const response = await axios.post(`/api/reports/export/${analysisId}`);
      if (response.data.success) {
        // Download the file
        const link = document.createElement('a');
        link.href = response.data.download_url;
        link.download = response.data.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        toast.success('Reporte exportado exitosamente');
      }
    } catch (error) {
      console.error('Error exporting report:', error);
      toast.error('Error al exportar el reporte');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'validated': return 'text-success-500 bg-success-500/10';
      case 'detected': return 'text-warning-500 bg-warning-500/10';
      case 'manual': return 'text-primary-500 bg-primary-500/10';
      case 'rejected': return 'text-error-500 bg-error-500/10';
      default: return 'text-neutral-500 bg-neutral-500/10';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'validated': return 'Validado';
      case 'detected': return 'Detectado';
      case 'manual': return 'Manual';
      case 'rejected': return 'Rechazado';
      default: return 'Desconocido';
    }
  };

  const jumpToCycle = (cycle: Cycle) => {
    if (videoRef) {
      videoRef.currentTime = cycle.start_time;
      setCurrentTime(cycle.start_time);
      setSelectedCycle(cycle);
    }
  };

  const handleVideoTimeUpdate = () => {
    if (videoRef) {
      setCurrentTime(videoRef.currentTime);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-neutral-500">Cargando análisis...</p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="text-center py-12">
        <p className="text-neutral-500">Análisis no encontrado</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-400">
            Validación de Análisis
          </h1>
          <p className="text-neutral-500">
            {analysis.original_name} - {analysis.cycles.length} ciclos detectados
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="text-sm text-neutral-500">
            {analysis.cycles.filter(c => c.status === 'validated').length} / {analysis.cycles.length} validados
          </div>
          <button
            onClick={exportReport}
            className="bg-success-500 hover:bg-success-400 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Exportar Excel</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Player */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-neutral-900 p-6 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-neutral-400">Reproductor de Video</h3>
              <div className="text-sm text-neutral-500">
                {formatTime(currentTime)}
              </div>
            </div>
            
            <video
              ref={setVideoRef}
              src={`/uploads/${analysis.filename}`}
              className="w-full rounded-lg bg-black"
              onTimeUpdate={handleVideoTimeUpdate}
              controls
              style={{ maxHeight: '400px' }}
            />
            
            {/* Timeline */}
            <div className="mt-4 p-4 bg-neutral-800 rounded-lg">
              <div className="relative h-16">
                {/* Main timeline */}
                <div className="absolute inset-0 bg-neutral-700 rounded"></div>
                
                {/* Cycle markers */}
                {analysis.cycles.map((cycle, index) => (
                  <div
                    key={cycle.id}
                    className={`
                      absolute top-1 bottom-1 rounded cursor-pointer transition-all duration-200
                      ${cycle.id === selectedCycle?.id 
                        ? 'bg-primary-500 ring-2 ring-primary-400' 
                        : cycle.status === 'validated' 
                          ? 'bg-success-500 hover:bg-success-400' 
                          : cycle.status === 'detected'
                            ? 'bg-warning-500 hover:bg-warning-400'
                            : 'bg-error-500 hover:bg-error-400'
                      }
                    `}
                    style={{
                      left: `${(cycle.start_time / (analysis.results?.video_info?.duration || 1)) * 100}%`,
                      width: `${((cycle.end_time - cycle.start_time) / (analysis.results?.video_info?.duration || 1)) * 100}%`
                    }}
                    onClick={() => jumpToCycle(cycle)}
                    title={`Ciclo ${index + 1}: ${formatTime(cycle.duration)} (${getStatusText(cycle.status)})`}
                  />
                ))}
                
                {/* Current time indicator */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-primary-400 z-10"
                  style={{
                    left: `${(currentTime / (analysis.results?.video_info?.duration || 1)) * 100}%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Selected Cycle Details */}
          {selectedCycle && (
            <div className="bg-neutral-900 p-6 rounded-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-400">
                  Ciclo #{selectedCycle.cycle_number}
                </h3>
                <div className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedCycle.status)}`}>
                  {getStatusText(selectedCycle.status)}
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <p className="text-sm text-neutral-500">Inicio</p>
                  <p className="text-lg font-mono text-neutral-400">{formatTime(selectedCycle.start_time)}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-neutral-500">Fin</p>
                  <p className="text-lg font-mono text-neutral-400">{formatTime(selectedCycle.end_time)}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-neutral-500">Duración</p>
                  <p className="text-lg font-mono text-neutral-400">{formatTime(selectedCycle.duration)}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-neutral-500">Confianza</p>
                  <p className="text-lg font-mono text-neutral-400">{(selectedCycle.confidence * 100).toFixed(1)}%</p>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => validateCycle(selectedCycle.id, 'validated')}
                  disabled={selectedCycle.status === 'validated'}
                  className="flex-1 bg-success-500 hover:bg-success-400 disabled:bg-neutral-700 disabled:text-neutral-500 text-white py-2 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center space-x-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Validar</span>
                </button>
                
                <button
                  onClick={() => setEditingCycle(selectedCycle)}
                  className="flex-1 bg-primary-500 hover:bg-primary-400 text-white py-2 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center space-x-2"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Editar</span>
                </button>
                
                <button
                  onClick={() => validateCycle(selectedCycle.id, 'rejected')}
                  disabled={selectedCycle.status === 'rejected'}
                  className="flex-1 bg-error-500 hover:bg-error-400 disabled:bg-neutral-700 disabled:text-neutral-500 text-white py-2 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center space-x-2"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Rechazar</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Cycles List */}
        <div className="space-y-6">
          <div className="bg-neutral-900 p-6 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-neutral-400">Lista de Ciclos</h3>
              <Activity className="w-5 h-5 text-neutral-500" />
            </div>
            
            <div className="space-y-3">
              {analysis.cycles.map((cycle) => (
                <div
                  key={cycle.id}
                  className={`
                    p-4 rounded-lg cursor-pointer transition-all duration-200 border
                    ${cycle.id === selectedCycle?.id 
                      ? 'border-primary-500 bg-primary-500/10' 
                      : 'border-neutral-700 bg-neutral-800/50 hover:bg-neutral-800'
                    }
                  `}
                  onClick={() => setSelectedCycle(cycle)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-neutral-400">
                      Ciclo #{cycle.cycle_number}
                    </span>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(cycle.status)}`}>
                      {getStatusText(cycle.status)}
                    </div>
                  </div>
                  
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Duración:</span>
                      <span className="text-neutral-400 font-mono">{formatTime(cycle.duration)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Confianza:</span>
                      <span className="text-neutral-400">{(cycle.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                  
                  <div className="mt-3 flex items-center space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        jumpToCycle(cycle);
                      }}
                      className="text-primary-500 hover:text-primary-400 text-xs"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCycle(cycle);
                      }}
                      className="text-neutral-500 hover:text-neutral-400 text-xs"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Statistics */}
          <div className="bg-neutral-900 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-neutral-400 mb-4">Estadísticas</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-neutral-500">Total ciclos:</span>
                <span className="text-neutral-400">{analysis.cycles.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Validados:</span>
                <span className="text-success-500">
                  {analysis.cycles.filter(c => c.status === 'validated').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Pendientes:</span>
                <span className="text-warning-500">
                  {analysis.cycles.filter(c => c.status === 'detected').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Duración promedio:</span>
                <span className="text-neutral-400 font-mono">
                  {formatTime(
                    analysis.cycles.reduce((sum, c) => sum + c.duration, 0) / analysis.cycles.length
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Edit Modal */}
      {editingCycle && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-neutral-900 p-6 rounded-lg w-full max-w-md">
            <h3 className="text-lg font-semibold text-neutral-400 mb-4">
              Editar Ciclo #{editingCycle.cycle_number}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-neutral-500 mb-2">Tiempo Inicio (segundos)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingCycle.start_time}
                  onChange={(e) => setEditingCycle(prev => prev ? {
                    ...prev,
                    start_time: parseFloat(e.target.value) || 0
                  } : null)}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                />
              </div>
              
              <div>
                <label className="block text-sm text-neutral-500 mb-2">Tiempo Fin (segundos)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingCycle.end_time}
                  onChange={(e) => setEditingCycle(prev => prev ? {
                    ...prev,
                    end_time: parseFloat(e.target.value) || 0
                  } : null)}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                />
              </div>
              
              <div>
                <label className="block text-sm text-neutral-500 mb-2">Duración Calculada</label>
                <div className="bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400">
                  {formatTime(editingCycle.end_time - editingCycle.start_time)}
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4 mt-6">
              <button
                onClick={() => saveManualAdjustment(
                  editingCycle.id,
                  editingCycle.start_time,
                  editingCycle.end_time
                )}
                className="flex-1 bg-primary-500 hover:bg-primary-400 text-white py-2 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>Guardar</span>
              </button>
              
              <button
                onClick={() => setEditingCycle(null)}
                className="flex-1 bg-neutral-700 hover:bg-neutral-600 text-neutral-300 py-2 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center space-x-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Cancelar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisValidation;