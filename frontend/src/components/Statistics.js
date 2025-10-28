import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Users, CheckCircle, Clock } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Statistics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedDate) params.append('tanggal', selectedDate);

      const response = await axios.get(`${API}/attendance/stats?${params.toString()}`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

  const pieData = stats ? [
    { name: 'Hadir', value: stats.hadir },
    { name: 'Izin', value: stats.izin },
    { name: 'Sakit', value: stats.sakit },
    { name: 'Alpa', value: stats.alpa }
  ] : [];

  const barData = stats ? [
    { name: 'Hadir', jumlah: stats.hadir, color: '#10b981' },
    { name: 'Izin', jumlah: stats.izin, color: '#3b82f6' },
    { name: 'Sakit', jumlah: stats.sakit, color: '#f59e0b' },
    { name: 'Alpa', jumlah: stats.alpa, color: '#ef4444' }
  ] : [];

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800" data-testid="statistics-title">
          Statistik Absensi
        </h2>
        <div className="flex items-center gap-3">
          <label className="text-gray-700 font-semibold">
            Tanggal:
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-testid="stats-date"
          />
          <button
            onClick={fetchStats}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
            data-testid="refresh-stats-button"
          >
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-gray-500">Loading...</div>
        </div>
      ) : !stats ? (
        <div className="text-center py-12">
          <div className="text-gray-500">Tidak ada data statistik</div>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Total Siswa</p>
                  <p className="text-3xl font-bold text-gray-800" data-testid="total-students">
                    {stats.total_siswa}
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <Users className="w-8 h-8 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Sudah Absen</p>
                  <p className="text-3xl font-bold text-gray-800" data-testid="total-attendance">
                    {stats.total_absen}
                  </p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Belum Absen</p>
                  <p className="text-3xl font-bold text-gray-800" data-testid="pending-attendance">
                    {stats.total_siswa - stats.total_absen}
                  </p>
                </div>
                <div className="p-3 bg-yellow-100 rounded-full">
                  <Clock className="w-8 h-8 text-yellow-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Persentase Kehadiran</p>
                  <p className="text-3xl font-bold text-green-600" data-testid="attendance-percentage">
                    {stats.persentase_kehadiran}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Bar Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Grafik Batang Status Absensi</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="jumlah" fill="#8884d8">
                    {barData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Pie Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Diagram Lingkaran Status Absensi</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Details */}
          <div className="bg-white rounded-lg shadow p-6 mt-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Detail Status</h3>
            <div className="grid md:grid-cols-4 gap-4">
              <div className="border-l-4 border-green-500 pl-4">
                <p className="text-gray-600 text-sm">Hadir</p>
                <p className="text-2xl font-bold text-gray-800">{stats.hadir}</p>
              </div>
              <div className="border-l-4 border-blue-500 pl-4">
                <p className="text-gray-600 text-sm">Izin</p>
                <p className="text-2xl font-bold text-gray-800">{stats.izin}</p>
              </div>
              <div className="border-l-4 border-yellow-500 pl-4">
                <p className="text-gray-600 text-sm">Sakit</p>
                <p className="text-2xl font-bold text-gray-800">{stats.sakit}</p>
              </div>
              <div className="border-l-4 border-red-500 pl-4">
                <p className="text-gray-600 text-sm">Alpa</p>
                <p className="text-2xl font-bold text-gray-800">{stats.alpa}</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Statistics;