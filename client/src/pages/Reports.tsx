import React, { useState, useEffect } from 'react';
import { 
  FileBarChart, 
  Download, 
  Calendar, 
  Filter,
  TrendingUp,
  Clock,
  Users,
  Target,
  BarChart3
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import axios from 'axios';

interface Report {
  id: string;
  analysis_id: string;
  filename: string;
  export_type: string;
  created_at: string;
}

interface ReportStats {
  total_reports: number;
  avg_cycle_time: number;
  total_cycles: number;
  efficiency_rate: number;
  monthly_data: Array<{
    month: string;
    reports: number;
    avg_time: number;
  }>;
  operator_performance: Array<{
    operator: string;
    cycles: number;
    avg_time: number;
    efficiency: number;
  }>;
}

const Reports: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  useEffect(() => {
    fetchReports();
    fetchStats();
  }, [dateRange]);

  const fetchReports = async () => {
    try {
      // Mock data for reports
      const mockReports: Report[] = [
        {
          id: '1',
          analysis_id: 'analysis-1',
          filename: 'analisis_linea_produccion_2025-01-15.xlsx',
          export_type: 'excel',
          created_at: '2025-01-15T10:30:00Z'
        },
        {
          id: '2',
          analysis_id: 'analysis-2',
          filename: 'analisis_ensamblaje_motor_2025-01-14.xlsx',
          export_type: 'excel',
          created_at: '2025-01-14T14:22:00Z'
        },
        {
          id: '3',
          analysis_id: 'analysis-3',
          filename: 'analisis_control_calidad_2025-01-13.xlsx',
          export_type: 'excel',
          created_at: '2025-01-13T09:15:00Z'
        }
      ];
      setReports(mockReports);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const fetchStats = async () => {
    try {
      // Mock statistics data
      const mockStats: ReportStats = {
        total_reports: 24,
        avg_cycle_time: 45.2,
        total_cycles: 1247,
        efficiency_rate: 87.3,
        monthly_data: [
          { month: 'Ene', reports: 8, avg_time: 47.2 },
          { month: 'Feb', reports: 12, avg_time: 45.8 },
          { month: 'Mar', reports: 15, avg_time: 44.1 },
          { month: 'Abr', reports: 18, avg_time: 42.9 },
          { month: 'May', reports: 22, avg_time: 43.7 },
          { month: 'Jun', reports: 24, avg_time: 45.2 }
        ],
        operator_performance: [
          { operator: 'Juan Pérez', cycles: 324, avg_time: 42.1, efficiency: 92.3 },
          { operator: 'María García', cycles: 298, avg_time: 45.8, efficiency: 88.7 },
          { operator: 'Carlos López', cycles: 276, avg_time: 47.2, efficiency: 85.1 },
          { operator: 'Ana Martín', cycles: 349, avg_time: 41.9, efficiency: 94.2 }
        ]
      };
      setStats(mockStats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = async (report: Report) => {
    try {
      // In a real implementation, this would download the actual file
      const link = document.createElement('a');
      link.href = `/results/exports/${report.filename}`;
      link.download = report.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error downloading report:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const COLORS = ['#007AFF', '#34D399', '#FBBF24', '#F87171', '#A78BFA', '#06B6D4'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-neutral-500">Cargando reportes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-400">Reportes y Análisis</h1>
          <p className="text-neutral-500">Visualización de métricas y exportación de datos</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none"
          >
            <option value="7">Últimos 7 días</option>
            <option value="30">Últimos 30 días</option>
            <option value="90">Últimos 90 días</option>
            <option value="365">Último año</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-neutral-900 p-6 rounded-lg hover:border hover:border-neutral-700 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-500 text-sm">Reportes Generados</p>
                <p className="text-2xl font-bold text-neutral-400 mt-1">{stats.total_reports}</p>
                <p className="text-success-500 text-sm mt-1">+12% vs mes anterior</p>
              </div>
              <div className="w-12 h-12 bg-primary-500/10 rounded-lg flex items-center justify-center">
                <FileBarChart className="w-6 h-6 text-primary-500" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-900 p-6 rounded-lg hover:border hover:border-neutral-700 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-500 text-sm">Tiempo Promedio</p>
                <p className="text-2xl font-bold text-neutral-400 mt-1">
                  {formatTime(stats.avg_cycle_time)}
                </p>
                <p className="text-error-500 text-sm mt-1">-2.3s vs objetivo</p>
              </div>
              <div className="w-12 h-12 bg-warning-500/10 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-warning-500" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-900 p-6 rounded-lg hover:border hover:border-neutral-700 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-500 text-sm">Total de Ciclos</p>
                <p className="text-2xl font-bold text-neutral-400 mt-1">{stats.total_cycles}</p>
                <p className="text-success-500 text-sm mt-1">+8% vs promedio</p>
              </div>
              <div className="w-12 h-12 bg-success-500/10 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-success-500" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-900 p-6 rounded-lg hover:border hover:border-neutral-700 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-500 text-sm">Eficiencia</p>
                <p className="text-2xl font-bold text-neutral-400 mt-1">
                  {stats.efficiency_rate.toFixed(1)}%
                </p>
                <p className="text-success-500 text-sm mt-1">+3.2% mejora</p>
              </div>
              <div className="w-12 h-12 bg-error-500/10 rounded-lg flex items-center justify-center">
                <Target className="w-6 h-6 text-error-500" />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        {stats && (
          <div className="bg-neutral-900 p-6 rounded-lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-neutral-400">Tendencia Mensual</h3>
              <TrendingUp className="w-5 h-5 text-neutral-500" />
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.monthly_data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3F3F46" />
                <XAxis dataKey="month" stroke="#A1A1AA" />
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
                  dataKey="avg_time" 
                  stroke="#007AFF" 
                  strokeWidth={3}
                  dot={{ fill: '#007AFF', strokeWidth: 2, r: 4 }}
                  name="Tiempo Promedio (s)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Operator Performance */}
        {stats && (
          <div className="bg-neutral-900 p-6 rounded-lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-neutral-400">Rendimiento por Operador</h3>
              <Users className="w-5 h-5 text-neutral-500" />
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.operator_performance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3F3F46" />
                <XAxis dataKey="operator" stroke="#A1A1AA" angle={-45} textAnchor="end" height={80} />
                <YAxis stroke="#A1A1AA" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#141414', 
                    border: '1px solid #3F3F46',
                    borderRadius: '8px',
                    color: '#E4E4E7'
                  }} 
                />
                <Bar 
                  dataKey="efficiency" 
                  fill="#34D399"
                  name="Eficiencia (%)"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Reports Table */}
      <div className="bg-neutral-900 p-6 rounded-lg">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-neutral-400">Reportes Generados</h3>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Filter className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500" />
              <input
                type="text"
                placeholder="Buscar reportes..."
                className="bg-neutral-800 border border-neutral-700 rounded-lg pl-10 pr-4 py-2 text-neutral-400 focus:border-primary-500 focus:outline-none w-64"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-700">
                <th className="text-left py-3 px-4 font-medium text-neutral-400">Análisis</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-400">Archivo</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-400">Fecha</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-400">Tipo</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-400">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id} className="border-b border-neutral-800 hover:bg-neutral-800/50">
                  <td className="py-4 px-4">
                    <div className="text-neutral-400 font-medium">{report.analysis_id}</div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="text-neutral-400">{report.filename}</div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="text-neutral-500">{formatDate(report.created_at)}</div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="px-2 py-1 bg-primary-500/10 text-primary-500 rounded text-sm">
                      {report.export_type.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <button
                      onClick={() => downloadReport(report)}
                      className="text-primary-500 hover:text-primary-400 flex items-center space-x-1"
                    >
                      <Download className="w-4 h-4" />
                      <span>Descargar</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {reports.length === 0 && (
          <div className="text-center py-12">
            <FileBarChart className="w-12 h-12 text-neutral-600 mx-auto mb-4" />
            <p className="text-neutral-500">No hay reportes generados</p>
            <p className="text-neutral-600 text-sm">Los reportes aparecerán aquí después de completar análisis</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;