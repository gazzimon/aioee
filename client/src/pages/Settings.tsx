import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  Camera, 
  Target, 
  Clock, 
  Users,
  Gauge,
  Monitor,
  Database,
  Bell,
  Shield
} from 'lucide-react';
import toast from 'react-hot-toast';

interface SystemSettings {
  video_processing: {
    max_file_size: number;
    supported_formats: string[];
    default_fps: number;
    frame_skip_default: number;
  };
  analysis: {
    min_cycle_duration: number;
    max_cycle_duration: number;
    confidence_threshold: number;
    precision_level: 'standard' | 'high' | 'ultra';
    num_workers_default: number;
  };
  ui: {
    theme: 'dark' | 'light';
    auto_refresh: boolean;
    refresh_interval: number;
    notifications_enabled: boolean;
  };
  system: {
    max_concurrent_analyses: number;
    temp_cleanup_interval: number;
    database_backup_enabled: boolean;
    log_level: 'error' | 'warn' | 'info' | 'debug';
  };
}

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings>({
    video_processing: {
      max_file_size: 500,
      supported_formats: ['mp4', 'mov', 'avi'],
      default_fps: 30,
      frame_skip_default: 3
    },
    analysis: {
      min_cycle_duration: 2.0,
      max_cycle_duration: 60.0,
      confidence_threshold: 0.7,
      precision_level: 'high',
      num_workers_default: 1
    },
    ui: {
      theme: 'dark',
      auto_refresh: true,
      refresh_interval: 30,
      notifications_enabled: true
    },
    system: {
      max_concurrent_analyses: 3,
      temp_cleanup_interval: 24,
      database_backup_enabled: true,
      log_level: 'info'
    }
  });

  const [activeTab, setActiveTab] = useState('video');
  const [saving, setSaving] = useState(false);

  const tabs = [
    { id: 'video', label: 'Video', icon: Camera },
    { id: 'analysis', label: 'Análisis', icon: Target },
    { id: 'ui', label: 'Interfaz', icon: Monitor },
    { id: 'system', label: 'Sistema', icon: Database }
  ];

  const saveSettings = async () => {
    setSaving(true);
    try {
      // In a real implementation, this would save to the backend
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success('Configuración guardada exitosamente');
    } catch (error) {
      toast.error('Error al guardar la configuración');
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (category: keyof SystemSettings, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
  };

  const updateNestedSetting = (category: keyof SystemSettings, subcategory: string, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [subcategory]: {
          ...(prev[category] as any)[subcategory],
          [key]: value
        }
      }
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-400">Configuración del Sistema</h1>
          <p className="text-neutral-500">Ajustes y parámetros del analizador de ciclos industriales</p>
        </div>
        
        <button
          onClick={saveSettings}
          disabled={saving}
          className="bg-primary-500 hover:bg-primary-400 disabled:bg-neutral-700 disabled:text-neutral-500 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'Guardando...' : 'Guardar Configuración'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1">
          <div className="bg-neutral-900 p-4 rounded-lg space-y-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-all duration-200
                    ${activeTab === tab.id 
                      ? 'bg-primary-500/10 text-primary-400 border-l-2 border-primary-500' 
                      : 'text-neutral-400 hover:bg-neutral-800'
                    }
                  `}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings Content */}
        <div className="lg:col-span-3">
          <div className="bg-neutral-900 p-6 rounded-lg">
            
            {/* Video Processing Settings */}
            {activeTab === 'video' && (
              <div className="space-y-6">
                <div className="flex items-center space-x-2 mb-6">
                  <Camera className="w-6 h-6 text-primary-500" />
                  <h2 className="text-xl font-semibold text-neutral-400">Configuración de Video</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Tamaño máximo de archivo (MB)
                      </label>
                      <input
                        type="number"
                        value={settings.video_processing.max_file_size}
                        onChange={(e) => updateSetting('video_processing', 'max_file_size', parseInt(e.target.value))}
                        min="50"
                        max="2000"
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        FPS por defecto
                      </label>
                      <select
                        value={settings.video_processing.default_fps}
                        onChange={(e) => updateSetting('video_processing', 'default_fps', parseInt(e.target.value))}
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      >
                        <option value={15}>15 FPS</option>
                        <option value={24}>24 FPS</option>
                        <option value={30}>30 FPS</option>
                        <option value={60}>60 FPS</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Frecuencia de procesamiento por defecto
                      </label>
                      <select
                        value={settings.video_processing.frame_skip_default}
                        onChange={(e) => updateSetting('video_processing', 'frame_skip_default', parseInt(e.target.value))}
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      >
                        <option value={1}>Cada frame</option>
                        <option value={2}>Cada 2 frames</option>
                        <option value={3}>Cada 3 frames</option>
                        <option value={5}>Cada 5 frames</option>
                        <option value={10}>Cada 10 frames</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Formatos soportados
                      </label>
                      <div className="space-y-2">
                        {['mp4', 'mov', 'avi', 'mkv'].map((format) => (
                          <label key={format} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={settings.video_processing.supported_formats.includes(format)}
                              onChange={(e) => {
                                const formats = e.target.checked
                                  ? [...settings.video_processing.supported_formats, format]
                                  : settings.video_processing.supported_formats.filter(f => f !== format);
                                updateSetting('video_processing', 'supported_formats', formats);
                              }}
                              className="text-primary-500 focus:ring-primary-500"
                            />
                            <span className="text-neutral-400 capitalize">{format.toUpperCase()}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Analysis Settings */}
            {activeTab === 'analysis' && (
              <div className="space-y-6">
                <div className="flex items-center space-x-2 mb-6">
                  <Target className="w-6 h-6 text-primary-500" />
                  <h2 className="text-xl font-semibold text-neutral-400">Configuración de Análisis</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Duración mínima de ciclo (segundos)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={settings.analysis.min_cycle_duration}
                        onChange={(e) => updateSetting('analysis', 'min_cycle_duration', parseFloat(e.target.value))}
                        min="0.5"
                        max="30"
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Duración máxima de ciclo (segundos)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={settings.analysis.max_cycle_duration}
                        onChange={(e) => updateSetting('analysis', 'max_cycle_duration', parseFloat(e.target.value))}
                        min="5"
                        max="300"
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Umbral de confianza
                      </label>
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.1"
                        value={settings.analysis.confidence_threshold}
                        onChange={(e) => updateSetting('analysis', 'confidence_threshold', parseFloat(e.target.value))}
                        className="w-full"
                      />
                      <div className="text-sm text-neutral-500 mt-1">
                        {(settings.analysis.confidence_threshold * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Nivel de precisión por defecto
                      </label>
                      <select
                        value={settings.analysis.precision_level}
                        onChange={(e) => updateSetting('analysis', 'precision_level', e.target.value)}
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      >
                        <option value="standard">Estándar (±0.1s)</option>
                        <option value="high">Alta (±0.05s)</option>
                        <option value="ultra">Ultra (±0.01s)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Número de trabajadores por defecto
                      </label>
                      <input
                        type="number"
                        value={settings.analysis.num_workers_default}
                        onChange={(e) => updateSetting('analysis', 'num_workers_default', parseInt(e.target.value))}
                        min="1"
                        max="10"
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* UI Settings */}
            {activeTab === 'ui' && (
              <div className="space-y-6">
                <div className="flex items-center space-x-2 mb-6">
                  <Monitor className="w-6 h-6 text-primary-500" />
                  <h2 className="text-xl font-semibold text-neutral-400">Configuración de Interfaz</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Tema
                      </label>
                      <select
                        value={settings.ui.theme}
                        onChange={(e) => updateSetting('ui', 'theme', e.target.value)}
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      >
                        <option value="dark">Oscuro</option>
                        <option value="light">Claro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Intervalo de actualización automática (segundos)
                      </label>
                      <input
                        type="number"
                        value={settings.ui.refresh_interval}
                        onChange={(e) => updateSetting('ui', 'refresh_interval', parseInt(e.target.value))}
                        min="5"
                        max="300"
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-3">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={settings.ui.auto_refresh}
                          onChange={(e) => updateSetting('ui', 'auto_refresh', e.target.checked)}
                          className="text-primary-500 focus:ring-primary-500"
                        />
                        <span className="text-neutral-400">Actualización automática</span>
                      </label>

                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={settings.ui.notifications_enabled}
                          onChange={(e) => updateSetting('ui', 'notifications_enabled', e.target.checked)}
                          className="text-primary-500 focus:ring-primary-500"
                        />
                        <span className="text-neutral-400">Habilitar notificaciones</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* System Settings */}
            {activeTab === 'system' && (
              <div className="space-y-6">
                <div className="flex items-center space-x-2 mb-6">
                  <Database className="w-6 h-6 text-primary-500" />
                  <h2 className="text-xl font-semibold text-neutral-400">Configuración del Sistema</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Máximos análisis concurrentes
                      </label>
                      <input
                        type="number"
                        value={settings.system.max_concurrent_analyses}
                        onChange={(e) => updateSetting('system', 'max_concurrent_analyses', parseInt(e.target.value))}
                        min="1"
                        max="10"
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Intervalo de limpieza temporal (horas)
                      </label>
                      <input
                        type="number"
                        value={settings.system.temp_cleanup_interval}
                        onChange={(e) => updateSetting('system', 'temp_cleanup_interval', parseInt(e.target.value))}
                        min="1"
                        max="168"
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-400 mb-2">
                        Nivel de logs
                      </label>
                      <select
                        value={settings.system.log_level}
                        onChange={(e) => updateSetting('system', 'log_level', e.target.value)}
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
                      >
                        <option value="error">Error</option>
                        <option value="warn">Warning</option>
                        <option value="info">Info</option>
                        <option value="debug">Debug</option>
                      </select>
                    </div>

                    <div className="space-y-3">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={settings.system.database_backup_enabled}
                          onChange={(e) => updateSetting('system', 'database_backup_enabled', e.target.checked)}
                          className="text-primary-500 focus:ring-primary-500"
                        />
                        <span className="text-neutral-400">Backup automático de base de datos</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Status Info */}
      <div className="bg-neutral-900 p-6 rounded-lg">
        <div className="flex items-center space-x-2 mb-4">
          <Shield className="w-5 h-5 text-success-500" />
          <h3 className="text-lg font-semibold text-neutral-400">Estado del Sistema</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center justify-between p-3 bg-neutral-800 rounded-lg">
            <span className="text-neutral-500">Versión</span>
            <span className="text-neutral-400 font-mono">v1.0.0</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-neutral-800 rounded-lg">
            <span className="text-neutral-500">Base de Datos</span>
            <span className="text-success-500">Conectada</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-neutral-800 rounded-lg">
            <span className="text-neutral-500">Procesamiento</span>
            <span className="text-success-500">Activo</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;