import React, { useState, useEffect, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  QrCode,
  RefreshCw,
  CheckCircle2,
  Clock,
  Lock,
  MessageCircle,
  X,
  Receipt,
  CalendarDays,
  AlertCircle,
} from 'lucide-react';
import {
  apiRequest,
  formatRupee,
  formatDateIndian,
  buildWhatsAppLink,
} from '../lib/api';

export default function StudentPortal({ studentId, activeTab, joinNotice, onDismissNotice }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // QR Check-in modal
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [seatInput, setSeatInput] = useState('');
  const [qrError, setQrError] = useState('');
  const [qrBusy, setQrBusy] = useState(false);

  // Renew modal
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewPlan, setRenewPlan] = useState('monthly_shift');
  const [renewShift, setRenewShift] = useState('Morning');
  const [renewLocker, setRenewLocker] = useState(false);
  const [renewBusy, setRenewBusy] = useState(false);

  // Receipt modal
  const [receiptPayment, setReceiptPayment] = useState(null);

  const loadStudentData = useCallback(async () => {
    try {
      const res = await apiRequest(`/student/${studentId}`);
      setData(res);
      setRenewPlan(res.student.plan_type || 'monthly_shift');
      setRenewShift(res.student.shift === 'Full Day' ? 'Morning' : res.student.shift || 'Morning');
      setRenewLocker(Boolean(res.student.locker_no));
      setSeatInput(res.student.seat_no ? String(res.student.seat_no) : '');
    } catch (err) {
      setToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadStudentData();
  }, [loadStudentData]);

  if (loading || !data) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 text-sm text-[#A4B0A8]">
        Student portal load ho raha hai...
      </div>
    );
  }

  const { student, attendance, payments, settings } = data;
  const firstName = student.name.split(' ')[0];
  const isExpiringSoon = student.days_left >= 0 && student.days_left <= 5;
  const isExpired = student.days_left < 0;

  const handleCheckIn = async (overrideCode) => {
    setQrBusy(true);
    setQrError('');
    try {
      const res = await apiRequest(`/student/${student.id}/checkin`, {
        method: 'POST',
        body: JSON.stringify({
          qr_code: overrideCode ?? qrInput,
          seat_used: seatInput ? Number(seatInput) : student.seat_no,
        }),
      });
      setToast(res.message);
      setQrModalOpen(false);
      await loadStudentData();
    } catch (err) {
      setQrError(err.message);
    } finally {
      setQrBusy(false);
    }
  };

  const handleRenew = async (paymentMode) => {
    setRenewBusy(true);
    try {
      await apiRequest(`/student/${student.id}/renew`, {
        method: 'POST',
        body: JSON.stringify({
          plan_type: renewPlan,
          shift: renewPlan === 'monthly_full' ? 'Full Day' : renewShift,
          include_locker: renewLocker,
          payment_mode: paymentMode,
        }),
      });
      setRenewOpen(false);
      setToast(
        paymentMode === 'Online'
          ? 'Plan renew ho gaya! Payment successful.'
          : 'Renewal request submit ho gayi. Counter par cash jama karein.'
      );
      await loadStudentData();
    } catch (err) {
      setToast(err.message);
    } finally {
      setRenewBusy(false);
    }
  };

  const toggleWhatsappReminder = async () => {
    try {
      await apiRequest(`/student/${student.id}/preferences`, {
        method: 'PATCH',
        body: JSON.stringify({ whatsapp_reminder: !student.whatsapp_reminder }),
      });
      await loadStudentData();
    } catch (err) {
      setToast(err.message);
    }
  };

  const calcRenewAmount = () => {
    const months = renewPlan === 'quarterly' ? 3 : 1;
    let base = Number(settings.price_monthly_shift || 700);
    if (renewPlan === 'monthly_full') base = Number(settings.price_monthly_full || 1200);
    if (renewPlan === 'quarterly') base = Number(settings.price_quarterly || 1900);
    const lock = renewLocker ? Number(settings.locker_fee || 150) * months : 0;
    return base + lock;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Banners */}
      {joinNotice && (
        <div className="p-4 rounded-xl bg-[#1A2B21] border border-[#3B8259]/50 flex items-center justify-between gap-3">
          <p className="text-sm text-[#8BE4B0] font-medium">{joinNotice}</p>
          <button
            type="button"
            onClick={onDismissNotice}
            className="text-xs text-[#8BE4B0] underline cursor-pointer shrink-0"
          >
            Band karein
          </button>
        </div>
      )}

      {toast && (
        <div className="p-3.5 rounded-xl bg-[#1A2B21] border border-[#3B8259]/50 flex items-center justify-between gap-3">
          <span className="text-sm text-[#8BE4B0] font-medium">{toast}</span>
          <button
            type="button"
            onClick={() => setToast('')}
            className="text-[#8BE4B0] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {student.status === 'pending_cash' && (
        <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-700/50 flex items-start gap-3">
          <AlertCircle size={18} className="text-amber-400 mt-0.5 shrink-0" />
          <div className="text-sm text-amber-200">
            <p className="font-semibold">Counter par cash jama karna baaki hai</p>
            <p className="text-xs mt-0.5 text-amber-300/90">
              Library counter par apna cash payment verify karwayein taaki aapki membership active ho sake.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'student-dashboard' && (
        <>
          {/* Greeting */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-[#F1F5F2]">
                Namaste, {firstName}
              </h1>
              <p className="text-[14px] text-[#A4B0A8] mt-1">
                {student.exam_goal} · Mobile: {student.phone}
                {student.seat_no ? ` · Fixed Seat #${student.seat_no}` : ' · Free Seating'}
              </p>
            </div>
            {attendance.checked_in_today && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#1A2B21] text-[#8BE4B0] border border-[#2D4A38] px-3 py-1.5 rounded-full self-start">
                <CheckCircle2 size={14} /> Aaj Present ({attendance.last_check_in?.check_in_time})
              </span>
            )}
          </div>

          {/* Aapki membership */}
          <section className="space-y-3.5">
            <h2 className="text-[17px] font-semibold text-[#F1F5F2]">Aapki membership</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="card-selected p-5">
                <p className="text-[13px] text-[#A4B0A8]">Plan</p>
                <p className="text-[20px] font-bold text-[#F1F5F2] mt-1">
                  {student.plan_type === 'quarterly'
                    ? `3 Mahine · ${student.shift}`
                    : `Monthly · ${student.shift}`}
                </p>
                <p className="text-xs text-[#8BE4B0] mt-1 font-medium">
                  {student.status === 'pending_cash' ? 'Pending Cash Approval' : 'Active Membership'}
                </p>
              </div>

              <div className="card-surface p-5">
                <p className="text-[13px] text-[#A4B0A8]">Valid till</p>
                <p className="text-[20px] font-bold text-[#F1F5F2] mt-1">
                  {formatDateIndian(student.valid_till)}
                </p>
                <p
                  className={`text-xs mt-1 font-medium ${
                    isExpired
                      ? 'text-red-400'
                      : isExpiringSoon
                      ? 'text-amber-400'
                      : 'text-[#707D74]'
                  }`}
                >
                  {isExpired
                    ? `${Math.abs(student.days_left)} din pehle khatam hua`
                    : `${student.days_left} din baaki hain`}
                </p>
              </div>

              <div className="card-surface p-5">
                <p className="text-[13px] text-[#A4B0A8]">Locker</p>
                <p className="text-[20px] font-bold text-[#F1F5F2] mt-1">
                  {student.locker_no ? `No. ${String(student.locker_no).padStart(2, '0')}` : 'Nahi liya'}
                </p>
                <p className="text-xs text-[#707D74] mt-1">
                  {student.locker_no ? 'Personal key allotted' : 'Counter se add kar sakte hain'}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setQrError('');
                  setQrInput('');
                  setQrModalOpen(true);
                }}
                className="btn-primary px-5 py-2.5 text-[14px] inline-flex items-center gap-2 cursor-pointer"
              >
                <QrCode size={16} />
                {attendance.checked_in_today
                  ? 'Aaj Attendance Marked ✓'
                  : 'Attendance: QR scan karein'}
              </button>

              <button
                type="button"
                onClick={() => setRenewOpen(true)}
                className="btn-outline px-5 py-2.5 text-[14px] inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw size={15} />
                Plan renew karein
              </button>
            </div>
          </section>

          {/* Is mahine */}
          <section className="space-y-3.5">
            <h2 className="text-[17px] font-semibold text-[#F1F5F2]">Is mahine</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="card-surface p-5">
                <p className="text-[13px] text-[#A4B0A8]">Present days</p>
                <p className="text-[22px] font-bold text-[#F1F5F2] mt-1">
                  {attendance.present_days} days
                </p>
                <p className="text-xs text-[#707D74] mt-1">Is mahine ki kul haziri</p>
              </div>

              <div className="card-surface p-5">
                <p className="text-[13px] text-[#A4B0A8]">Last check-in</p>
                <p className="text-[18px] font-bold text-[#F1F5F2] mt-1">
                  {attendance.last_check_in
                    ? `${formatDateIndian(attendance.last_check_in.date)}, ${
                        attendance.last_check_in.check_in_time
                      }`
                    : 'Abhi tak nahi'}
                </p>
                <p className="text-xs text-[#707D74] mt-1">
                  {attendance.last_check_in?.seat_used
                    ? `Seat #${attendance.last_check_in.seat_used} par baithe`
                    : 'QR scan se check-in hota hai'}
                </p>
              </div>

              <div className="card-surface p-5 flex items-center justify-between">
                <div>
                  <p className="text-[13px] text-[#A4B0A8]">Expiry reminder</p>
                  <p className="text-[19px] font-bold text-[#F1F5F2] mt-1">
                    {student.whatsapp_reminder ? 'WhatsApp par' : 'Band hai'}
                  </p>
                  <p className="text-xs text-[#707D74] mt-1">3 din pehle message milega</p>
                </div>
                <button
                  type="button"
                  onClick={toggleWhatsappReminder}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    student.whatsapp_reminder
                      ? 'bg-[#1A2B21] text-[#8BE4B0] border border-[#2D4A38]'
                      : 'bg-[#222B25] text-[#A4B0A8]'
                  }`}
                >
                  {student.whatsapp_reminder ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </section>

          {/* Recent Attendance Log */}
          <section className="space-y-3">
            <h2 className="text-[16px] font-semibold text-[#F1F5F2] inline-flex items-center gap-2">
              <CalendarDays size={16} className="text-[#8BE4B0]" /> Haal ki Attendance
            </h2>
            <div className="card-surface overflow-hidden">
              {attendance.history.length === 0 ? (
                <p className="p-5 text-sm text-[#A4B0A8]">Abhi koi check-in record nahi hai.</p>
              ) : (
                <div className="divide-y divide-[#263029]">
                  {attendance.history.slice(0, 6).map((row) => (
                    <div
                      key={row.id}
                      className="px-5 py-3 flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="h-2 w-2 rounded-full bg-[#8BE4B0]" />
                        <span className="font-medium text-[#F1F5F2]">
                          {formatDateIndian(row.date)}
                        </span>
                        {row.seat_used && (
                          <span className="text-xs text-[#A4B0A8] bg-[#1E2621] px-2 py-0.5 rounded">
                            Seat #{row.seat_used}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#A4B0A8]">
                        <Clock size={13} />
                        <span>{row.check_in_time}</span>
                        <span className="text-[#707D74]">({row.method})</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {activeTab === 'student-payments' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold text-[#F1F5F2]">Aapke Payments</h1>
              <p className="text-sm text-[#A4B0A8]">Saari fees receipts aur payment history</p>
            </div>
            <button
              type="button"
              onClick={() => setRenewOpen(true)}
              className="btn-primary px-4 py-2 text-sm cursor-pointer self-start"
            >
              + Naya Payment / Renew
            </button>
          </div>

          <div className="card-surface overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#121614] text-[#A4B0A8] text-xs uppercase border-b border-[#263029]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Date</th>
                  <th className="px-5 py-3.5 font-semibold">Plan & Shift</th>
                  <th className="px-5 py-3.5 font-semibold">Mode</th>
                  <th className="px-5 py-3.5 font-semibold">Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263029]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#1B221E]">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {formatDateIndian(p.created_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#F1F5F2]">{p.plan_label}</p>
                      <p className="text-xs text-[#707D74]">{p.shift}</p>
                    </td>
                    <td className="px-5 py-3.5 text-[#A4B0A8]">{p.mode}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#F1F5F2]">
                      {formatRupee(p.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          p.status === 'paid'
                            ? 'bg-[#1A2B21] text-[#8BE4B0]'
                            : 'bg-amber-950/70 text-amber-300'
                        }`}
                      >
                        {p.status === 'paid' ? 'Paid' : 'Pending Cash'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setReceiptPayment(p)}
                        className="text-xs font-medium text-[#8BE4B0] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Receipt size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'student-locker' && (
        <section className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-[#F1F5F2]">Locker Facility</h1>
            <p className="text-sm text-[#A4B0A8]">Apni kitaabein aur saman surakshit rakhein</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="card-selected p-6 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#A4B0A8]">Aapka Locker</span>
                <Lock size={18} className="text-[#8BE4B0]" />
              </div>
              <p className="text-3xl font-bold text-[#F1F5F2]">
                {student.locker_no
                  ? `Locker No. ${String(student.locker_no).padStart(2, '0')}`
                  : 'Abhi allot nahi hai'}
              </p>
              <p className="text-xs text-[#A4B0A8]">
                {student.locker_no
                  ? `Monthly charge: ${formatRupee(settings.locker_fee || 150)}/mahina`
                  : `Sirf ${formatRupee(settings.locker_fee || 150)}/mahina mein locker le sakte hain`}
              </p>
            </div>

            <div className="card-surface p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#F1F5F2]">Locker request ya badlav?</p>
                <p className="text-xs text-[#A4B0A8]">
                  Naya locker lene, key replacement, ya locker band karwane ke liye desk par WhatsApp karein.
                </p>
              </div>
              <a
                href={buildWhatsAppLink(
                  settings.whatsapp || '919876543210',
                  `Namaste! Main ${student.name} (${student.phone}) hoon. Mujhe library locker ke baare mein baat karni hai.`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn-outline px-4 py-2 text-sm inline-flex items-center justify-center gap-2 self-start"
              >
                <MessageCircle size={15} /> Owner ko WhatsApp karein
              </a>
            </div>
          </div>
        </section>
      )}

      {/* QR Scan Attendance Modal */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#161B18] rounded-2xl border border-[#263029] max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#F1F5F2]">Attendance Check-in</h3>
                <p className="text-xs text-[#A4B0A8]">Library gate par laga QR scan karein</p>
              </div>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#1E2621] text-[#A4B0A8] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-[#0E110F] rounded-xl p-4 flex flex-col items-center gap-3 border border-[#263029]">
              <div className="bg-white p-3 rounded-xl">
                <QRCodeSVG value={settings.daily_qr_code || 'URBAN-DHANBAD-2026'} size={135} fgColor="#1E4631" />
              </div>
              <p className="text-xs text-[#A4B0A8]">
                Library Desk Code:{' '}
                <span className="font-mono font-semibold text-[#8BE4B0]">
                  {settings.daily_qr_code || 'URBAN-DHANBAD-2026'}
                </span>
              </p>
              <button
                type="button"
                disabled={qrBusy}
                onClick={() => handleCheckIn(settings.daily_qr_code || 'URBAN-DHANBAD-2026')}
                className="btn-primary w-full py-2.5 text-sm cursor-pointer disabled:opacity-60"
              >
                {qrBusy ? 'Marking...' : 'Tap to Scan & Mark Present'}
              </button>
            </div>

            <div className="space-y-3 border-t border-[#263029] pt-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
                    Aaj ki Seat No. (optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={seatInput}
                    onChange={(e) => setSeatInput(e.target.value)}
                    placeholder="e.g. 12"
                    className="w-full px-3 py-2 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] text-sm focus:outline-none focus:border-[#3B8259]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
                    Manual QR Code
                  </label>
                  <input
                    type="text"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    placeholder="Enter code"
                    className="w-full px-3 py-2 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] text-sm focus:outline-none focus:border-[#3B8259]"
                  />
                </div>
              </div>

              {qrError && <p className="text-xs text-red-400 font-medium">{qrError}</p>}

              {qrInput && (
                <button
                  type="button"
                  disabled={qrBusy}
                  onClick={() => handleCheckIn(qrInput)}
                  className="btn-outline w-full py-2 text-sm cursor-pointer"
                >
                  Code se Check-in karein
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Renew Plan Modal */}
      {renewOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#161B18] rounded-2xl border border-[#263029] max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F1F5F2]">Plan renew karein</h3>
              <button
                type="button"
                onClick={() => setRenewOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#1E2621] text-[#A4B0A8] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-[#A4B0A8]">Plan chunein</label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'monthly_shift', title: 'Monthly · Shift wise', price: settings.price_monthly_shift },
                  { id: 'monthly_full', title: 'Monthly · Full day', price: settings.price_monthly_full },
                  { id: 'quarterly', title: '3 mahine ya zyada', price: settings.price_quarterly },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRenewPlan(opt.id)}
                    className={`px-4 py-3 text-left flex items-center justify-between cursor-pointer ${
                      renewPlan === opt.id ? 'card-selected' : 'card-surface'
                    }`}
                  >
                    <span className="text-sm font-medium text-[#F1F5F2]">{opt.title}</span>
                    <span className="text-sm font-bold text-[#8BE4B0]">{formatRupee(opt.price)}</span>
                  </button>
                ))}
              </div>
            </div>

            {renewPlan !== 'monthly_full' && (
              <div className="grid grid-cols-2 gap-2">
                {['Morning', 'Evening'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRenewShift(s)}
                    className={`py-2.5 text-sm font-medium cursor-pointer ${
                      renewShift === s ? 'card-selected text-[#8BE4B0]' : 'card-surface text-[#A4B0A8]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <label className="flex items-center justify-between p-3.5 rounded-xl border border-[#263029] bg-[#111513] cursor-pointer">
              <span className="text-sm text-[#F1F5F2]">
                Locker add/continue karein ({formatRupee(settings.locker_fee || 150)}/mo)
              </span>
              <input
                type="checkbox"
                checked={renewLocker}
                onChange={(e) => setRenewLocker(e.target.checked)}
                className="accent-[#3B8259] h-4 w-4"
              />
            </label>

            <div className="flex items-center justify-between pt-2 border-t border-[#263029]">
              <span className="text-sm text-[#A4B0A8]">Total Renewal Amount</span>
              <span className="text-xl font-bold text-[#8BE4B0]">
                {formatRupee(calcRenewAmount())}
              </span>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                disabled={renewBusy}
                onClick={() => handleRenew('Online')}
                className="btn-primary flex-1 py-2.5 text-sm cursor-pointer disabled:opacity-60"
              >
                Online pay karein
              </button>
              <button
                type="button"
                disabled={renewBusy}
                onClick={() => handleRenew('Cash')}
                className="btn-outline flex-1 py-2.5 text-sm cursor-pointer disabled:opacity-60"
              >
                Counter par cash dunga
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptPayment && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#161B18] rounded-2xl border border-[#263029] max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#263029] pb-3">
              <div>
                <p className="text-xs font-semibold text-[#8BE4B0] uppercase">
                  {settings.library_name}
                </p>
                <h3 className="text-lg font-bold text-[#F1F5F2]">Fee Receipt #{receiptPayment.id}</h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPayment(null)}
                className="p-1 text-[#A4B0A8] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#A4B0A8]">Student</span>
                <span className="font-medium text-[#F1F5F2]">{student.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A4B0A8]">Date</span>
                <span>{formatDateIndian(receiptPayment.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A4B0A8]">Plan</span>
                <span>
                  {receiptPayment.plan_label} ({receiptPayment.shift})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A4B0A8]">Mode</span>
                <span>{receiptPayment.mode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A4B0A8]">Status</span>
                <span className="font-semibold">
                  {receiptPayment.status === 'paid' ? 'Paid' : 'Pending Cash'}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#263029] pt-2 text-base font-bold">
                <span>Total</span>
                <span className="text-[#8BE4B0]">{formatRupee(receiptPayment.amount)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="btn-outline w-full py-2 text-sm cursor-pointer"
            >
              Print / Save PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
