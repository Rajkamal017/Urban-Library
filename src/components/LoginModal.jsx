import React, { useState, useEffect } from 'react';
import { X, User, Shield } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function LoginModal({ open, onClose, onLoginSuccess }) {
  const [mode, setMode] = useState('student');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('1234');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('urban123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoStudents, setDemoStudents] = useState([]);

  useEffect(() => {
    if (open) {
      setError('');
      apiRequest('/auth/demo-accounts')
        .then((d) => setDemoStudents(d.students || []))
        .catch(() => {});
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'owner') {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ role: 'owner', username, password }),
        });
        onLoginSuccess({ role: 'owner', user: res.user });
      } else {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ role: 'student', phone, pin }),
        });
        onLoginSuccess({ role: 'student', student: res.student });
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickStudentLogin = async (stu) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ role: 'student', phone: stu.phone, pin: '1234' }),
      });
      onLoginSuccess({ role: 'student', student: res.student });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickOwnerLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ role: 'owner', username: 'admin', password: 'urban123' }),
      });
      onLoginSuccess({ role: 'owner', user: res.user });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#171513] rounded-2xl border border-[#2A2521] max-w-md w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#F4F2EE]">Login karein</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#221E1B] text-[#B0A99F] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Role Switch */}
        <div className="grid grid-cols-2 gap-2 bg-[#0D0C0B] p-1 rounded-xl border border-[#2A2521]">
          <button
            type="button"
            onClick={() => {
              setMode('student');
              setError('');
            }}
            className={`py-2 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              mode === 'student'
                ? 'bg-[#201B14] text-[#F0B04A] border border-[#E5A038]/50'
                : 'text-[#B0A99F]'
            }`}
          >
            <User size={15} /> Student
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('owner');
              setError('');
            }}
            className={`py-2 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              mode === 'owner'
                ? 'bg-[#162231] text-[#7CC0FF] border border-[#2C629E]/60'
                : 'text-[#B0A99F]'
            }`}
          >
            <Shield size={15} /> Owner / Admin
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'student' ? (
            <>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876500001"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] placeholder:text-[#5F6C63] text-sm focus:outline-none focus:border-[#3B8259]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
                  4-Digit PIN
                </label>
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="1234"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] placeholder:text-[#5F6C63] text-sm focus:outline-none focus:border-[#3B8259]"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
                  Admin Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] text-sm focus:outline-none focus:border-[#3B8259]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] text-sm focus:outline-none focus:border-[#3B8259]"
                />
              </div>
            </>
          )}

          {error && (
            <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-800/60 text-xs text-red-300 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-2.5 text-sm cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Checking...' : mode === 'owner' ? 'Owner Dashboard kholein' : 'Login karein'}
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="border-t border-[#2A2521] pt-4 space-y-2">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-[#7D766D]">
            Quick Demo Login
          </p>
          {mode === 'student' ? (
            <div className="flex flex-wrap gap-2">
              {demoStudents.slice(0, 3).map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => quickStudentLogin(stu)}
                  className="text-xs px-3 py-1.5 rounded-full bg-[#201B14] text-[#F0B04A] border border-[#E5A038]/40 font-medium hover:bg-[#2B2319] cursor-pointer"
                >
                  {stu.name} ({stu.shift})
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={quickOwnerLogin}
              className="text-xs px-3.5 py-1.5 rounded-full bg-[#162231] text-[#7CC0FF] border border-[#2C629E]/60 font-medium hover:bg-[#1C2D42] cursor-pointer"
            >
              1-Click Owner Login (admin / urban123)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
