import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Components
import Layout from './components/Layout/Layout';
import Dashboard from './pages/Dashboard';
import UploadVideo from './pages/UploadVideo';
import AnalysisValidation from './pages/AnalysisValidation';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

// Styles
import './styles/globals.css';

function App() {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-400 font-sans">
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<UploadVideo />} />
            <Route path="/analysis/:analysisId" element={<AnalysisValidation />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Layout>
      </Router>
      
      {/* Toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#141414',
            color: '#E4E4E7',
            border: '1px solid #3F3F46',
          },
          success: {
            iconTheme: {
              primary: '#34D399',
              secondary: '#141414',
            },
          },
          error: {
            iconTheme: {
              primary: '#F87171',
              secondary: '#141414',
            },
          },
        }}
      />
    </div>
  );
}

export default App;