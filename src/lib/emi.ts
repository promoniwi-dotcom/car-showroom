export interface EmiInput {
  carPricePkr: number;
  downPaymentPercent: number;
  tenureYears: number;
  annualInterestRate: number;
}

export interface YearlyAmortizationRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  remainingBalance: number;
}

export interface EmiCalculationResult {
  carPricePkr: number;
  downPaymentAmount: number;
  principalAmount: number;
  monthlyInstallment: number;
  totalInterest: number;
  totalPayableWithLoan: number;
  totalOutOfPocket: number;
  tenureMonths: number;
  schedule: YearlyAmortizationRow[];
}

export function calculateEmi(input: EmiInput): EmiCalculationResult {
  const carPricePkr = Math.max(0, Math.round(input.carPricePkr));
  const downPct = Math.min(80, Math.max(10, input.downPaymentPercent));
  const tenureYears = Math.min(7, Math.max(1, Math.round(input.tenureYears)));
  const annualRate = Math.max(0, input.annualInterestRate);

  const downPaymentAmount = Math.round((carPricePkr * downPct) / 100);
  const principalAmount = Math.max(0, carPricePkr - downPaymentAmount);
  const tenureMonths = tenureYears * 12;
  const monthlyRate = annualRate / 12 / 100;

  let monthlyInstallment = 0;
  if (principalAmount === 0) {
    monthlyInstallment = 0;
  } else if (monthlyRate === 0) {
    monthlyInstallment = principalAmount / tenureMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    monthlyInstallment = (principalAmount * monthlyRate * factor) / (factor - 1);
  }

  let balance = principalAmount;
  const schedule: YearlyAmortizationRow[] = [];
  let totalInterestExact = 0;

  for (let yr = 1; yr <= tenureYears; yr++) {
    let yearPrincipal = 0;
    let yearInterest = 0;

    for (let m = 1; m <= 12; m++) {
      if (balance <= 0) break;
      const interestForMonth = balance * monthlyRate;
      let principalForMonth = monthlyInstallment - interestForMonth;
      if (principalForMonth > balance || (yr === tenureYears && m === 12)) {
        principalForMonth = balance;
      }
      yearInterest += interestForMonth;
      yearPrincipal += principalForMonth;
      totalInterestExact += interestForMonth;
      balance = Math.max(0, balance - principalForMonth);
    }

    schedule.push({
      year: yr,
      principalPaid: Math.round(yearPrincipal),
      interestPaid: Math.round(yearInterest),
      totalPaid: Math.round(yearPrincipal + yearInterest),
      remainingBalance: Math.round(balance),
    });
  }

  const roundedMonthly = Math.round(monthlyInstallment);
  const totalInterest = Math.round(totalInterestExact);
  const totalPayableWithLoan = principalAmount + totalInterest;

  return {
    carPricePkr,
    downPaymentAmount,
    principalAmount,
    monthlyInstallment: roundedMonthly,
    totalInterest,
    totalPayableWithLoan,
    totalOutOfPocket: downPaymentAmount + totalPayableWithLoan,
    tenureMonths,
    schedule,
  };
}
