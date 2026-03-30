// src/pages/Calculator.tsx
import { useEffect, useState } from 'react';
import { Car, Zap, Calculator as CalcIcon, Wallet, Settings, Info, Share2, FileText, HelpCircle, AlertCircle, CalendarClock, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useCalculatorStore } from '../state/store';
import { useCalculator } from '../hooks/useCalculator';
import { encodeStateToUrl } from '../state/url-manager';

import { InputGroup } from '../components/ui/InputGroup';
import { NumberInput } from '../components/ui/NumberInput';
import { ComplianceCheck } from '../components/ui/ComplianceCheck';
import { ResultCard } from '../components/calculator/ResultCard';
import { ComparisonTable } from '../components/calculator/ComparisonTable';
import { SankeyDiagram } from '../components/calculator/SankeyDiagram';
import { DownloadResultsButton } from '../components/calculator/DownloadResultsButton';
import { Tooltip } from '../components/ui/Tooltip';

export default function CalculatorPage() {
  const store = useCalculatorStore();
  const { results, calculateRateFromPayment, getCalculatedStructure } = useCalculator();

  // Accordion State (persisted in store for share links)
  const activeSection = store.activeInputSection;
  const setActiveSection = store.setActiveInputSection;
  const [existingVehicleHighlight, setExistingVehicleHighlight] = useState(false);

  // Auto-expand and highlight "Existing Vehicle" when "Keep Current" is toggled on
  useEffect(() => {
    if (store.showKeepCurrent) {
      setActiveSection('existing');
      setExistingVehicleHighlight(true);
      const timer = setTimeout(() => setExistingVehicleHighlight(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [store.showKeepCurrent]);

  const toggleSection = (section: string) => {
    setActiveSection(activeSection === section ? null : section);
  };

  const toFreq = (total: number) => total / store.displayFreq;
  const freqLabel = { 52: 'Weekly', 26: 'Fortnightly', 12: 'Monthly', 1: 'Annual' }[store.displayFreq];

  const handleShare = () => {
    const hash = encodeStateToUrl(store);
    const url = `${window.location.origin}${window.location.pathname}#${hash}`;
    navigator.clipboard.writeText(url);
    alert("Scenario link copied to clipboard!");
  };

  // Re-calculate rate when ANY of the 3 Pillars change
  useEffect(() => {
    if (store.financeCalcMode === 'payment' && store.quotedPayment > 0) {
      const solvedRate = calculateRateFromPayment(store.quotedPayment);
      if (solvedRate !== null) {
        store.setLeaseRate(Number(solvedRate.toFixed(2)));
      }
    }
  }, [
    store.financeCalcMode,
    store.quotedPayment,
    store.quoteAmountFinanced, // Trigger on override change
    store.quoteResidual,       // Trigger on override change

    // Dependencies that might affect the "Calculated" fallback if overrides are null
    store.carPrice,
    store.leaseTerm,
    store.employerPassesGst,
    store.isDealerPurchase,
    store.establishmentFee,
    store.financeEstablishmentFee
  ]);


  const calculatedResidual = results.scenarios.lease.breakdown.residualOrBalloon;
  const existingTotal = store.existingRego + store.existingInsurance + store.existingFuel + store.existingMaintenance;

  const isMonthlyBudget = store.leaseRunningCostFreq === 'monthly';
  const budgetScaler = isMonthlyBudget ? 12 : 1;
  const budgetLabel = isMonthlyBudget ? 'Mo' : 'Yr';

  const leaseBudgetTotalAnnual = store.leaseRunningCostMethod === 'total'
    ? store.leaseTotalBudget
    : store.leaseRego + store.leaseInsurance + store.leaseMaintenance + store.leaseTyres + store.leaseElectricity;

  const leaseBreakdown = results.scenarios.lease.breakdown;
  const annualFinancePayment = (leaseBreakdown.principalTotal + leaseBreakdown.interestTotal) / store.leaseTerm;
  const financeDisplay = annualFinancePayment / 12;

  const equityGainTotal = leaseBreakdown.assetValueAtEnd - leaseBreakdown.residualOrBalloon;
  const profitTotal = leaseBreakdown.chargingDelta;

  const leaseTotalCashflow = results.scenarios.lease.totalCost + equityGainTotal;
  const leaseWeeklyCashflow = leaseTotalCashflow / store.leaseTerm / 52;

  const weeklyProfit = (profitTotal / store.leaseTerm) / 52;


  // Get theoretical structure for placeholders
  const baseStructure = getCalculatedStructure();

  // Helper to force 2 decimal places on default values 
  const formatMoney = (val: number) => Number(val.toFixed(2));

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-800 font-sans lg:overflow-hidden">

      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur border-b border-slate-200 shadow-sm flex-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Car className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
              Novated Lease Calculator
            </h1>
            <p className="text-slate-500 mt-1 text-xs sm:text-sm hidden sm:block">
              100% Client-Side. No data tracking.
              <Link to="/assumptions" className="text-blue-600 hover:underline ml-1 inline-flex items-center">
                View Assumptions <Info className="w-3 h-3 ml-0.5" />
              </Link>
              <span className="mx-1 text-slate-300">|</span>
              <Link to="/calculations" className="text-emerald-600 hover:underline inline-flex items-center">
                View Live Calculations <CalcIcon className="w-3 h-3 ml-0.5" />
              </Link>
            </p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto justify-end">
            <button onClick={handleShare} className="bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg shadow-sm hover:bg-slate-50 transition-colors" title="Share Scenario">
              <Share2 className="w-4 h-4" />
            </button>
            <DownloadResultsButton results={results} inputs={store} />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 lg:overflow-hidden w-full max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-8 lg:h-full">

          {/* LEFT COLUMN: INPUTS */}
          <div className="lg:col-span-4 lg:h-full lg:overflow-y-auto p-4 sm:p-6 lg:py-8 lg:pl-8 lg:pr-2 space-y-4 scrollbar-thin">

            {/* NEW: Financial Year & Policy Selector */}
            <InputGroup
              title="Tax & Policy Settings"
              icon={CalendarClock}
              isOpen={activeSection === 'tax'}
              onToggle={() => toggleSection('tax')}
            >
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">
                  Legislation Mode
                </label>
                <div className="flex flex-col gap-1">
                  <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                    {(['fy24_25', 'hybrid', 'fy25_26'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => store.setFinancialYearMode(mode)}
                        className={`flex-1 py-2 text-[10px] sm:text-xs font-medium rounded-md transition-all ${store.financialYearMode === mode
                          ? 'bg-white shadow text-blue-700 ring-1 ring-black/5'
                          : 'text-slate-500 hover:text-slate-700'
                          }`}
                      >
                        {mode === 'fy24_25' && 'FY 24/25'}
                        {mode === 'fy25_26' && 'FY 25/26'}
                        {mode === 'hybrid' && 'Hybrid (Start Now)'}
                      </button>
                    ))}
                  </div>
                  <div className="bg-blue-50/50 border border-blue-100 rounded-md p-2 mt-1">
                    <p className="text-[10px] text-blue-800 leading-relaxed">
                      {store.financialYearMode === 'fy24_25' && "Uses current tax rates and HECS slab system. Ideal for leases ending before July 2025."}
                      {store.financialYearMode === 'fy25_26' && "Applies 'Universities Accord' reforms (Marginal HECS) and stricter 3.5L/100km LCT rules. Warning: PHEV FBT exemption is expired."}
                      {store.financialYearMode === 'hybrid' && "Models a lease starting today: Year 1 uses current rules; Years 2+ transition to reforms. Locks in PHEV exemption via grandfathering."}
                    </p>
                  </div>
                </div>
              </div>
            </InputGroup>

            <InputGroup
              title="Personal Details"
              icon={Wallet}
              isOpen={activeSection === 'personal'}
              onToggle={() => toggleSection('personal')}
            >
              <NumberInput label="Annual Salary" value={store.salary} onChange={store.setSalary} />

              <div className="flex items-center justify-between bg-slate-50 p-2 rounded-md mb-3 border border-slate-100">
                <div className="flex items-center gap-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Super Calc Base</label>
                  <Tooltip content="Original Salary: Employer pays Super on your full salary (Standard).&#10;&#10;Reduced Salary: Employer pays Super on your salary AFTER lease deductions. You lose ~11.5-12% of the lease cost in Super contributions.">
                    <HelpCircle className="w-3 h-3 text-slate-400 cursor-help hover:text-blue-500 transition-colors" />
                  </Tooltip>
                </div>
                <div className="flex bg-white rounded border border-slate-200 overflow-hidden">
                  <button
                    onClick={() => store.setSupercalcMethod('pre_tax')}
                    className={`px-2 py-1 text-[10px] font-medium ${store.supercalcMethod === 'pre_tax' ? 'bg-blue-100 text-blue-700' : 'text-slate-500'}`}
                  >
                    Original Salary
                  </button>
                  <button
                    onClick={() => store.setSupercalcMethod('post_tax')}
                    className={`px-2 py-1 text-[10px] font-medium ${store.supercalcMethod === 'post_tax' ? 'bg-blue-100 text-blue-700' : 'text-slate-500'}`}
                  >
                    Reduced Salary
                  </button>
                </div>
              </div>

              <div className="bg-slate-100 p-3 rounded-lg flex flex-col gap-3">
                <NumberInput
                  label="HECS/HELP Debt Balance"
                  value={store.hecsDebt}
                  onChange={store.setHecsDebt}
                  tooltip="Enter 0 if you have no HECS/HELP debt. If you have a balance, repayments will be calculated until the debt is cleared."
                />
              </div>


              {store.showCash && (
                <div className="mt-2">
                  <NumberInput
                    label="Mortgage Offset Rate (%)"
                    value={store.investmentRate}
                    onChange={store.setInvestmentRate}
                    step={0.1}
                    prefix="%"
                    tooltip="Interest rate saved on your home loan. Used to calculate the 'opportunity cost' of using cash."
                  />
                </div>
              )}
            </InputGroup>

            <InputGroup
              title="Target Vehicle"
              icon={Zap}
              isOpen={activeSection === 'vehicle'}
              onToggle={() => toggleSection('vehicle')}
            >
              <NumberInput label="Drive Away Price" value={store.carPrice} onChange={store.setCarPrice} />

              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Vehicle Type</label>
                <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                  {(['electric', 'hybrid', 'ice'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => store.setVehicleType(type)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded capitalize transition-all ${store.vehicleType === type
                        ? 'bg-white shadow text-blue-700'
                        : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                      {type === 'ice' ? 'Petrol/Diesel' : type}
                    </button>
                  ))}
                </div>
              </div>

              {/* EV Specific Inputs */}
              {store.vehicleType === 'electric' && (
                <div className="space-y-3 mb-4 animate-in fade-in slide-in-from-left-2">
                  <NumberInput
                    label="Efficiency (Wh/km)"
                    value={store.efficiencyWhPerKm}
                    onChange={store.setEfficiencyWhPerKm}
                    step={1}
                    tooltip="Tesla Model 3/Y is usually 140-165. Affects Cash/Loan running costs AND Lease 'Charging Delta' (taxable profit/loss)."
                  />

                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-2">
                    <div className="text-xs font-semibold text-blue-800 uppercase mb-1">FBT Exemption Checks</div>

                    <ComplianceCheck
                      label="First used after July 1st 2022"
                      checked={store.fbtFirstUsedCheck}
                      onChange={store.setFbtFirstUsedCheck}
                      tooltip="Vehicle must have been first held and used on or after 1 July 2022."
                    />

                    {store.fbtFirstUsedCheck && (
                      <div className="animate-in fade-in slide-in-from-top-1">
                        <ComplianceCheck
                          label="Original RRP under $91,387"
                          checked={store.fbtLctThresholdCheck}
                          onChange={store.setFbtLctThresholdCheck}
                          tooltip="This threshold condition applies to the vehicle's new price, regardless of its age or current market value."
                        />
                      </div>
                    )}

                    {store.fbtFirstUsedCheck && store.fbtLctThresholdCheck ? (
                      <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium mt-1 bg-emerald-50 p-2 rounded border border-emerald-100">
                        <Zap className="w-3.5 h-3.5 fill-emerald-700" />
                        FBT Exemption Applied
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mt-1 bg-slate-100 p-2 rounded border border-slate-200">
                        <Info className="w-3.5 h-3.5" />
                        Standard FBT Rules Apply
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Hybrid / ICE Inputs */}
              {store.vehicleType !== 'electric' && (
                <div className="mb-4 animate-in fade-in slide-in-from-right-2">
                  <NumberInput
                    label="Fuel Efficiency (L/100km)"
                    value={store.efficiencyLPer100Km}
                    onChange={store.setEfficiencyLPer100Km}
                    step={0.1}
                    tooltip="Combined cycle fuel consumption. Affects Cash/Loan running costs ONLY. Does NOT affect Lease budget (set manually)."
                  />
                </div>
              )}

              <ComplianceCheck label="Purchased from Dealer?" checked={store.isDealerPurchase} onChange={store.setIsDealerPurchase} warningIfOff="No GST Claim" />
            </InputGroup>

            <InputGroup
              title="Lease Finance Details"
              icon={FileText}
              isOpen={activeSection === 'finance'}
              onToggle={() => toggleSection('finance')}
            >

              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Lease Term</label>
                <select value={store.leaseTerm} onChange={(e) => store.setLeaseTerm(Number(e.target.value))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500">
                  {[1, 2, 3, 4, 5].map(y => <option key={y} value={y}>{y} Years</option>)}
                </select>
              </div>

              <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 mb-4">
                <button
                  onClick={() => store.setFinanceCalcMode('rate')}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded transition-all ${store.financeCalcMode === 'rate'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'}`}
                >
                  I have a Rate
                </button>
                <button
                  onClick={() => store.setFinanceCalcMode('payment')}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded transition-all ${store.financeCalcMode === 'payment'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'}`}
                >
                  I have a Quote
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Lease Rate */}
                <NumberInput
                  label="Lease Rate (%)"
                  value={store.leaseRate}
                  onChange={store.setLeaseRate}
                  step={0.1}
                  prefix="%"
                  disabled={store.financeCalcMode === 'payment'}
                  tooltip={store.financeCalcMode === 'payment'
                    ? "Calculated from your Quote details (Implied Rate)."
                    : "This is the effective interest rate. Lease quotes often use a lower 'nominal' rate but hide fees."}
                />

                {/* 2. Monthly Payment */}
                <NumberInput
                  label="Monthly Finance Payment"
                  value={store.financeCalcMode === 'payment' ? store.quotedPayment : financeDisplay}
                  onChange={store.setQuotedPayment}
                  prefix="$"
                  disabled={store.financeCalcMode === 'rate'}
                  tooltip={store.financeCalcMode === 'rate'
                    ? "Calculated based on the Rate, Price, and Residual."
                    : "Enter the MONTHLY finance rental amount from your quote. Do NOT include budgets/running costs here."}
                />

                {/* 3. Amount Financed */}
                <div>
                  <NumberInput
                    label="Amount Financed"
                    // In Rate mode: Show calculated structure. In Quote mode: Show override OR calculated default
                    value={store.financeCalcMode === 'rate'
                      ? baseStructure.amountToFinance
                      : ((store.quoteAmountFinanced && store.quoteAmountFinanced > 0) ? store.quoteAmountFinanced : formatMoney(baseStructure.amountToFinance))}
                    onChange={store.setQuoteAmountFinanced}
                    prefix="$"
                    disabled={store.financeCalcMode === 'rate'}
                    tooltip="The total 'Principal' or 'Loan Amount'. In Quote mode, you can override this if your quote includes hidden fees."
                  />
                  {store.financeCalcMode === 'payment' && (store.quoteAmountFinanced === null || store.quoteAmountFinanced === 0) && (
                    <div className="text-[9px] text-slate-400 mt-1 text-right italic">Using Calculated Default</div>
                  )}
                </div>

                {/* 4. Residual Value */}
                <div>
                  <NumberInput
                    label="Residual (Inc GST)"
                    // In Rate mode: Show calculated residual. In Quote mode: Show override OR calculated default
                    value={store.financeCalcMode === 'rate'
                      ? calculatedResidual
                      : ((store.quoteResidual && store.quoteResidual > 0) ? store.quoteResidual : formatMoney(baseStructure.residualAmountIncGst))}
                    onChange={store.setQuoteResidual}
                    prefix="$"
                    disabled={store.financeCalcMode === 'rate'}
                    tooltip="The balloon payment at the end. In Quote mode, you can override this if your financier uses a different calculation."
                  />
                  {store.financeCalcMode === 'payment' && (store.quoteResidual === null || store.quoteResidual === 0) && (
                    <div className="text-[9px] text-slate-400 mt-1 text-right italic">Using Calculated Default</div>
                  )}
                </div>

                {/* 5. Establishment Fee */}
                <div>
                  <NumberInput
                    label="Set Up Fee"
                    value={store.establishmentFee}
                    onChange={store.setEstablishmentFee}
                    disabled={store.financeCalcMode === 'payment'} // Usually baked into Amount Financed in Quote mode
                    tooltip={store.financeCalcMode === 'payment' ? "Disabled in Quote Mode: The 'Amount Financed' usually includes this." : undefined}
                  />
                  <div className="mt-1">
                    <ComplianceCheck
                      label="Add to Loan"
                      checked={store.financeEstablishmentFee}
                      onChange={store.setFinanceEstablishmentFee}
                      disabled={store.financeCalcMode === 'payment'}
                      tooltip="Check this if the establishment fee is financed (added to the loan amount) rather than paid upfront."
                    />
                  </div>
                </div>

                {/* 6. Monthly Mgmt Fee */}
                <NumberInput
                  label="Monthly Mgmt Fee"
                  value={store.managementFeeMonthly}
                  onChange={store.setManagementFeeMonthly}
                />
              </div>
            </InputGroup>

            <InputGroup
              title="Lease Running Costs"
              icon={CalcIcon}
              isOpen={activeSection === 'running'}
              onToggle={() => toggleSection('running')}
            >

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <NumberInput label="Annual Distance (km)" value={store.annualDistance} onChange={store.setAnnualDistance} step={1000} />
                {store.vehicleType === 'electric' && (
                  <NumberInput label="Elec. Cost ($/kWh)" value={store.electricityCostPerKwh} onChange={store.setElectricityCostPerKwh} step={0.01} prefix="$" tooltip="Your home charging rate (e.g. 0.08 or 0.25)" />
                )}
              </div>

              <div className="flex items-center justify-between mb-3">
                <div className="flex bg-slate-100 rounded p-0.5">
                  <button onClick={() => store.setLeaseRunningCostFreq('annual')} className={`px-3 py-1 text-[10px] font-bold rounded-sm transition-all ${store.leaseRunningCostFreq === 'annual' ? 'bg-white shadow text-blue-600' : 'text-slate-400'}`}>Yearly</button>
                  <button onClick={() => store.setLeaseRunningCostFreq('monthly')} className={`px-3 py-1 text-[10px] font-bold rounded-sm transition-all ${store.leaseRunningCostFreq === 'monthly' ? 'bg-white shadow text-blue-600' : 'text-slate-400'}`}>Monthly</button>
                </div>
                <div className="flex bg-slate-100 rounded p-0.5">
                  <button onClick={() => store.setLeaseRunningCostMethod('total')} className={`px-3 py-1 text-[10px] font-bold rounded-sm transition-all ${store.leaseRunningCostMethod === 'total' ? 'bg-white shadow text-blue-600' : 'text-slate-400'}`}>Total</button>
                  <button onClick={() => store.setLeaseRunningCostMethod('itemized')} className={`px-3 py-1 text-[10px] font-bold rounded-sm transition-all ${store.leaseRunningCostMethod === 'itemized' ? 'bg-white shadow text-blue-600' : 'text-slate-400'}`}>Itemized</button>
                </div>
              </div>

              <div className="mb-4 bg-blue-50 border border-blue-100 rounded-lg p-3">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold text-blue-800 uppercase">Finance Payment</span>
                  <span className="text-sm font-bold text-blue-900">${financeDisplay.toLocaleString(undefined, { maximumFractionDigits: 0 })} / Month</span>
                </div>
                <div className="text-[10px] text-blue-600/80 leading-tight">
                  Calculated from Price, Rate ({store.leaseRate}%) & Residual. Matches "Lease Rental" on quotes.
                </div>
              </div>

              {store.leaseRunningCostMethod === 'total' ? (
                <>
                  <NumberInput
                    label={`Running Costs Budget (Inc GST) / ${budgetLabel}`}
                    value={Number((store.leaseTotalBudget / budgetScaler).toFixed(2))}
                    onChange={(v) => store.setLeaseTotalBudget(v * budgetScaler)}
                    step={0.01}
                    tooltip="Enter ONLY the running costs (Fuel, Tyres, Insurance, Maintenance). Do NOT include the finance payment shown above."
                  />
                  <div className="flex items-start gap-2 mt-2 px-2">
                    <AlertCircle className="w-3 h-3 text-amber-500 mt-0.5 flex-shrink-0" />
                    <p className="text-[10px] text-amber-700 font-medium">
                      Ensure this budget <strong>excludes</strong> the finance payment. Only enter the running costs component of your quote.
                    </p>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-3">
                    <NumberInput label="Rego" value={Number((store.leaseRego / budgetScaler).toFixed(2))} onChange={(v) => store.setLeaseRego(v * budgetScaler)} step={0.01} />
                    <NumberInput label="Insurance" value={Number((store.leaseInsurance / budgetScaler).toFixed(2))} onChange={(v) => store.setLeaseInsurance(v * budgetScaler)} step={0.01} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <NumberInput label="Tyres" value={Number((store.leaseTyres / budgetScaler).toFixed(2))} onChange={(v) => store.setLeaseTyres(v * budgetScaler)} step={0.01} />
                    <NumberInput label="Maintenance" value={Number((store.leaseMaintenance / budgetScaler).toFixed(2))} onChange={(v) => store.setLeaseMaintenance(v * budgetScaler)} step={0.01} />
                  </div>
                  <NumberInput label="Fuel / Elec" value={Number((store.leaseElectricity / budgetScaler).toFixed(2))} onChange={(v) => store.setLeaseElectricity(v * budgetScaler)} step={0.01} />
                </div>
              )}

              <div className="mt-3 flex justify-between items-center bg-emerald-50 border border-emerald-100 p-2 rounded-lg">
                <span className="text-xs font-semibold text-emerald-700 uppercase">Total Package / {budgetLabel}</span>
                <span className="font-bold text-emerald-800">${((leaseBudgetTotalAnnual / budgetScaler) + financeDisplay).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              </div>
            </InputGroup>



            {store.showKeepCurrent && (
              <InputGroup
                title="Existing Vehicle"
                icon={Settings}
                isOpen={activeSection === 'existing'}
                onToggle={() => toggleSection('existing')}
                className={`transition-all duration-500 ${existingVehicleHighlight ? 'ring-2 ring-blue-400 bg-blue-50 shadow-md transform scale-[1.02]' : ''}`}
              >
                <NumberInput label="Current Market Value" value={store.currentCarValue} onChange={store.setCurrentCarValue} />

                <div className="my-3 bg-slate-100 p-3 rounded-lg border border-slate-200">
                  <ComplianceCheck
                    label="Include Opportunity Cost?"
                    checked={store.includeOpportunityCost}
                    onChange={store.setIncludeOpportunityCost}
                    tooltip="The 'hidden' cost of money tied up in this car.&#10;&#10;If you sold this car for cash and put that money in your mortgage offset (or savings), you would save/earn interest. Keeping the car means losing that benefit."
                  />

                  {store.includeOpportunityCost && (
                    <div className="mt-3 animate-in fade-in slide-in-from-top-1">
                      <NumberInput
                        label="Offset / Savings Interest Rate"
                        value={store.investmentRate}
                        onChange={store.setInvestmentRate}
                        step={0.1}
                        prefix="%"
                        tooltip="The annual interest rate you would save on your mortgage (or earn in savings) if you had this cash available."
                      />
                    </div>
                  )}
                </div>

                <div className="my-4 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-4">
                    <NumberInput label="Annual Rego" value={store.existingRego} onChange={store.setExistingRego} />
                    <NumberInput label="Annual Insurance" value={store.existingInsurance} onChange={store.setExistingInsurance} />
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <NumberInput label="Annual Fuel/Charge" value={store.existingFuel} onChange={store.setExistingFuel} />
                    <NumberInput label="Annual Maint." value={store.existingMaintenance} onChange={store.setExistingMaintenance} />
                  </div>
                  <div className="mt-3 flex justify-between items-center bg-slate-100 p-2 rounded-lg">
                    <span className="text-xs font-semibold text-slate-500 uppercase">Total Running</span>
                    <span className="font-bold text-slate-700">${existingTotal.toLocaleString()}</span>
                  </div>
                </div>
              </InputGroup>
            )}
          </div>

          {/* RIGHT COLUMN: RESULTS */}
          <div className="lg:col-span-8 lg:h-full lg:overflow-y-auto p-4 sm:p-6 lg:py-8 lg:pr-8 lg:pl-2 scrollbar-thin">

            {/* Impact to Wallet Header */}
            <div className="flex flex-col sm:flex-row justify-between items-end sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                Impact to Wallet
              </h2>
              <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
                {[52, 26, 12, 1].map((freq) => (
                  <button key={freq} onClick={() => store.setDisplayFreq(freq as any)} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${store.displayFreq === freq ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}>
                    {{ 52: 'Weekly', 26: 'Fortnightly', 12: 'Monthly', 1: 'Annual' }[freq]}
                  </button>
                ))}
              </div>
            </div>

            <div className={`grid grid-cols-1 sm:grid-cols-2 lg:flex lg:gap-4 lg:items-stretch`}>

              {/* Keep Current Card (Toggleable) */}
              {store.showKeepCurrent ? (
                <div className="lg:flex-[2] lg:min-w-[200px]">
                  <ResultCard
                    title="Keep Current"
                    val={toFreq(results.scenarios.keep.weeklyCost * 52)}
                    label={freqLabel}
                    subtitle="Running + Depr."
                    color="slate"
                    onClose={() => store.setShowKeepCurrent(false)}
                  />
                </div>
              ) : (
                <button
                  onClick={() => store.setShowKeepCurrent(true)}
                  className="lg:flex-[1] lg:min-w-[100px] group flex flex-col items-center justify-center p-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-400 hover:shadow-sm transition-all text-center min-h-[140px] w-full"
                >
                  <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform shadow-sm text-slate-400 group-hover:text-blue-500">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-slate-500 group-hover:text-slate-700">Keep Current Car Comparison</span>
                </button>
              )}

              {/* Cash / Offset Card (Toggleable) */}
              {store.showCash ? (
                <div className="lg:flex-[2] lg:min-w-[200px]">
                  <ResultCard
                    title="Cash / Offset"
                    val={toFreq(results.scenarios.cash.weeklyCost * 52)}
                    label={freqLabel}
                    subtitle="Interest Incurred"
                    color="purple"
                    onClose={() => store.setShowCash(false)}
                  />
                </div>
              ) : (
                <button
                  onClick={() => store.setShowCash(true)}
                  className="lg:flex-[1] lg:min-w-[100px] group flex flex-col items-center justify-center p-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-400 hover:shadow-sm transition-all text-center min-h-[140px] w-full"
                >
                  <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform shadow-sm text-slate-400 group-hover:text-purple-500">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-slate-500 group-hover:text-slate-700">Cash / Offset Comparison</span>
                </button>
              )}

              {/* Loan Card - Always Visible */}
              <div className="lg:flex-[2] lg:min-w-[200px]">
                <ResultCard title="Car Loan" val={toFreq(results.scenarios.loan.weeklyCost * 52)} label={freqLabel} subtitle="Interest + Net" color="blue" />
              </div>

              {/* Lease Card - Always Visible */}
              <div className="lg:flex-[2] lg:min-w-[200px] flex flex-col">
                <ResultCard
                  title="Novated Lease"
                  val={toFreq(leaseWeeklyCashflow * 52)}
                  label={freqLabel}
                  subtitle={weeklyProfit > 0 ? "Includes EV Tax 4.2c/km profit" : "Cashflow Impact"}
                  color="emerald"
                  isWinner={results.recommendation === 'lease'}
                />
              </div>

            </div>

            <ComparisonTable data={results} showCashScenario={store.showCash} showKeepCurrent={store.showKeepCurrent} />
            <SankeyDiagram data={results} />
          </div>
        </div>
      </div>
    </div>
  );
}