import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Lock, X, Sparkles, ShieldCheck } from 'lucide-react';
import { apiRequest, formatRupee } from '../lib/api';

export default function PlansJoin({ settings, occupancy, onSuccessJoin, onBackHome }) {
  const [planType, setPlanType] = useState('monthly_shift');
  const [shift, setShift] = useState('Morning');
  const [includeLocker, setIncludeLocker] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [examGoal, setExamGoal] = useState('');
  const [pin, setPin] = useState('1234');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [upiModalOpen, setUpiModalOpen] = useState(false);

  const prices = useMemo(() => {
    const monthlyShift = Number(settings.price_monthly_shift || 700);
    const monthlyFull = Number(settings.price_monthly_full || 1200);
    const quarterly = Number(settings.price_quarterly || 1900);
    const regFee = Number(settings.registration_fee || 100);
    const deposit = Number(settings.security_deposit || 300);
    const lockerMonthly = Number(settings.locker_fee || 150);

    const months = planType === 'quarterly' ? 3 : 1;
    let baseFee = monthlyShift;
    if (planType === 'monthly_full') baseFee = monthlyFull;
    if (planType === 'quarterly') baseFee = quarterly;

    const lockerFee = includeLocker ? lockerMonthly * months : 0;
    const total = baseFee + regFee + deposit + lockerFee;

    return {
      monthlyShift,
      monthlyFull,
      quarterly,
      regFee,
      deposit,
      lockerMonthly,
      lockerFee,
      baseFee,
      total,
      months,
    };
  }, [settings, planType, includeLocker]);

  const effectiveShift = planType === 'monthly_full' ? 'Full Day' : shift;

  const validateForm = () => {
    if (!name.trim()) {
      setError('Kripya apna poora naam daalein.');
      return false;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Kripya sahi 10-digit WhatsApp/mobile number daalein.');
      return false;
    }
    setError('');
    return true;
  };

  const submitJoin = async (paymentMode) => {
    if (!validateForm()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/public/join', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          pin: pin.trim() || '1234',
          exam_goal: examGoal.trim() || 'Competitive Exam',
          plan_type: planType,
          shift: effectiveShift,
          include_locker: includeLocker,
          payment_mode: paymentMode,
        }),
      });
      setUpiModalOpen(false);
      onSuccessJoin(res.student, paymentMode);
    } catch (err) {
      setError(err.message);
      setUpiModalOpen(false);
    } finally {
      setLoading(false);
    }
  };

  const handleOnlineClick = () => {
    if (validateForm()) {
      setUpiModalOpen(true);
    }
  };

  const upiUri = `upi://pay?pa=${encodeURIComponent(
    settings.upi_id || 'urbanlibrary.dhanbad@upi'
  )}&pn=${encodeURIComponent('The Urban Library Dhanbad')}&am=${prices.total}&cu=INR`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#F1F5F2]">Apna plan chuniye</h1>
          <p className="text-[15px] text-[#A4B0A8] mt-1">Monthly ya 3 mahine se zyada</p>
        </div>
        <button
          type="button"
          onClick={onBackHome}
          className="text-sm text-[#7CC0FF] font-medium hover:underline self-start sm:self-auto cursor-pointer"
        >
          ← Back to Home
        </button>
      </div>

      {/* 3 Plan Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setPlanType('monthly_shift')}
          className={`text-left p-5 cursor-pointer transition-all ${
            planType === 'monthly_shift' ? 'card-selected' : 'card-surface hover:border-[#3B5242]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-[#B0A99F]">Monthly · Shift wise</span>
            {planType === 'monthly_shift' && <Check size={16} className="text-[#F0B04A]" />}
          </div>
          <p className="text-[22px] font-bold text-[#F1F5F2] mt-1.5">
            {formatRupee(prices.monthlyShift)}
          </p>
          <p className="text-xs text-[#707D74] mt-1">8 ghante daily · Morning ya Evening</p>
        </button>

        <button
          type="button"
          onClick={() => setPlanType('monthly_full')}
          className={`text-left p-5 cursor-pointer transition-all ${
            planType === 'monthly_full' ? 'card-selected' : 'card-surface hover:border-[#3B5242]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-[#B0A99F]">Monthly · Full day</span>
            {planType === 'monthly_full' && <Check size={16} className="text-[#F0B04A]" />}
          </div>
          <p className="text-[22px] font-bold text-[#F1F5F2] mt-1.5">
            {formatRupee(prices.monthlyFull)}
          </p>
          <p className="text-xs text-[#707D74] mt-1">16 ghante daily · 6 AM – 10 PM</p>
        </button>

        <button
          type="button"
          onClick={() => setPlanType('quarterly')}
          className={`text-left p-5 cursor-pointer transition-all relative ${
            planType === 'quarterly' ? 'card-selected' : 'card-surface hover:border-[#3B5242]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-[#A4B0A8]">3 mahine ya zyada</span>
            <span className="text-[11px] font-semibold bg-[#E5A038] text-[#0D0C0B] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
              <Sparkles size={10} /> Bachat
            </span>
          </div>
          <p className="text-[22px] font-bold text-[#F1F5F2] mt-1.5">
            {formatRupee(prices.quarterly)}
          </p>
          <p className="text-xs text-[#707D74] mt-1">3 months shift wise (Save ₹200)</p>
        </button>
      </div>

      {/* Shift selection */}
      <div className="space-y-3">
        <h2 className="text-[17px] font-semibold text-[#F1F5F2]">Shift</h2>
        {planType === 'monthly_full' ? (
          <div className="card-selected p-5 flex items-center justify-between">
            <div>
              <p className="text-[13px] text-[#A4B0A8]">Full Day Access</p>
              <p className="text-[19px] font-bold text-[#F1F5F2] mt-0.5">
                {settings.full_timing || '6:00 AM – 10:00 PM'}
              </p>
            </div>
            <span className="text-xs font-medium text-[#F0B04A] bg-[#121110] px-3 py-1 rounded-full border border-[#E5A038]/40">
              Dono shifts included
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setShift('Morning')}
              className={`text-left p-5 cursor-pointer transition-all ${
                shift === 'Morning' ? 'card-selected' : 'card-surface hover:border-[#3B5242]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[#A4B0A8]">Morning</span>
                <span className="text-xs text-[#F0B04A] font-medium">
                  {occupancy.morning_available} seats khali
                </span>
              </div>
              <p className="text-[19px] font-bold text-[#F1F5F2] mt-1">
                {settings.morning_timing || '6:00 AM – 2:00 PM'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setShift('Evening')}
              className={`text-left p-5 cursor-pointer transition-all ${
                shift === 'Evening' ? 'card-selected' : 'card-surface hover:border-[#3B5242]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[#A4B0A8]">Evening</span>
                <span className="text-xs text-[#7CC0FF] font-medium">
                  {occupancy.evening_available} seats khali
                </span>
              </div>
              <p className="text-[19px] font-bold text-[#F1F5F2] mt-1">
                {settings.evening_timing || '2:00 PM – 10:00 PM'}
              </p>
            </button>
          </div>
        )}
      </div>

      {/* Charges */}
      <div className="space-y-3">
        <h2 className="text-[17px] font-semibold text-[#F1F5F2]">Charges</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-surface p-5">
            <p className="text-[13px] text-[#A4B0A8]">Registration fee</p>
            <p className="text-[20px] font-bold text-[#F1F5F2] mt-1">
              {formatRupee(prices.regFee)}
            </p>
            <p className="text-xs text-[#707D74] mt-1">One-time joining charge</p>
          </div>

          <div className="card-surface p-5">
            <p className="text-[13px] text-[#A4B0A8]">Security deposit</p>
            <p className="text-[20px] font-bold text-[#F1F5F2] mt-1">
              {formatRupee(prices.deposit)}
            </p>
            <p className="text-xs text-[#707D74] mt-1">100% refundable on leaving</p>
          </div>

          <button
            type="button"
            onClick={() => setIncludeLocker((v) => !v)}
            className={`text-left p-5 cursor-pointer transition-all ${
              includeLocker ? 'card-selected' : 'card-surface hover:border-[#3B5242]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#A4B0A8] inline-flex items-center gap-1">
                <Lock size={13} /> Locker (optional)
              </span>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  includeLocker
                    ? 'bg-[#E5A038] text-[#0D0C0B]'
                    : 'bg-[#26221E] text-[#B0A99F]'
                }`}
              >
                {includeLocker ? 'Added' : 'Click to add'}
              </span>
            </div>
            <p className="text-[20px] font-bold text-[#F1F5F2] mt-1">
              {formatRupee(prices.lockerMonthly)}
              <span className="text-xs font-normal text-[#A4B0A8]">/mahina</span>
            </p>
            <p className="text-xs text-[#707D74] mt-1">
              {occupancy.available_lockers} lockers khali hain
            </p>
          </button>
        </div>
      </div>

      {/* Student Details & Summary */}
      <div className="card-surface p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#263029] pb-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[#F1F5F2]">Aapki details</h3>
            <p className="text-xs text-[#A4B0A8]">
              Admission ke baad isi mobile number se Student Portal login hoga
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-[#B0A99F]">Total payable</p>
            <p className="text-2xl font-bold text-[#F0B04A]">{formatRupee(prices.total)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#A4B0A8] mb-1">Poora Naam *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Kumar"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] placeholder:text-[#5F6C63] text-sm focus:outline-none focus:border-[#3B8259]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
              WhatsApp / Mobile *
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit number"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] placeholder:text-[#5F6C63] text-sm focus:outline-none focus:border-[#3B8259]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
              Exam Target (optional)
            </label>
            <input
              type="text"
              value={examGoal}
              onChange={(e) => setExamGoal(e.target.value)}
              placeholder="e.g. BPSC, SSC, NEET"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] placeholder:text-[#5F6C63] text-sm focus:outline-none focus:border-[#3B8259]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A4B0A8] mb-1">
              Login PIN (4 digits)
            </label>
            <input
              type="text"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="1234"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#2B362F] bg-[#111513] text-[#F1F5F2] placeholder:text-[#5F6C63] text-sm focus:outline-none focus:border-[#3B8259]"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-950/60 border border-red-800/60 text-xs text-red-300 font-medium">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={handleOnlineClick}
            className="btn-primary px-6 py-2.5 text-[14px] cursor-pointer disabled:opacity-60"
          >
            Online pay karein ({formatRupee(prices.total)})
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => submitJoin('Cash')}
            className="btn-outline px-5 py-2.5 text-[14px] cursor-pointer disabled:opacity-60"
          >
            Counter par cash dunga
          </button>
        </div>
      </div>

      {/* UPI Payment Modal */}
      {upiModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#171513] rounded-2xl border border-[#2A2521] max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#F4F2EE]">UPI se Online Pay karein</h3>
                <p className="text-xs text-[#B0A99F]">GPay, PhonePe, Paytm ya BHIM scan karein</p>
              </div>
              <button
                type="button"
                onClick={() => setUpiModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#221E1B] text-[#B0A99F] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-[#0D0C0B] rounded-xl p-5 flex flex-col items-center gap-3 border border-[#2A2521]">
              <div className="bg-white p-3 rounded-xl">
                <QRCodeSVG value={upiUri} size={160} fgColor="#1D6FD1" />
              </div>
              <p className="text-xl font-bold text-[#F4F2EE]">{formatRupee(prices.total)}</p>
              <p className="text-xs text-[#7CC0FF] font-mono bg-[#171513] px-3 py-1 rounded-full border border-[#2A2521]">
                {settings.upi_id || 'urbanlibrary.dhanbad@upi'}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#B0A99F]">
              <ShieldCheck size={16} className="text-[#F0B04A] shrink-0" />
              <span>Payment confirm hote hi aapki membership turant active ho jayegi.</span>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => submitJoin('Online')}
                className="btn-primary flex-1 py-2.5 text-sm cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Processing...' : 'Haan, Pay kar diya'}
              </button>
              <button
                type="button"
                onClick={() => setUpiModalOpen(false)}
                className="btn-outline px-4 py-2.5 text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
