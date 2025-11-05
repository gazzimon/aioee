import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Upload, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  FileText,
  Activity,
  AlertCircle,
  Play
} from 'lucide-react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardStats {
  total_videos: { count: number };
  total_analyses: { count: number };
  validated_analyses: { count: number };
  total_cycles: { count: number };
  avg_cycle_time: { avg: number };
  recent_analyses: Array<{
    id: string;
    original_name: string;
    created_at: string;
    status: string;
  }>;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/api/dashboard');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-success-500';
      case 'processing': return 'text-warning-500';
      case 'error': return 'text-error-500';
      default: return 'text-neutral-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'processing': return <Clock className="w-4 h-4 animate-spin" />;
      case 'error': return <AlertCircle className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  // Datos de ejemplo para el gráfico
  const chartData = [
    { name: 'Ene', cycles: 24, avgTime: 45 },
    { name: 'Feb', cycles: 31, avgTime: 42 },
    { name: 'Mar', cycles: 28, avgTime: 47 },
    { name: 'Abr', cycles: 35, avgTime: 41 },
    { name: 'May', cycles: 33, avgTime: 44 },
    { name: 'Jun', cycles: 29, avgTime: 46 },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-neutral-900 p-6 rounded-lg animate-pulse">
              <div className="h-4 bg-neutral-700 rounded w-3/4 mb-2"></div>
              <div className="h-8 bg-neutral-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-400">Dashboard</h1>
          <p className="text-neutral-500">Resumen de análisis y métricas principales</p>
        </div>
        <Link
          to="/upload"
          className="bg-primary-500 hover:bg-primary-400 text-white px-6 py-3 rounded-lg font-medium transition-all duration-250 hover:transform hover:-translate-y-0.5 flex items-center space-x-2"
        >
          <Upload className="w-5 h-5" />
          <span>Subir Nuevo Video</span>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-neutral-900 p-6 rounded-lg hover:border hover:border-neutral-700 transition-all duration-300 hover:scale-105">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-neutral-500 text-sm">Videos Procesados</p>
              <p className="text-2xl font-bold text-neutral-400 mt-1">
                {stats?.total_videos.count || 0}
              </p>
              <p className="text-success-500 text-sm mt-1">
                +12% vs mes anterior
              </p>
            </div>
            <div className="w-12 h-12 bg-primary-500/10 rounded-lg flex items-center justify-center">
              <Upload className="w-6 h-6 text-primary-500" />
            </div>
          </div>
        </div>

        <div className="bg-neutral-900 p-6 rounded-lg hover:border hover:border-neutral-700 transition-all duration-300 hover:scale-105">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-neutral-500 text-sm">Análisis Completados</p>
              <p className="text-2xl font-bold text-neutral-400 mt-1">
                {stats?.total_analyses.count || 0}
              </p>
              <p className="text-success-500 text-sm mt-1">
                +8% eficiencia
              </p>
            </div>
            <div className="w-12 h-12 bg-success-500/10 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-success-500" />
            </div>
          </div>
        </div>

        <div className="bg-neutral-900 p-6 rounded-lg hover:border hover:border-neutral-700 transition-all duration-300 hover:scale-105">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-neutral-500 text-sm">Ciclos Detectados</p>
              <p className="text-2xl font-bold text-neutral-400 mt-1">
                {stats?.total_cycles.count || 0}
              </p>
              <p className="text-warning-500 text-sm mt-1">
                +5% vs promedio
              </p>
            </div>
            <div className="w-12 h-12 bg-warning-500/10 rounded-lg flex items-center justify-center">
              <Activity className="w-6 h-6 text-warning-500" />
            </div>
          </div>
        </div>

        <div className="bg-neutral-900 p-6 rounded-lg hover:border hover:border-neutral-700 transition-all duration-300 hover:scale-105">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-neutral-500 text-sm">Tiempo Promedio</p>
              <p className="text-2xl font-bold text-neutral-400 mt-1">
                {formatTime(stats?.avg_cycle_time.avg || 0)}
              </p>
              <p className="text-error-500 text-sm mt-1">
                -2% vs objetivo
              </p>
            </div>
            <div className="w-12 h-12 bg-error-500/10 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-error-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-neutral-900 p-6 rounded-lg">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-neutral-400">Tendencia de Ciclos</h3>
            <div className="flex items-center space-x-4 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-primary-500 rounded-full"></div>
                <span className="text-neutral-500">Ciclos por mes</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-warning-500 rounded-full"></div>
                <span className="text-neutral-500">Tiempo promedio (s)</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#3F3F46" />
              <XAxis dataKey="name" stroke="#A1A1AA" />
              <YAxis stroke="#A1A1AA" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#141414', 
                  border: '1px solid #3F3F46',
                  borderRadius: '8px',
                  color: '#E4E4E7'
                }} 
              />
              <Line 
                type="monotone" 
                dataKey="cycles" 
                stroke="#007AFF" 
                strokeWidth={2}
                dot={{ fill: '#007AFF', strokeWidth: 2, r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="avgTime" 
                stroke="#FBBF24" 
                strokeWidth={2}
                dot={{ fill: '#FBBF24', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Analyses */}
        <div className="bg-neutral-900 p-6 rounded-lg">
          <h3 className="text-lg font-semibold text-neutral-400 mb-6">Análisis Recientes</h3>
          <div className="space-y-4">
            {stats?.recent_analyses.slice(0, 5).map((analysis) => (
              <div 
                key={analysis.id} 
                className="flex items-center justify-between p-4 bg-neutral-800/50 rounded-lg hover:bg-neutral-800 transition-colors duration-200"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-400 truncate">
                    {analysis.original_name}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {new Date(analysis.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`text-sm ${getStatusColor(analysis.status)}`}>
                    {getStatusIcon(analysis.status)}
                  </span>
                  {analysis.status === 'completed' && (
                    <Link
                      to={`/analysis/${analysis.id}`}
                      className="text-primary-500 hover:text-primary-400"
                    >
                      <Play className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-neutral-900 p-6 rounded-lg">
        <h3 className="text-lg font-semibold text-neutral-400 mb-6">Acciones Rápidas</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/upload"
            className="flex items-center space-x-4 p-4 bg-neutral-800/50 rounded-lg hover:bg-neutral-800 transition-all duration-200 hover:scale-105"
          >
            <div className="w-12 h-12 bg-primary-500/10 rounded-lg flex items-center justify-center">
              <Upload className="w-6 h-6 text-primary-500" />
            </div>
            <div>
              <h4 className="font-medium text-neutral-400">Subir Video</h4>
              <p className="text-sm text-neutral-500">Procesar nuevo video</p>
            </div>
          </Link>

          <Link
            to="/reports"
            className="flex items-center space-x-4 p-4 bg-neutral-800/50 rounded-lg hover:bg-neutral-800 transition-all duration-200 hover:scale-105"
          >
            <div className="w-12 h-12 bg-warning-500/10 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-warning-500" />
            </div>
            <div>
              <h4 className="font-medium text-neutral-400">Ver Reportes</h4>
              <p className="text-sm text-neutral-500">Análisis y estadísticas</p>
            </div>
          </Link>

          <Link
            to="/settings"
            className="flex items-center space-x-4 p-4 bg-neutral-800/50 rounded-lg hover:bg-neutral-800 transition-all duration-200 hover:scale-105"
          >
            <div className="w-12 h-12 bg-success-500/10 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-success-500" />
            </div>
            <div>
              <h4 className="font-medium text-neutral-400">Optimizar</h4>
              <p className="text-sm text-neutral-500">Ajustar configuración</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;