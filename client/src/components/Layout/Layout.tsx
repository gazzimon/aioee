import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home, 
  Upload, 
  CheckCircle, 
  FileBarChart, 
  Settings,
  Activity
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();

  const navigationItems = [
    {
      name: 'Dashboard',
      href: '/',
      icon: Home,
      current: location.pathname === '/'
    },
    {
      name: 'Subir Video',
      href: '/upload',
      icon: Upload,
      current: location.pathname === '/upload'
    },
    {
      name: 'Validación',
      href: '/analysis',
      icon: CheckCircle,
      current: location.pathname.startsWith('/analysis')
    },
    {
      name: 'Reportes',
      href: '/reports',
      icon: FileBarChart,
      current: location.pathname === '/reports'
    },
    {
      name: 'Configuración',
      href: '/settings',
      icon: Settings,
      current: location.pathname === '/settings'
    }
  ];

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="w-[280px] bg-neutral-900 flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-neutral-700">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-500 rounded-lg flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-400">
                Cycle Analyzer
              </h1>
              <p className="text-xs text-neutral-500">
                Industrial v1.0
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`
                  flex items-center px-4 py-3 text-sm font-medium rounded-lg
                  transition-all duration-200 ease-out
                  ${item.current 
                    ? 'bg-primary-500/10 border-l-2 border-primary-500 text-neutral-400' 
                    : 'hover:bg-neutral-800/50 hover:text-neutral-400'
                  }
                `}
              >
                <Icon className="w-5 h-5 mr-3" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-700">
          <div className="text-xs text-neutral-500 text-center">
            <p>Industrial Cycle Analyzer</p>
            <p className="mt-1">Powered by MiniMax AI</p>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-neutral-900 border-b border-neutral-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-neutral-400">
                Análisis de Tiempo Ciclo Industrial
              </h2>
              <p className="text-sm text-neutral-500">
                Procesamiento inteligente de videos para operaciones manufacturas
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Status indicator */}
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-success-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-neutral-500">Sistema Activo</span>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;