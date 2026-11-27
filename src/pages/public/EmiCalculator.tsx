import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { carsService, inquiriesService } from '../../services/api';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useToast } from '../../hooks/useToast';
import { calculateEmi } from '../../lib/emi';
import { formatPKR, isValidPakistaniPhone, normalizePakistaniPhone } from '../../lib/format';
import { Modal } from '../../components/ui/Modal';
import type { Car } from '../../types/database';

export default function EmiCalculator() {
  const [searchParams] = useSearchParams();
  const carSlugParam = searchParams.get('car') || '';
  const { siteSettings } = useSiteSettings();
  const { showToast } = useToast();

  const [cars, setCars] = useState<Car[]>([]);
  const [selectedCarId, setSelectedCarId] = useState<string>('');
  const [carPrice, setCarPrice] = useState<number>(8_500_000);
  const [downPercent, setDownPercent] = useState<number>(30);
  const [tenureYears, setTenureYears] = useState<number>(5);
  const [interestRate, setInterestRate] = useState<number>(siteSettings.default_interest_rate);

  const [applyOpen, setApplyOpen] = useState(false);
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('+92');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'EMI & Auto Financing Calculator — Elite Motors';
    setInterestRate(siteSettings.default_interest_rate);
  }, [siteSettings.default_interest_rate]);

  useEffect(() => {
    carsService.list({ limit: 50 }).then((res) => {
      setCars(res.items);
      if (carSlugParam) {
        const match = res.items.find((c) => c.slug === carSlugParam);
        if (match) {
          setSelectedCarId(match.id);
          setCarPrice(match.price_pkr);
        }
      }
    });
  }, [carSlugParam]);

  const result = useMemo(
    () =>
      calculateEmi({
        carPricePkr: carPrice,
        downPaymentPercent: downPercent,
        tenureYears,
        annualInterestRate: interestRate,
      }),
    [carPrice, downPercent, tenureYears, interestRate]
  );

  const principalShare =
    result.totalPayableWithLoan > 0
      ? Math.round((result.principalAmount / result.totalPayableWithLoan) * 100)
      : 100;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const principalStroke = (principalShare / 100) * circumference;

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normPhone = normalizePakistaniPhone(inqPhone);
    if (!inqName.trim() || !isValidPakistaniPhone(normPhone)) {
      showToast('Enter your name and valid Pakistani phone (+923XXXXXXXXX).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await inquiriesService.submit({
        p_car_id: selectedCarId || null,
        p_name: inqName.trim(),
        p_phone: normPhone,
        p_subject: 'bank_financing_emi',
        p_message: `EMI Financing Inquiry: Price ${formatPKR(carPrice)}, ${downPercent}% down, ${tenureYears} years @ ${interestRate}% (${formatPKR(result.monthlyInstallment)}/mo).`,
      });
      setApplyOpen(false);
      setInqName('');
      setInqPhone('+92');
      showToast('Financing inquiry sent! Our finance desk will contact you.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Could not send inquiry.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-14">
      <div className="mb-8">
        <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#F5F2EA]">EMI &amp; Installment Calculator</h1>
        <p className="text-sm text-[#9A978F] mt-2">
          Plan monthly PKR installments with an adjustable down payment, tenure, and annual bank markup rate.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls */}
        <div className="lg:col-span-6 p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-6">
          <div>
            <label htmlFor="emi-car" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
              Prefill from Showroom Vehicle (Optional)
            </label>
            <select
              id="emi-car"
              value={selectedCarId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedCarId(id);
                const found = cars.find((c) => c.id === id);
                if (found) setCarPrice(found.price_pkr);
              }}
              className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            >
              <option value="">Custom Vehicle Price</option>
              {cars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} — {formatPKR(c.price_pkr)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="emi-price" className="font-semibold text-[#9A978F]">Vehicle Price (PKR)</label>
              <span className="font-bold text-[#C9A24B] tabular-nums" dir="ltr">{formatPKR(carPrice)}</span>
            </div>
            <input
              id="emi-price"
              type="number"
              min={500000}
              step={50000}
              value={carPrice}
              onChange={(e) => setCarPrice(Number(e.target.value) || 0)}
              className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA] tabular-nums"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="emi-down" className="font-semibold text-[#9A978F]">Down Payment ({downPercent}%)</label>
              <span className="font-bold text-[#F5F2EA] tabular-nums" dir="ltr">{formatPKR(result.downPaymentAmount)}</span>
            </div>
            <input
              id="emi-down"
              type="range"
              min={15}
              max={70}
              step={1}
              value={downPercent}
              onChange={(e) => setDownPercent(Number(e.target.value))}
              className="w-full accent-[#C9A24B] mb-2"
            />
            <div className="flex items-center gap-2">
              <label htmlFor="emi-down-pkr" className="text-[11px] text-[#9A978F] whitespace-nowrap">
                Down Payment Amount (PKR)
              </label>
              <input
                id="emi-down-pkr"
                type="number"
                min={0}
                max={Math.max(0, carPrice)}
                step={50000}
                value={Math.round(result.downPaymentAmount)}
                onChange={(e) => {
                  const raw = Number(e.target.value) || 0;
                  if (carPrice <= 0) return;
                  const pct = Math.min(85, Math.max(0, Math.round((raw / carPrice) * 100)));
                  setDownPercent(pct);
                }}
                className="flex-1 h-9 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-xs text-[#F5F2EA] tabular-nums"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#9A978F] mb-2">Loan Duration (Years)</span>
            <div className="grid grid-cols-7 gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setTenureYears(yr)}
                  className={`py-2.5 rounded-xl border text-xs font-semibold tabular-nums ${
                    tenureYears === yr
                      ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                      : 'bg-[#0B0B0C] border-[#2A2A2E] text-[#F5F2EA]'
                  }`}
                >
                  {yr}Y
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="emi-rate" className="font-semibold text-[#9A978F]">Annual Interest / Markup Rate (%)</label>
              <span className="font-bold text-[#F5F2EA] tabular-nums">{interestRate.toFixed(2)}%</span>
            </div>
            <input
              id="emi-rate"
              type="number"
              min={0}
              max={35}
              step={0.25}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value) || 0)}
              className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA] tabular-nums"
            />
          </div>
        </div>

        {/* Live Output & Donut Chart */}
        <div className="lg:col-span-6 p-6 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-label="Principal vs Interest Donut Chart">
                <circle cx="70" cy="70" r={radius} fill="none" stroke="#2A2A2E" strokeWidth="16" />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#E0A93B"
                  strokeWidth="16"
                  strokeDasharray={`${circumference} ${circumference}`}
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#C9A24B"
                  strokeWidth="16"
                  strokeDasharray={`${principalStroke} ${circumference}`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] text-[#9A978F]">Principal</span>
                <span className="text-sm font-bold text-[#F5F2EA] tabular-nums">{principalShare}%</span>
              </div>
            </div>

            <div className="flex-1 space-y-3 text-center sm:text-start">
              <div>
                <div className="text-xs text-[#9A978F]">Estimated Monthly Installment</div>
                <div className="text-3xl font-bold text-[#C9A24B] tabular-nums" dir="ltr">
                  {formatPKR(result.monthlyInstallment)}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div>
                  <div className="text-[#9A978F]">Loan Principal</div>
                  <div className="font-semibold text-[#F5F2EA] tabular-nums" dir="ltr">{formatPKR(result.principalAmount)}</div>
                </div>
                <div>
                  <div className="text-[#9A978F]">Total Interest</div>
                  <div className="font-semibold text-[#E0A93B] tabular-nums" dir="ltr">{formatPKR(result.totalInterest)}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[#9A978F]">Total Loan Payable ({result.tenureMonths} months)</div>
                  <div className="font-semibold text-[#F5F2EA] tabular-nums" dir="ltr">{formatPKR(result.totalPayableWithLoan)}</div>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setApplyOpen(true)}
            className="w-full h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A]"
          >
            Apply / Inquire for This Plan
          </button>

          <p className="text-[11px] text-[#9A978F]">
            Disclaimer: Figures shown are indicative estimates only and subject to formal bank credit approval, Kibor fluctuations, and insurance/tracker charges.
          </p>
        </div>
      </div>

      {/* Yearly Amortization Table */}
      <div className="mt-10 rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-x-auto">
        <div className="px-6 py-4 border-b border-[#2A2A2E]">
          <h2 className="font-serif text-xl font-semibold text-[#F5F2EA]">Yearly Amortization Schedule</h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#1A1A1D] text-xs text-[#9A978F]">
            <tr>
              <th className="px-6 py-3">Year</th>
              <th className="px-6 py-3">Principal Paid</th>
              <th className="px-6 py-3">Interest Paid</th>
              <th className="px-6 py-3">Total Annual Payment</th>
              <th className="px-6 py-3">Remaining Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2A2E] tabular-nums">
            {result.schedule.map((row) => (
              <tr key={row.year}>
                <td className="px-6 py-3.5 font-semibold">Year {row.year}</td>
                <td className="px-6 py-3.5">{formatPKR(row.principalPaid)}</td>
                <td className="px-6 py-3.5 text-[#E0A93B]">{formatPKR(row.interestPaid)}</td>
                <td className="px-6 py-3.5">{formatPKR(row.totalPaid)}</td>
                <td className="px-6 py-3.5 text-[#3DBE7A]">{formatPKR(row.remainingBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="Financing & EMI Inquiry">
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <p className="text-xs text-[#9A978F]">
            Estimated plan: <strong className="text-[#C9A24B]">{formatPKR(result.monthlyInstallment)}/mo</strong> for {tenureYears} years.
          </p>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Full Name *</label>
            <input type="text" required value={inqName} onChange={(e) => setInqName(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Phone (+92) *</label>
            <input type="tel" required dir="ltr" value={inqPhone} onChange={(e) => setInqPhone(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <button type="submit" disabled={submitting} className="w-full h-11 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
            {submitting ? 'Sending...' : 'Request Bank Financing Call'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
