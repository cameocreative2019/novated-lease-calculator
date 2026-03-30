import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { CalculatorStateV1, DEFAULT_STATE } from './schema';
import { migrateState } from './migrations';

interface CalculatorActions {
  setSalary: (val: number) => void;
  setHecsDebt: (val: number) => void;
  setSupercalcMethod: (val: 'pre_tax' | 'post_tax') => void;

  setCarPrice: (val: number) => void;
  setDutiableValue: (val: number) => void;
  setLeaseTerm: (val: number) => void;

  setAnnualDistance: (val: number) => void;
  setEfficiencyWhPerKm: (val: number) => void;
  setEfficiencyLPer100Km: (val: number) => void; // NEW
  setElectricityCostPerKwh: (val: number) => void;

  setVehicleType: (val: 'electric' | 'hybrid' | 'ice') => void; // NEW
  setFbtFirstUsedCheck: (val: boolean) => void; // NEW
  setFbtLctThresholdCheck: (val: boolean) => void; // NEW

  setLeaseRate: (val: number) => void;
  setManagementFeeMonthly: (val: number) => void;
  setEstablishmentFee: (val: number) => void;
  setFinanceEstablishmentFee: (val: boolean) => void;

  setInvestmentRate: (val: number) => void;
  setIncludeOpportunityCost: (val: boolean) => void;
  setCurrentCarValue: (val: number) => void;

  setExistingRego: (val: number) => void;
  setExistingInsurance: (val: number) => void;
  setExistingFuel: (val: number) => void;
  setExistingMaintenance: (val: number) => void;

  setEmployerPassesGst: (val: boolean) => void;
  setIsDealerPurchase: (val: boolean) => void;

  setFinancialYearMode: (val: 'fy24_25' | 'fy25_26' | 'hybrid') => void;

  // Budget Actions
  setLeaseRunningCostMethod: (val: 'total' | 'itemized') => void;
  setLeaseRunningCostFreq: (val: 'annual' | 'monthly') => void;
  setLeaseTotalBudget: (val: number) => void;
  setLeaseRego: (val: number) => void;
  setLeaseInsurance: (val: number) => void;
  setLeaseMaintenance: (val: number) => void;
  setLeaseTyres: (val: number) => void;
  setLeaseElectricity: (val: number) => void;

  // UI Actions
  setDisplayFreq: (val: 52 | 26 | 12 | 1) => void;
  setShowCash: (val: boolean) => void;
  setShowKeepCurrent: (val: boolean) => void;
  setActiveInputSection: (val: string | null) => void;
  setSankeyTab: (val: 'lease' | 'loan') => void;

  // --- Mode Actions ---
  setFinanceCalcMode: (val: 'rate' | 'payment') => void;
  setQuotedPayment: (val: number) => void;

  // NEW: Three Pillar Actions
  setQuoteAmountFinanced: (val: number | null) => void;
  setQuoteResidual: (val: number | null) => void;

  loadState: (state: CalculatorStateV1) => void;
  reset: () => void;
}

type Store = CalculatorStateV1 & CalculatorActions;

export const useCalculatorStore = create<Store>()(
  persist(
    (set) => ({
      ...DEFAULT_STATE,
      setSalary: (salary) => set({ salary }),
      setHecsDebt: (hecsDebt) => set({ hecsDebt }),
      setSupercalcMethod: (supercalcMethod) => set({ supercalcMethod }),

      setCarPrice: (carPrice) => set({ carPrice, dutiableValue: carPrice }),
      setDutiableValue: (dutiableValue) => set({ dutiableValue }),
      setLeaseTerm: (leaseTerm) => set({ leaseTerm }),

      setAnnualDistance: (annualDistance) => set({ annualDistance }),
      setEfficiencyWhPerKm: (efficiencyWhPerKm) => set({ efficiencyWhPerKm }),
      setEfficiencyLPer100Km: (efficiencyLPer100Km) => set({ efficiencyLPer100Km }),
      setElectricityCostPerKwh: (electricityCostPerKwh) => set({ electricityCostPerKwh }),

      setVehicleType: (vehicleType) => set({ vehicleType }),
      setFbtFirstUsedCheck: (fbtFirstUsedCheck) => set({ fbtFirstUsedCheck }),
      setFbtLctThresholdCheck: (fbtLctThresholdCheck) => set({ fbtLctThresholdCheck }),

      setLeaseRate: (leaseRate) => set({ leaseRate }),
      setManagementFeeMonthly: (managementFeeMonthly) => set({ managementFeeMonthly }),
      setEstablishmentFee: (establishmentFee) => set({ establishmentFee }),
      setFinanceEstablishmentFee: (financeEstablishmentFee) => set({ financeEstablishmentFee }),

      setInvestmentRate: (investmentRate) => set({ investmentRate }),
      setIncludeOpportunityCost: (includeOpportunityCost) => set({ includeOpportunityCost }),
      setCurrentCarValue: (currentCarValue) => set({ currentCarValue }),

      setExistingRego: (existingRego) => set({ existingRego }),
      setExistingInsurance: (existingInsurance) => set({ existingInsurance }),
      setExistingFuel: (existingFuel) => set({ existingFuel }),
      setExistingMaintenance: (existingMaintenance) => set({ existingMaintenance }),

      setEmployerPassesGst: (employerPassesGst) => set({ employerPassesGst }),
      setIsDealerPurchase: (isDealerPurchase) => set({ isDealerPurchase }),

      setFinancialYearMode: (financialYearMode) => set({ financialYearMode }),

      setLeaseRunningCostMethod: (leaseRunningCostMethod) => set({ leaseRunningCostMethod }),
      setLeaseRunningCostFreq: (leaseRunningCostFreq) => set({ leaseRunningCostFreq }),
      setLeaseTotalBudget: (leaseTotalBudget) => set({ leaseTotalBudget }),
      setLeaseRego: (leaseRego) => set({ leaseRego }),
      setLeaseInsurance: (leaseInsurance) => set({ leaseInsurance }),
      setLeaseMaintenance: (leaseMaintenance) => set({ leaseMaintenance }),
      setLeaseTyres: (leaseTyres) => set({ leaseTyres }),
      setLeaseElectricity: (leaseElectricity) => set({ leaseElectricity }),

      setDisplayFreq: (displayFreq) => set({ displayFreq }),
      setShowCash: (showCash) => set({ showCash }),
      setShowKeepCurrent: (showKeepCurrent) => set({ showKeepCurrent }),
      setActiveInputSection: (activeInputSection) => set({ activeInputSection }),
      setSankeyTab: (sankeyTab) => set({ sankeyTab }),

      setFinanceCalcMode: (financeCalcMode) => set({ financeCalcMode }),
      setQuotedPayment: (quotedPayment) => set({ quotedPayment }),

      // NEW
      setQuoteAmountFinanced: (quoteAmountFinanced) => set({ quoteAmountFinanced }),
      setQuoteResidual: (quoteResidual) => set({ quoteResidual }),

      loadState: (newState) => set((state) => ({ ...state, ...newState })),
      reset: () => set(DEFAULT_STATE),
    }),
    {
      name: 'novated-calc-storage',
      storage: createJSONStorage(() => localStorage),
      version: 17, // Update version to match schema
      migrate: (persistedState: any, version: number) => {
        // Simple migration - spread new defaults
        return { ...DEFAULT_STATE, ...persistedState, version: 17 };
      },
    }
  )
);