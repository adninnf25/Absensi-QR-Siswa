import React from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, Shield } from 'lucide-react';

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-4" data-testid="app-title">
            Sistem Absensi Siswa
          </h1>
          <p className="text-xl text-white/90" data-testid="app-subtitle">
            Absensi mudah dengan QR Code
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Siswa Card */}
          <div 
            onClick={() => navigate('/scan')}
            className="bg-white rounded-2xl p-8 shadow-2xl hover:shadow-3xl transform hover:-translate-y-2 transition-all duration-300 cursor-pointer"
            data-testid="student-card"
          >
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-blue-100 rounded-full">
                <QrCode className="w-16 h-16 text-blue-600" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 text-center mb-3">
              Siswa
            </h2>
            <p className="text-gray-600 text-center mb-6">
              Scan QR Code NISN Anda untuk melakukan absensi
            </p>
            <button 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              data-testid="scan-button"
            >
              Mulai Absensi
            </button>
          </div>

          {/* Admin Card */}
          <div 
            onClick={() => navigate('/admin/login')}
            className="bg-white rounded-2xl p-8 shadow-2xl hover:shadow-3xl transform hover:-translate-y-2 transition-all duration-300 cursor-pointer"
            data-testid="admin-card"
          >
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-purple-100 rounded-full">
                <Shield className="w-16 h-16 text-purple-600" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 text-center mb-3">
              Admin
            </h2>
            <p className="text-gray-600 text-center mb-6">
              Kelola data siswa dan lihat laporan absensi
            </p>
            <button 
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              data-testid="admin-button"
            >
              Login Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;