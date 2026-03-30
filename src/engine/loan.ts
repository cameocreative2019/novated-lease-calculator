// src/engine/loan.ts

/**
 * Standard PMT function
 * rate: annual rate percent (e.g. 7.5)
 * periods: total months
 * pv: present value (loan amount, usually negative)
 * fv: future value (residual, usually positive)
 * type: 0 (end of period), 1 (beginning)
 */
export const pmt = (rate: number, periods: number, pv: number, fv: number = 0, type: number = 0): number => {
  const r = rate / 100 / 12; // Monthly rate
  
  if (r === 0) return -(pv + fv) / periods;
  
  const pvif = Math.pow(1 + r, periods);
  let pmt = (r * (pv * pvif + fv)) / (pvif - 1);
  
  if (type === 1) pmt /= (1 + r);

  return -pmt;
};

/**
 * Calculates the interest rate per period.
 * Similar to Excel's RATE function.
 * Uses Newton-Raphson method.
 * * periods: Total months
 * payment: Monthly payment (negative)
 * present: Loan Amount (positive)
 * future: Residual/Balloon (negative - amount you still owe at end)
 */
export const rate = (periods: number, payment: number, present: number, future: number = 0, type: number = 0, guess: number = 0.01): number | null => {
  // Limits for the iteration
  const epsMax = 1e-10;
  const iterMax = 50;

  let y = 0;
  let y0 = 0;
  let y1 = 0;
  let x0 = 0;
  let x1 = 0;
  let f = 0;
  let i = 0;
  let rate = guess;

  if (Math.abs(rate) < epsMax) {
    y = present * (1 + periods * rate) + payment * (1 + rate * type) * periods + future;
  } else {
    f = Math.exp(periods * Math.log(1 + rate));
    y = present * f + payment * (1 + rate * type) * (f - 1) / rate + future;
  }

  y0 = present + payment * periods + future;
  y1 = present * f + payment * (1 + rate * type) * (f - 1) / rate + future;

  // Newton-Raphson iteration
  i = x0 = 0;
  x1 = rate;
  while ((Math.abs(y0 - y1) > epsMax) && (i < iterMax)) {
    rate = (y1 * x0 - y0 * x1) / (y1 - y0);
    x0 = x1;
    x1 = rate;

    if (Math.abs(rate) < epsMax) {
      y = present * (1 + periods * rate) + payment * (1 + rate * type) * periods + future;
    } else {
      f = Math.exp(periods * Math.log(1 + rate));
      y = present * f + payment * (1 + rate * type) * (f - 1) / rate + future;
    }

    y0 = y1;
    y1 = y;
    ++i;
  }
  
  // Return annual rate % (monthly rate * 12 * 100) if converged, else null
  return Math.abs(y0 - y1) > epsMax ? null : rate * 12 * 100;
};