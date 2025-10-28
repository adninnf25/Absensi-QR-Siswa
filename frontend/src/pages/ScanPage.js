import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import axios from 'axios';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ScanPage = () => {
  const navigate = useNavigate();
  const [scannedData, setScannedData] = useState(null);
  const [student, setStudent] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [scanner, setScanner] = useState(null);

  useEffect(() => {
    if (!scannedData) {
      const html5QrcodeScanner = new Html5QrcodeScanner(
        'reader',
        { fps: 10, qrbox: { width: 250, height: 250 } },
        false
      );

      html5QrcodeScanner.render(onScanSuccess, onScanError);
      setScanner(html5QrcodeScanner);

      return () => {
        if (html5QrcodeScanner) {
          html5QrcodeScanner.clear().catch(error => {
            console.error('Failed to clear scanner', error);
          });
        }
      };
    }
  }, [scannedData]);

  const onScanSuccess = async (decodedText) => {
    setScannedData(decodedText);
    if (scanner) {
      scanner.clear();
    }
    
    // Fetch student data by NISN
    try {
      const response = await axios.get(`${API}/students/nisn/${decodedText}`);
      setStudent(response.data);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'NISN tidak ditemukan' 
      });
    }
  };

  const onScanError = (error) => {
    // Ignore scan errors to avoid console spam
  };

  const handleSubmitAttendance = async () => {
    if (!selectedStatus) {
      setMessage({ type: 'error', text: 'Pilih status absensi terlebih dahulu' });
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/attendance`, {
        student_id: student.id,
        status: selectedStatus
      });
      
      setMessage({ 
        type: 'success', 
        text: `Absensi berhasil! Status: ${selectedStatus.toUpperCase()}` 
      });
      
      // Reset after 3 seconds
      setTimeout(() => {
        resetScan();
      }, 3000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'Gagal menyimpan absensi' 
      });
    } finally {
      setLoading(false);
    }
  };

  const resetScan = () => {
    setScannedData(null);
    setStudent(null);
    setSelectedStatus('');
    setMessage({ type: '', text: '' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-6">
          <button
            onClick={() => navigate('/')}
            className="p-2 bg-white rounded-full shadow-lg hover:shadow-xl transition-shadow"
            data-testid="back-button"
          >
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-3xl font-bold text-white ml-4" data-testid="scan-title">
            Scan QR Code
          </h1>
        </div>

        {/* Scanner or Student Info */}
        <div className="bg-white rounded-2xl p-6 shadow-2xl">
          {!student ? (
            <div>
              <p className="text-center text-gray-600 mb-4">
                Arahkan kamera ke QR Code NISN Anda
              </p>
              <div id="reader" data-testid="qr-reader"></div>
            </div>
          ) : (
            <div data-testid="student-info">
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2" data-testid="student-name">
                  {student.nama}
                </h2>
                <p className="text-gray-600" data-testid="student-nisn">NISN: {student.nisn}</p>
                <p className="text-gray-600" data-testid="student-class">Kelas: {student.kelas}</p>
              </div>

              {/* Status Selection */}
              <div className="mb-6">
                <label className="block text-gray-700 font-semibold mb-3">
                  Pilih Status Kehadiran:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {['hadir', 'izin', 'sakit', 'alpa'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setSelectedStatus(status)}
                      className={`py-3 px-4 rounded-lg font-semibold transition-all ${
                        selectedStatus === status
                          ? 'bg-blue-600 text-white shadow-lg scale-105'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                      data-testid={`status-${status}`}
                    >
                      {status.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <button
                onClick={handleSubmitAttendance}
                disabled={loading || !selectedStatus}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                data-testid="submit-attendance"
              >
                {loading ? 'Menyimpan...' : 'Kirim Absensi'}
              </button>

              <button
                onClick={resetScan}
                className="w-full mt-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-colors"
                data-testid="scan-again"
              >
                Scan Lagi
              </button>
            </div>
          )}

          {/* Message */}
          {message.text && (
            <div
              className={`mt-4 p-4 rounded-lg flex items-center gap-2 ${
                message.type === 'success'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}
              data-testid="message"
            >
              {message.type === 'success' ? (
                <CheckCircle className="w-5 h-5" />
              ) : (
                <XCircle className="w-5 h-5" />
              )}
              <span>{message.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScanPage;