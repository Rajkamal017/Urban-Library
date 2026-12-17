import React, { useState, useEffect, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  IndianRupee,
  UserPlus,
  QrCode,
  Search,
  MessageCircle,
  Edit3,
  Trash2,
  X,
  Lock,
  Armchair,
  Save,
} from 'lucide-react';
import {
  apiRequest,
  formatRupee,
  formatDateIndian,
  buildWhatsAppLink,
  planLabel,
} from '../lib/api';

export default function OwnerDashboard({ activeTab, onNavigate, onSettingsUpdated }) {
  const [dash, setDash] = useState(null);
  const [students, setStudents] = useState([]);
  const [seatsData, setSeatsData] = useState(null);
  const [payments, setPayments] = useState([]);
  const [lockers, setLockers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Students filters
  const [search, setSearch] = useState('');
  const [stuFilter, setStuFilter] = useState('all');

  // Payments filter
  const [payFilter, setPayFilter] = useState('all');

  // Seats filter
  const [seatShiftView, setSeatShiftView] = useState('all');

  // Modals
  const [cashModalOpen, setCashModalOpen] = useState(false);
  const [cashForm, setCashForm] = useState({
    student_id: '',
    amount: '700',
    months: '1',
    note: 'Counter Cash',
    extend_plan: true,
  });

  const [addStuOpen, setAddStuOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    phone: '',
    exam_goal: '',
    plan_type: 'monthly_shift',
    shift: 'Morning',
    seat_no: '',
    locker_no: '',
    amount_paid: '1100',
    payment_mode: 'Cash',
    payment_status: 'paid',
  });

  const [editStu, setEditStu] = useState(null);
  const [qrPosterOpen, setQrPosterOpen] = useState(false);
  const [selectedLocker, setSelectedLocker] = useState(null);
  const [lockerAssignee, setLockerAssignee] = useState('');
  const [settingsForm, setSettingsForm] = useState(null);

  const loadAll = useCallback(async () => {
    try {
      const [dRes, sRes, seatRes, pRes, lRes] = await Promise.all([
        apiRequest('/owner/dashboard'),
        apiRequest('/owner/students'),
        apiRequest('/owner/seats'),
        apiRequest('/owner/payments'),
        apiRequest('/owner/lockers'),
      ]);
      setDash(dRes);
      setStudents(sRes.students || []);
      setSeatsData(seatRes);
      setPayments(pRes.payments || []);
      setLockers(lRes.lockers || []);
      setSettingsForm(dRes.settings);
    } catch (err) {
      setToast(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  if (loading || !dash) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 text-sm text-[#A4B0A8]">
        Owner dashboard load ho raha hai...
      </div>
    );
  }

  const { metrics, settings, pending_payments, expiring_soon, recent_checkins } = dash;

  const handleApprovePending = async (paymentId) => {
    try {
      await apiRequest(`/owner/payments/${paymentId}/approve`, { method: 'POST' });
      showToast('Cash payment received mark ho gaya!');
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCashSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/owner/payments/cash', {
        method: 'POST',
        body: JSON.stringify({
          student_id: Number(cashForm.student_id),
          amount: Number(cashForm.amount),
          months: Number(cashForm.months),
          note: cashForm.note,
          extend_plan: cashForm.extend_plan,
        }),
      });
      setCashModalOpen(false);
      showToast('Cash payment entry save ho gayi!');
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/owner/students', {
        method: 'POST',
        body: JSON.stringify({
          ...addForm,
          seat_no: addForm.seat_no ? Number(addForm.seat_no) : null,
          locker_no: addForm.locker_no ? Number(addForm.locker_no) : null,
          amount_paid: Number(addForm.amount_paid || 0),
        }),
      });
      setAddStuOpen(false);
      setAddForm({
        name: '',
        phone: '',
        exam_goal: '',
        plan_type: 'monthly_shift',
        shift: 'Morning',
        seat_no: '',
        locker_no: '',
        amount_paid: '1100',
        payment_mode: 'Cash',
        payment_status: 'paid',
      });
      showToast('Naya student add ho gaya!');
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/owner/students/${editStu.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editStu.name,
          phone: editStu.phone,
          exam_goal: editStu.exam_goal,
          plan_type: editStu.plan_type,
          shift: editStu.shift,
          seat_no: editStu.seat_no ? Number(editStu.seat_no) : null,
          locker_no: editStu.locker_no ? Number(editStu.locker_no) : null,
          valid_till: editStu.valid_till,
          status: editStu.status,
        }),
      });
      setEditStu(null);
      showToast('Student details update ho gayi.');
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeleteStudent = async (stu) => {
    if (!window.confirm(`${stu.name} ko library list se hatayein?`)) return;
    try {
      await apiRequest(`/owner/students/${stu.id}`, { method: 'DELETE' });
      showToast(`${stu.name} hata diya gaya.`);
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleManualCheckin = async (stu) => {
    try {
      await apiRequest(`/owner/students/${stu.id}/checkin`, { method: 'POST' });
      showToast(`${stu.name} aaj present mark ho gaye.`);
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleLockerAssign = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/owner/lockers/${selectedLocker.locker_no}/assign`, {
        method: 'POST',
        body: JSON.stringify({ student_id: lockerAssignee ? Number(lockerAssignee) : null }),
      });
      setSelectedLocker(null);
      showToast('Locker status update ho gaya.');
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSettingsSave = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/owner/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      showToast('Library settings save ho gayi!');
      onSettingsUpdated(res.settings);
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.phone.includes(q) ||
      (s.exam_goal || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (stuFilter === 'active') return s.status === 'active' && s.days_left >= 0;
    if (stuFilter === 'expiring') return s.days_left >= 0 && s.days_left <= 7;
    if (stuFilter === 'pending') return s.status === 'pending_cash' || s.pending_amount > 0;
    if (stuFilter === 'Morning' || stuFilter === 'Evening' || stuFilter === 'Full Day') {
      return s.shift === stuFilter;
    }
    return true;
  });

  const filteredPayments = payments.filter((p) => {
    if (payFilter === 'Online') return p.mode === 'Online';
    if (payFilter === 'Cash') return p.mode === 'Cash';
    if (payFilter === 'pending') return p.status === 'pending';
    return true;
  });

  const openCashEntryFor = (stuId = '') => {
    const target = students.find((s) => s.id === Number(stuId));
    const defaultAmt =
      target?.pending_amount > 0
        ? String(target.pending_amount)
        : target?.shift === 'Full Day'
        ? settings.price_monthly_full
        : settings.price_monthly_shift;
    setCashForm({
      student_id: stuId ? String(stuId) : students[0]?.id ? String(students[0].id) : '',
      amount: defaultAmt || '700',
      months: '1',
      note: 'Counter Cash',
      extend_plan: true,
    });
    setCashModalOpen(true);
  };

  const inputCls =
    'w-full px-3.5 py-2 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] placeholder:text-[#5F6C63] text-sm focus:outline-none focus:border-[#3B8259]';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {toast && (
        <div className="p-3.5 rounded-xl bg-[#1A2B21] border border-[#3B8259]/50 flex items-center justify-between gap-3">
          <span className="text-sm text-[#8BE4B0] font-medium">{toast}</span>
          <button type="button" onClick={() => setToast('')} className="text-[#8BE4B0] cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {/* TAB 1: OWNER DASHBOARD */}
      {activeTab === 'owner-dashboard' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-[#F1F5F2]">Aaj ka hisaab</h1>
              <p className="text-[14px] text-[#A4B0A8] mt-1">Owner dashboard</p>
            </div>
            <button
              type="button"
              onClick={() => setQrPosterOpen(true)}
              className="btn-outline px-4 py-2 text-xs inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <QrCode size={14} /> Attendance QR Poster
            </button>
          </div>

          {/* Row 1: Seats & Aaj Present */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('owner-seats')}
              className="card-surface p-5 text-left hover:border-[#3B8259] transition-colors cursor-pointer"
            >
              <p className="text-[13px] text-[#A4B0A8]">Morning seats</p>
              <p className="text-[22px] font-bold text-[#F1F5F2] mt-1">
                {metrics.morning_occupied} / {metrics.total_morning_seats}
              </p>
              <p className="text-xs text-[#707D74] mt-1">{metrics.morning_available} seats khali</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('owner-seats')}
              className="card-surface p-5 text-left hover:border-[#3B8259] transition-colors cursor-pointer"
            >
              <p className="text-[13px] text-[#A4B0A8]">Evening seats</p>
              <p className="text-[22px] font-bold text-[#F1F5F2] mt-1">
                {metrics.evening_occupied} / {metrics.total_evening_seats}
              </p>
              <p className="text-xs text-[#707D74] mt-1">{metrics.evening_available} seats khali</p>
            </button>

            <div className="card-surface p-5">
              <p className="text-[13px] text-[#A4B0A8]">Aaj present</p>
              <p className="text-[22px] font-bold text-[#F1F5F2] mt-1">{metrics.today_present}</p>
              <p className="text-xs text-[#8BE4B0] mt-1 font-medium">QR + Desk check-ins</p>
            </div>
          </div>

          {/* Paisa (is mahine) */}
          <section className="space-y-3">
            <h2 className="text-[17px] font-semibold text-[#F1F5F2]">Paisa (is mahine)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setPayFilter('Online');
                  onNavigate('owner-payments');
                }}
                className="card-surface p-5 text-left hover:border-[#3B8259] transition-colors cursor-pointer"
              >
                <p className="text-[13px] text-[#A4B0A8]">Online</p>
                <p className="text-[22px] font-bold text-[#F1F5F2] mt-1">
                  {formatRupee(metrics.online_this_month)}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPayFilter('Cash');
                  onNavigate('owner-payments');
                }}
                className="card-surface p-5 text-left hover:border-[#3B8259] transition-colors cursor-pointer"
              >
                <p className="text-[13px] text-[#A4B0A8]">Cash</p>
                <p className="text-[22px] font-bold text-[#F1F5F2] mt-1">
                  {formatRupee(metrics.cash_this_month)}
                </p>
              </button>
            </div>
          </section>

          {/* Dhyan dein */}
          <section className="space-y-3">
            <h2 className="text-[17px] font-semibold text-[#F1F5F2]">Dhyan dein</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => {
                  setPayFilter('pending');
                  onNavigate('owner-payments');
                }}
                className="card-surface p-5 text-left hover:border-amber-600/70 transition-colors cursor-pointer"
              >
                <p className="text-[13px] text-[#A4B0A8]">Fees pending</p>
                <p className="text-[21px] font-bold text-[#F1F5F2] mt-1">
                  {metrics.fees_pending_count} students
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStuFilter('expiring');
                  onNavigate('owner-students');
                }}
                className="card-surface p-5 text-left hover:border-amber-600/70 transition-colors cursor-pointer"
              >
                <p className="text-[13px] text-[#A4B0A8]">Plan khatam hone wale</p>
                <p className="text-[21px] font-bold text-[#F1F5F2] mt-1">
                  {metrics.expiring_soon_count} students
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('owner-lockers')}
                className="card-surface p-5 text-left hover:border-[#3B8259] transition-colors cursor-pointer"
              >
                <p className="text-[13px] text-[#A4B0A8]">Khali lockers</p>
                <p className="text-[21px] font-bold text-[#F1F5F2] mt-1">
                  {metrics.available_lockers}
                </p>
              </button>
            </div>
          </section>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openCashEntryFor('')}
              className="btn-primary px-5 py-2.5 text-[14px] inline-flex items-center gap-2 cursor-pointer"
            >
              <IndianRupee size={15} /> Cash payment entry
            </button>
            <button
              type="button"
              onClick={() => setAddStuOpen(true)}
              className="btn-outline px-5 py-2.5 text-[14px] inline-flex items-center gap-2 cursor-pointer"
            >
              <UserPlus size={15} /> Student add karein
            </button>
          </div>

          {/* Actionable Feeds */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
            <div className="card-surface p-5 space-y-3">
              <h3 className="text-[15px] font-semibold text-[#F1F5F2]">
                Pending Cash Approvals ({pending_payments.length})
              </h3>
              {pending_payments.length === 0 ? (
                <p className="text-xs text-[#707D74]">Koi pending cash request nahi hai.</p>
              ) : (
                <div className="divide-y divide-[#263029]">
                  {pending_payments.map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#F1F5F2]">{p.student_name}</p>
                        <p className="text-xs text-[#A4B0A8]">
                          {p.plan_label} · {p.shift} · {formatRupee(p.amount)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApprovePending(p.id)}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#245A3D] text-white hover:bg-[#2D6F4B] cursor-pointer shrink-0"
                      >
                        Cash Received ✓
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card-surface p-5 space-y-3">
              <h3 className="text-[15px] font-semibold text-[#F1F5F2]">
                Plan Khatam Hone Wale (7 din ke andar)
              </h3>
              {expiring_soon.length === 0 ? (
                <p className="text-xs text-[#707D74]">Agle 7 din mein koi plan khatam nahi ho raha.</p>
              ) : (
                <div className="divide-y divide-[#263029]">
                  {expiring_soon.map((s) => (
                    <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#F1F5F2]">{s.name}</p>
                        <p className="text-xs text-amber-400 font-medium">
                          {s.days_left === 0
                            ? 'Aaj khatam ho raha hai'
                            : `${s.days_left} din baaki (${formatDateIndian(s.valid_till)})`}
                        </p>
                      </div>
                      <a
                        href={buildWhatsAppLink(
                          s.phone,
                          `Namaste ${s.name}! ${settings.library_name} mein aapka ${s.shift} plan ${formatDateIndian(
                            s.valid_till
                          )} ko khatam ho raha hai. Time par renew karwa lein.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#1A2B21] text-[#8BE4B0] border border-[#2D4A38] hover:bg-[#22382B] inline-flex items-center gap-1 shrink-0"
                      >
                        <MessageCircle size={13} /> Remind
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Aaj ke Check-ins */}
          <div className="card-surface p-5 space-y-3">
            <h3 className="text-[15px] font-semibold text-[#F1F5F2]">
              Aaj ke Live Check-ins ({recent_checkins.length})
            </h3>
            {recent_checkins.length === 0 ? (
              <p className="text-xs text-[#707D74]">Aaj abhi kisi ne check-in nahi kiya.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {recent_checkins.map((c) => (
                  <div
                    key={c.id}
                    className="px-3 py-2 rounded-lg bg-[#111513] border border-[#263029] text-xs flex items-center gap-2"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#8BE4B0]" />
                    <span className="font-semibold text-[#F1F5F2]">{c.name}</span>
                    <span className="text-[#A4B0A8]">{c.check_in_time}</span>
                    {c.seat_used && <span className="text-[#8BE4B0] font-medium">#{c.seat_used}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: STUDENTS */}
      {activeTab === 'owner-students' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-[#F1F5F2]">Students ({students.length})</h1>
              <p className="text-sm text-[#A4B0A8]">Sabhi members ki jankari, attendance aur fees</p>
            </div>
            <button
              type="button"
              onClick={() => setAddStuOpen(true)}
              className="btn-primary px-4 py-2 text-sm inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <UserPlus size={15} /> Student add karein
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-3 text-[#707D74]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Naam, mobile ya exam se khojein..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#263029] bg-[#161B18] text-[#F1F5F2] placeholder:text-[#5F6C63] text-sm focus:outline-none focus:border-[#3B8259]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'expiring', label: 'Expiring' },
                { id: 'pending', label: 'Fee Pending' },
                { id: 'Morning', label: 'Morning' },
                { id: 'Evening', label: 'Evening' },
                { id: 'Full Day', label: 'Full Day' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStuFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    stuFilter === f.id
                      ? 'bg-[#245A3D] text-white'
                      : 'bg-[#161B18] border border-[#263029] text-[#A4B0A8] hover:bg-[#1A2B21]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="card-surface overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#121614] text-[#A4B0A8] text-xs uppercase border-b border-[#263029]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Plan & Shift</th>
                  <th className="px-4 py-3 font-semibold">Seat / Locker</th>
                  <th className="px-4 py-3 font-semibold">Valid Till</th>
                  <th className="px-4 py-3 font-semibold">Attendance</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263029]">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-[#1B221E]">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#F1F5F2]">{s.name}</p>
                      <p className="text-xs text-[#A4B0A8]">
                        {s.phone} · {s.exam_goal}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#F1F5F2]">{s.shift}</p>
                      <p className="text-xs text-[#707D74]">{planLabel(s.plan_type)}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p>{s.seat_no ? `Seat #${s.seat_no}` : 'Free Seat'}</p>
                      <p className="text-[#707D74]">
                        {s.locker_no ? `Locker #${s.locker_no}` : 'No Locker'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-medium text-[#F1F5F2]">
                        {formatDateIndian(s.valid_till)}
                      </p>
                      {s.status === 'pending_cash' ? (
                        <span className="inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-950/70 text-amber-300">
                          Cash Pending
                        </span>
                      ) : s.days_left < 0 ? (
                        <span className="inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-950/70 text-red-300">
                          Expired
                        </span>
                      ) : s.days_left <= 7 ? (
                        <span className="inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-950/70 text-orange-300">
                          {s.days_left}d left
                        </span>
                      ) : (
                        <span className="inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#1A2B21] text-[#8BE4B0]">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium">{s.present_this_month} days</p>
                      {s.checked_in_today ? (
                        <span className="text-[#8BE4B0] font-medium">
                          Today {s.checked_in_today}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleManualCheckin(s)}
                          className="text-[#8BE4B0] underline cursor-pointer"
                        >
                          Mark Present
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          title="Cash Entry"
                          onClick={() => openCashEntryFor(s.id)}
                          className="p-1.5 rounded-lg border border-[#263029] text-[#8BE4B0] hover:bg-[#1A2B21] cursor-pointer"
                        >
                          <IndianRupee size={14} />
                        </button>
                        <button
                          type="button"
                          title="Edit"
                          onClick={() => setEditStu({ ...s })}
                          className="p-1.5 rounded-lg border border-[#263029] text-[#A4B0A8] hover:bg-[#1E2621] cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          title="Delete"
                          onClick={() => handleDeleteStudent(s)}
                          className="p-1.5 rounded-lg border border-[#263029] text-red-400 hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: SEATS */}
      {activeTab === 'owner-seats' && seatsData && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-[#F1F5F2]">Seats Map</h1>
              <p className="text-sm text-[#A4B0A8]">
                Morning: {seatsData.occupancy.morning_occupied}/{seatsData.occupancy.total_morning_seats} ·
                Evening: {seatsData.occupancy.evening_occupied}/{seatsData.occupancy.total_evening_seats}
              </p>
            </div>
            <div className="flex gap-1.5">
              {[
                { id: 'all', label: 'Sabhi Shifts' },
                { id: 'Morning', label: 'Morning' },
                { id: 'Evening', label: 'Evening' },
                { id: 'present', label: 'Aaj Present' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSeatShiftView(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    seatShiftView === t.id
                      ? 'bg-[#245A3D] text-white'
                      : 'bg-[#161B18] border border-[#263029] text-[#A4B0A8]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-5 gap-3">
            {seatsData.seats.map((seat) => {
              const hasM = Boolean(seat.morning_holder);
              const hasE = Boolean(seat.evening_holder);
              const isPresent = Boolean(seat.present_today);

              let highlighted = false;
              if (seatShiftView === 'Morning' && hasM) highlighted = true;
              if (seatShiftView === 'Evening' && hasE) highlighted = true;
              if (seatShiftView === 'present' && isPresent) highlighted = true;
              if (seatShiftView === 'all' && (hasM || hasE)) highlighted = true;

              return (
                <div
                  key={seat.seat_no}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isPresent && seatShiftView === 'present'
                      ? 'bg-[#245A3D] text-white border-[#3B8259]'
                      : highlighted
                      ? 'bg-[#1A2B21] border-[#3B8259]/60'
                      : 'bg-[#161B18] border-[#263029]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold inline-flex items-center gap-1 text-[#F1F5F2]">
                      <Armchair size={13} /> Seat {String(seat.seat_no).padStart(2, '0')}
                    </span>
                    {isPresent && (
                      <span className="h-2 w-2 rounded-full bg-emerald-400" title="Present Today" />
                    )}
                  </div>
                  <div className="mt-2 space-y-0.5 text-[11px] text-[#A4B0A8]">
                    <p className="truncate">
                      <span className="opacity-70">AM:</span>{' '}
                      {seat.morning_holder ? seat.morning_holder.name.split(' ')[0] : 'Khali'}
                    </p>
                    <p className="truncate">
                      <span className="opacity-70">PM:</span>{' '}
                      {seat.evening_holder ? seat.evening_holder.name.split(' ')[0] : 'Khali'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 4: PAYMENTS */}
      {activeTab === 'owner-payments' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-[#F1F5F2]">Payments Ledger</h1>
              <p className="text-sm text-[#A4B0A8]">
                Online: {formatRupee(metrics.online_this_month)} · Cash:{' '}
                {formatRupee(metrics.cash_this_month)} (is mahine)
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCashEntryFor('')}
              className="btn-primary px-4 py-2 text-sm inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <IndianRupee size={15} /> Cash payment entry
            </button>
          </div>

          <div className="flex gap-2">
            {[
              { id: 'all', label: 'All' },
              { id: 'Online', label: 'Online' },
              { id: 'Cash', label: 'Cash' },
              { id: 'pending', label: 'Pending Cash' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPayFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  payFilter === f.id
                    ? 'bg-[#245A3D] text-white'
                    : 'bg-[#161B18] border border-[#263029] text-[#A4B0A8]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="card-surface overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#121614] text-[#A4B0A8] text-xs uppercase border-b border-[#263029]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Plan</th>
                  <th className="px-4 py-3 font-semibold">Mode</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263029]">
                {filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#1B221E]">
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      {formatDateIndian(p.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#F1F5F2]">{p.student_name}</p>
                      <p className="text-xs text-[#707D74]">{p.note}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#A4B0A8]">
                      {p.plan_label} · {p.shift}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium">{p.mode}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#F1F5F2]">
                      {formatRupee(p.amount)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {p.status === 'paid' ? (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#1A2B21] text-[#8BE4B0]">
                          Paid
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApprovePending(p.id)}
                          className="text-xs font-semibold px-3 py-1 rounded-lg bg-[#245A3D] text-white hover:bg-[#2D6F4B] cursor-pointer"
                        >
                          Mark Cash Received
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 5: LOCKERS */}
      {activeTab === 'owner-lockers' && (
        <section className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-[#F1F5F2]">Lockers ({lockers.length})</h1>
            <p className="text-sm text-[#A4B0A8]">
              {metrics.available_lockers} khali lockers available · Click karke assign ya khali karein
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {lockers.map((l) => {
              const occupied = l.status === 'occupied';
              return (
                <button
                  key={l.locker_no}
                  type="button"
                  onClick={() => {
                    setSelectedLocker(l);
                    setLockerAssignee(l.student_id ? String(l.student_id) : '');
                  }}
                  className={`p-4 text-left cursor-pointer transition-all ${
                    occupied ? 'card-selected' : 'card-surface hover:border-[#3B8259]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#F1F5F2]">
                      L-{String(l.locker_no).padStart(2, '0')}
                    </span>
                    <Lock size={14} className={occupied ? 'text-[#8BE4B0]' : 'text-[#707D74]'} />
                  </div>
                  <p className="text-xs mt-2 truncate font-medium text-[#A4B0A8]">
                    {occupied ? l.student_name : 'Khali'}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 6: SETTINGS */}
      {activeTab === 'owner-settings' && settingsForm && (
        <section className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-[#F1F5F2]">Library Settings</h1>
            <p className="text-sm text-[#A4B0A8]">
              Timings, fees, address aur seat capacity yahan se badlein
            </p>
          </div>

          <form onSubmit={handleSettingsSave} className="card-surface p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Library Name</label>
                <input
                  type="text"
                  value={settingsForm.library_name || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, library_name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">WhatsApp Number (with 91)</label>
                <input
                  type="text"
                  value={settingsForm.whatsapp || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Address</label>
                <input
                  type="text"
                  value={settingsForm.address || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Google Maps Link</label>
                <input
                  type="url"
                  value={settingsForm.maps_url || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, maps_url: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Morning Timing</label>
                <input
                  type="text"
                  value={settingsForm.morning_timing || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, morning_timing: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Evening Timing</label>
                <input
                  type="text"
                  value={settingsForm.evening_timing || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, evening_timing: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Monthly Shift Price (₹)</label>
                <input
                  type="number"
                  value={settingsForm.price_monthly_shift || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, price_monthly_shift: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Monthly Full Day Price (₹)</label>
                <input
                  type="number"
                  value={settingsForm.price_monthly_full || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, price_monthly_full: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">3 Mahine Plan Price (₹)</label>
                <input
                  type="number"
                  value={settingsForm.price_quarterly || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, price_quarterly: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Locker Monthly Fee (₹)</label>
                <input
                  type="number"
                  value={settingsForm.locker_fee || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, locker_fee: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">UPI ID</label>
                <input
                  type="text"
                  value={settingsForm.upi_id || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Daily Check-in QR Code</label>
                <input
                  type="text"
                  value={settingsForm.daily_qr_code || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, daily_qr_code: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <button type="submit" className="btn-primary px-6 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer">
              <Save size={15} /> Settings Save karein
            </button>
          </form>
        </section>
      )}

      {/* MODAL: Cash Payment Entry */}
      {cashModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCashSubmit}
            className="bg-[#161B18] rounded-2xl border border-[#263029] max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F1F5F2]">Cash payment entry</h3>
              <button
                type="button"
                onClick={() => setCashModalOpen(false)}
                className="p-1 text-[#A4B0A8] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Student chunein</label>
              <select
                required
                value={cashForm.student_id}
                onChange={(e) => setCashForm({ ...cashForm, student_id: e.target.value })}
                className={inputCls}
              >
                <option value="">-- Select Student --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.phone}) — {s.shift}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={cashForm.amount}
                  onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Months</label>
                <select
                  value={cashForm.months}
                  onChange={(e) => setCashForm({ ...cashForm, months: e.target.value })}
                  className={inputCls}
                >
                  <option value="1">1 Mahina</option>
                  <option value="3">3 Mahine</option>
                  <option value="6">6 Mahine</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Note</label>
              <input
                type="text"
                value={cashForm.note}
                onChange={(e) => setCashForm({ ...cashForm, note: e.target.value })}
                className={inputCls}
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#F1F5F2] cursor-pointer">
              <input
                type="checkbox"
                checked={cashForm.extend_plan}
                onChange={(e) => setCashForm({ ...cashForm, extend_plan: e.target.checked })}
                className="accent-[#3B8259]"
              />
              Valid till date automatically aage badhayein
            </label>

            <button type="submit" className="btn-primary w-full py-2.5 text-sm cursor-pointer">
              Save Cash Entry
            </button>
          </form>
        </div>
      )}

      {/* MODAL: Add Student */}
      {addStuOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddStudent}
            className="bg-[#161B18] rounded-2xl border border-[#263029] max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F1F5F2]">Student add karein</h3>
              <button
                type="button"
                onClick={() => setAddStuOpen(false)}
                className="p-1 text-[#A4B0A8] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Naam *</label>
                <input
                  type="text"
                  required
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Mobile *</label>
                <input
                  type="tel"
                  required
                  value={addForm.phone}
                  onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Exam Goal</label>
                <input
                  type="text"
                  value={addForm.exam_goal}
                  onChange={(e) => setAddForm({ ...addForm, exam_goal: e.target.value })}
                  placeholder="BPSC / SSC / NEET"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Plan</label>
                <select
                  value={addForm.plan_type}
                  onChange={(e) => setAddForm({ ...addForm, plan_type: e.target.value })}
                  className={inputCls}
                >
                  <option value="monthly_shift">Monthly · Shift wise</option>
                  <option value="monthly_full">Monthly · Full day</option>
                  <option value="quarterly">3 mahine ya zyada</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Shift</label>
                <select
                  value={addForm.plan_type === 'monthly_full' ? 'Full Day' : addForm.shift}
                  disabled={addForm.plan_type === 'monthly_full'}
                  onChange={(e) => setAddForm({ ...addForm, shift: e.target.value })}
                  className={inputCls}
                >
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="Full Day">Full Day</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Seat No. (optional)</label>
                <input
                  type="number"
                  value={addForm.seat_no}
                  onChange={(e) => setAddForm({ ...addForm, seat_no: e.target.value })}
                  placeholder="Blank = Free Seat"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Locker No. (optional)</label>
                <select
                  value={addForm.locker_no}
                  onChange={(e) => setAddForm({ ...addForm, locker_no: e.target.value })}
                  className={inputCls}
                >
                  <option value="">No Locker</option>
                  {lockers
                    .filter((l) => l.status === 'available')
                    .map((l) => (
                      <option key={l.locker_no} value={l.locker_no}>
                        Locker #{l.locker_no}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Fees Collected (₹)</label>
                <input
                  type="number"
                  value={addForm.amount_paid}
                  onChange={(e) => setAddForm({ ...addForm, amount_paid: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <button type="submit" className="btn-primary w-full py-2.5 text-sm cursor-pointer">
              Add Student
            </button>
          </form>
        </div>
      )}

      {/* MODAL: Edit Student */}
      {editStu && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleEditSave}
            className="bg-[#161B18] rounded-2xl border border-[#263029] max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F1F5F2]">Edit: {editStu.name}</h3>
              <button
                type="button"
                onClick={() => setEditStu(null)}
                className="p-1 text-[#A4B0A8] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Naam</label>
                <input
                  type="text"
                  value={editStu.name}
                  onChange={(e) => setEditStu({ ...editStu, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Shift</label>
                <select
                  value={editStu.shift}
                  onChange={(e) => setEditStu({ ...editStu, shift: e.target.value })}
                  className={inputCls}
                >
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="Full Day">Full Day</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Valid Till</label>
                <input
                  type="date"
                  value={editStu.valid_till}
                  onChange={(e) => setEditStu({ ...editStu, valid_till: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Seat No.</label>
                <input
                  type="number"
                  value={editStu.seat_no || ''}
                  onChange={(e) => setEditStu({ ...editStu, seat_no: e.target.value })}
                  placeholder="Free Seat"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Status</label>
                <select
                  value={editStu.status}
                  onChange={(e) => setEditStu({ ...editStu, status: e.target.value })}
                  className={inputCls}
                >
                  <option value="active">Active</option>
                  <option value="pending_cash">Pending Cash</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full py-2.5 text-sm cursor-pointer">
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* MODAL: Locker Assign */}
      {selectedLocker && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleLockerAssign}
            className="bg-[#161B18] rounded-2xl border border-[#263029] max-w-sm w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F1F5F2]">
                Locker L-{String(selectedLocker.locker_no).padStart(2, '0')}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedLocker(null)}
                className="p-1 text-[#A4B0A8] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
                Student ko allot karein (ya Khali chhodein)
              </label>
              <select
                value={lockerAssignee}
                onChange={(e) => setLockerAssignee(e.target.value)}
                className={inputCls}
              >
                <option value="">-- Khali Rakhein (Unassign) --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.phone})
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn-primary w-full py-2.5 text-sm cursor-pointer">
              Update Locker
            </button>
          </form>
        </div>
      )}

      {/* MODAL: Printable Attendance QR Poster */}
      {qrPosterOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#161B18] rounded-2xl border border-[#263029] max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between text-left">
              <span className="text-xs font-semibold text-[#8BE4B0] uppercase">
                {settings.library_name}
              </span>
              <button
                type="button"
                onClick={() => setQrPosterOpen(false)}
                className="p-1 text-[#A4B0A8] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <h3 className="text-xl font-bold text-[#F1F5F2]">Attendance Check-in QR</h3>
            <p className="text-xs text-[#A4B0A8]">
              Student portal mein jaakar ye QR scan karein aur apni seat chunein
            </p>
            <div className="bg-white p-4 rounded-xl inline-block">
              <QRCodeSVG value={settings.daily_qr_code || 'URBAN-DHANBAD-2026'} size={180} fgColor="#1E4631" />
            </div>
            <p className="font-mono text-sm font-bold text-[#8BE4B0]">
              {settings.daily_qr_code || 'URBAN-DHANBAD-2026'}
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary w-full py-2.5 text-sm cursor-pointer"
            >
              Print QR Poster
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
