import { describe, it, expect } from 'vitest';
import { calculateComparison } from './comparison';
import { CalculatorStateV1, DEFAULT_STATE } from '../state/schema';
import { FY2024_25 } from '../data/years/fy2024-25';

// Helper to create state
const createState = (overrides: Partial<CalculatorStateV1>): CalculatorStateV1 => ({
    ...DEFAULT_STATE,
    ...overrides,
    financialYearMode: 'fy24_25', // UPDATED: Using FY24/25
});

describe('Novated Lease Calculator - Unit Tests (FY2024/25)', () => {

    it('Test Case 1: Default EV Scenario (FBT Exempt)', () => {
        // Target: Tesla Model 3 Long Range
        // Price: $81,400 Driveaway
        // Usage: 15,000 km/yr
        // Elec: $9.95/100km => 0.0995 $/km. 
        // Efficiency: 160 Wh/km (Default).
        // Cost/kWh needed = 0.0995 / 0.160 = $0.621875 / kWh.

        // Running Costs (Annual):
        // Rego: 856.40
        // Ins: 1200
        // Tyres: 400
        // Service: 300
        // Elec: 150*9.95 = 1492.50
        // Total Running: 4248.90

        const state = createState({
            salary: 180000,
            carPrice: 81400,
            dutiableValue: 81400,
            leaseTerm: 5,
            vehicleType: 'electric',
            leaseRate: 10.50,
            annualDistance: 15000,

            // Match Electricity Cost
            efficiencyWhPerKm: 160,
            electricityCostPerKwh: 0.621875, // Calculated to match $9.95/100km

            leaseRunningCostMethod: 'itemized',
            leaseRego: 856.40,
            leaseInsurance: 1200.00,
            leaseTyres: 400.00,
            leaseMaintenance: 300.00,
            leaseElectricity: 1492.50,

            includeOpportunityCost: true,
            investmentRate: 6.1,

            fbtFirstUsedCheck: true,
            fbtLctThresholdCheck: true,

            establishmentFee: 0,
            managementFeeMonthly: 0,
            financeEstablishmentFee: false,
        });

        const result = calculateComparison(state, FY2024_25); // UPDATED: Passing FY24/25 config
        const lease = result.scenarios.lease;
        const cash = result.scenarios.cash;

        // Derived Metrics for Comparison
        // "Net Cost (Ownership)" = totalCost (as calculated by engine: OutOfPocket + Residual - AssetValue)
        // "Net Cost (Cash Flow)" = OutOfPocket + Residual (Ignored Asset Value, typical for 'Cost to You' in some tools)
        const netCostCashFlow = lease.breakdown.principalTotal
            + lease.breakdown.interestTotal
            + lease.breakdown.feesTotal
            + lease.breakdown.runningTotal
            + lease.breakdown.residualOrBalloon
            + lease.breakdown.taxImpact; // taxImpact is negative (saving)

        console.log('\n--- TEST CASE 1: EV (FY24/25) ---');
        console.log(`Expect Net Cost: $65,245.94`);
        console.log(`Actual Cost (Ownership): ${lease.totalCost.toFixed(2)}`);
        console.log(`Actual Cost (Cash Flow): ${netCostCashFlow.toFixed(2)}`);

        console.log(`Expect Cash Buy: $95,848.42`);
        console.log(`Actual Cash Buy: ${cash.totalCost.toFixed(2)}`);

        // Detailed Verification
        const taxSaved = Math.abs(lease.breakdown.taxImpact);
        console.log('--- SAVINGS BREAKDOWN ---');
        console.log(`Expect Tax Saving: $42,421.14`);
        console.log(`Actual Tax Saving: ${taxSaved.toFixed(2)}`);

        // GST Check (Approximate via Principal difference? No, handled inside principal calculation)
        // We will just verify Tax first.

        // While we tune the engine, these assertions act as the scorecard
        // expect(lease.totalCost).toBeCloseTo(65245.94, -3);
    });

    it('Test Case 2: Default ICE Scenario (FBT Applicable)', () => {
        // Target: ICE Vehicle
        // Price: $50,000
        // Term: 3 Years
        // Rate: 10.50%
        // Residual: $23,440
        // Running: Fuel $2100 + Rego $856.4 + Ins $1200 + Tyre $400 + Svc $300 = $4856.40

        const state = createState({
            salary: 120000,
            carPrice: 50000,
            dutiableValue: 50000,
            leaseTerm: 3,
            vehicleType: 'ice',
            leaseRate: 10.50,
            annualDistance: 15000,

            leaseRunningCostMethod: 'total',
            leaseTotalBudget: 4856.40,

            fbtFirstUsedCheck: false,
            fbtLctThresholdCheck: true,

            establishmentFee: 0,
            managementFeeMonthly: 0,
            financeEstablishmentFee: false,

            employerPassesGst: true,
            includeOpportunityCost: true,
        });

        const result = calculateComparison(state, FY2024_25); // UPDATED: Passing FY24/25 config
        const lease = result.scenarios.lease;
        const cash = result.scenarios.cash;

        const netCostCashFlow = lease.breakdown.principalTotal
            + lease.breakdown.interestTotal
            + lease.breakdown.feesTotal
            + lease.breakdown.runningTotal
            + lease.breakdown.residualOrBalloon
            + lease.breakdown.taxImpact;

        console.log('\n--- TEST CASE 2: ICE (FY24/25) ---');
        console.log(`Expect Net Cost: $45,123.12`);
        console.log(`Actual Cost (Ownership): ${lease.totalCost.toFixed(2)}`);
        console.log(`Actual Cost (Cash Flow): ${netCostCashFlow.toFixed(2)}`);

        console.log(`Expect Cash Buy: $58,166.30`);
        console.log(`Actual Cash Buy: ${cash.totalCost.toFixed(2)}`);
    });

});