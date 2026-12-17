import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import PublicHome from './components/PublicHome';
import PlansJoin from './components/PlansJoin';
import LoginModal from './components/LoginModal';
import StudentPortal from './components/StudentPortal';
import OwnerDashboard from './components/OwnerDashboard';
import { apiRequest } from './lib/api';

const SESSION_KEY = 'urban_library_session_v1';
const THEME_KEY = 'urban_library_theme_v1';

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const [overview, setOverview] = useState({
    settings: {
      library_name: 'The Urban Library · Dhanbad',
      address:
        '2A, 2nd Floor, Shrishti Arijit Enclave, Opp. Police Line Main Gate, Hirapur, Dhanbad - 826001',
      maps_url:
        'https://www.google.com/maps/place/The+Urban+Library+dhanbad/@23.8052564,86.4432654,820m/data=!3m2!1e3!4b1!4m6!3m5!1s0x39f6bd36052a7209:0xf8761ad1b579bf4c!8m2!3d23.8052564!4d86.4432654!16s%2Fg%2F11njr3xfh0?entry=ttu&g_ep=EgoyMDI2MTIxNC4wIKXMDSoASAFQAw%3D%3D',
      whatsapp: '919835200369',
      morning_timing: '6:00 AM – 2:00 PM',
      evening_timing: '2:00 PM – 10:00 PM',
      full_timing: '6:00 AM – 10:00 PM',
    },
    occupancy: {
      morning_available: 40,
      evening_available: 40,
      morning_occupied: 10,
      evening_occupied: 10,
      total_morning_seats: 50,
      total_evening_seats: 50,
      available_lockers: 16,
    },
  });

  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed?.role === 'owner') return 'owner-dashboard';
      if (parsed?.role === 'student') return 'student-dashboard';
    } catch {
      // ignore
    }
    return 'home';
  });

  const [loginOpen, setLoginOpen] = useState(false);
  const [joinNotice, setJoinNotice] = useState('');

  const fetchOverview = useCallback(async () => {
    try {
      const data = await apiRequest('/public/overview');
      setOverview(data);
    } catch {
      // fallback to initial state
    }
  }, []);

  useEffect(() => {
    fetchOverview();
    apiRequest('/auth/me')
      .then((me) => {
        if (!me.authenticated) {
          setSession(null);
          localStorage.removeItem(SESSION_KEY);
          setActiveTab((tab) =>
            tab.startsWith('owner-') || tab.startsWith('student-') ? 'home' : tab
          );
          return;
        }
        if (me.role === 'owner') {
          saveSession({ role: 'owner', user: me.user });
          setActiveTab((tab) => (tab.startsWith('owner-') ? tab : 'owner-dashboard'));
        } else if (me.role === 'student') {
          saveSession({ role: 'student', studentId: me.studentId });
          setActiveTab((tab) => (tab.startsWith('student-') ? tab : 'student-dashboard'));
        }
      })
      .catch(() => {});
  }, [fetchOverview]);

  const saveSession = (next) => {
    setSession(next);
    if (next) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  };

  const handleNavigate = (tab) => {
    setActiveTab(tab);
    if (tab === 'home' || tab === 'plans') {
      fetchOverview();
    }
  };

  const handleLoginSuccess = (authResult) => {
    if (authResult.role === 'owner') {
      saveSession({ role: 'owner', user: authResult.user });
      setActiveTab('owner-dashboard');
    } else {
      saveSession({ role: 'student', studentId: authResult.student.id });
      setActiveTab('student-dashboard');
    }
  };

  const handleSuccessJoin = (student, paymentMode) => {
    saveSession({ role: 'student', studentId: student.id });
    setJoinNotice(
      paymentMode === 'Online'
        ? `Welcome, ${student.name}! Your UPI UTR has been submitted for verification. Your membership will activate once the owner confirms receipt.`
        : `Booking confirmed for ${student.name}! Please pay cash at the counter to activate your membership.`
    );
    setActiveTab('student-dashboard');
    fetchOverview();
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    saveSession(null);
    setJoinNotice('');
    setActiveTab('home');
    fetchOverview();
  };

  const role = session?.role || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0C0B] text-[#F4F2EE]">
      <Navbar
        libraryName={overview.settings?.library_name || 'The Urban Library · Dhanbad'}
        role={role}
        activeTab={activeTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={handleNavigate}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {!role && (activeTab === 'home' || activeTab === 'facilities' || activeTab === 'contact') && (
          <PublicHome
            settings={overview.settings}
            occupancy={overview.occupancy}
            activeSection={activeTab}
            theme={theme}
            onJoinClick={() => handleNavigate('plans')}
          />
        )}

        {!role && activeTab === 'plans' && (
          <PlansJoin
            settings={overview.settings}
            occupancy={overview.occupancy}
            onSuccessJoin={handleSuccessJoin}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {role === 'student' && (
          <StudentPortal
            studentId={session.studentId}
            activeTab={activeTab}
            joinNotice={joinNotice}
            onDismissNotice={() => setJoinNotice('')}
          />
        )}

        {role === 'owner' && (
          <OwnerDashboard
            activeTab={activeTab}
            onNavigate={handleNavigate}
            onSettingsUpdated={(newSettings) =>
              setOverview((prev) => ({ ...prev, settings: newSettings }))
            }
          />
        )}
      </main>

      <footer className="border-t border-[#2A2521] bg-[#121110]/85 py-5 px-4 sm:px-6 lg:px-10 text-xs text-[#7D766D]">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            {overview.settings?.library_name || 'The Urban Library · Dhanbad'} ·{' '}
            {overview.settings?.address}
          </span>
          {!role && (
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="text-[#7CC0FF] font-medium hover:underline cursor-pointer"
            >
              Student / Owner Login →
            </button>
          )}
        </div>
      </footer>

      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}
