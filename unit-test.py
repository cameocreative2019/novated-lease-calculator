import unittest
from novated_lease_model import NovatedLeaseCalculator, Constants

class TestNovatedLeaseDetailed(unittest.TestCase):
    """
    Unit tests derived from Spreadsheet Logic.
    Focuses on the correct handling of specific fees:
    - Establishment Fee (Financed)
    - Dealer Delivery (Included in FBT Base)
    - Management Fees (Running Cost)
    """

    def setUp(self):
        # Common constants for verification
        self.management_fee_monthly = 30.00  # Standard fleet management fee
        self.establishment_fee = 350.00      # Financier establishment fee
        self.dealer_delivery = 1500.00       # Dealer delivery charge

    def test_scenario_1_ev_tesla_model_y(self):
        """
        SCENARIO 1: Tesla Model Y RWD (EV - FBT Exempt)
        Salary: $120,000
        Term: 3 Years
        """
        # --- INPUTS ---
        car_price_ex_onroads = 65400.00
        stamp_duty = 2600.00 # Estimate (though some states exempt EVs, we include to test logic)
        rego_ctp = 900.00 # First year rego often in driveaway, but splitting for logic
        
        # 1. Calculate FBT Base Value (Cost Price)
        # FBT Base includes Dealer Delivery & Accessories. Excludes Stamp Duty/Rego.
        fbt_base_value = car_price_ex_onroads + self.dealer_delivery
        
        # 2. Calculate Total Amount Financed
        # Principal = FBT Base + Stamp Duty + Establishment Fee + (Optional: First Year Rego if financed)
        # Here we assume First Year Rego is financed.
        amount_financed = fbt_base_value + stamp_duty + self.establishment_fee + rego_ctp

        # 3. Running Costs
        # Insurance ($1200) + Tyres ($400) + Service ($300) + Energy ($800) + Management Fees
        core_running_costs = 2700.00
        annual_mgmt_fees = self.management_fee_monthly * 12
        total_running_costs = core_running_costs + annual_mgmt_fees

        # --- EXECUTION ---
        calculator = NovatedLeaseCalculator(
            vehicle_price_ex_onroads=fbt_base_value, # Passed as Dutiable Value for FBT
            total_amount_financed=amount_financed,
            lease_term_years=3,
            annual_salary=120000,
            running_costs_annual=total_running_costs,
            is_ev=True,
            employer_passes_gst=True
        )
        
        results = calculator.analyze_cash_flow()
        fbt_results = calculator.calculate_fbt_liability()

        # --- ASSERTIONS ---

        # 1. Check FBT Exemption
        self.assertEqual(fbt_results['fbt_payable'], 0, "EV under LCT threshold should be FBT exempt")
        self.assertEqual(fbt_results['employee_contribution_required'], 0, "EV should not require ECM")

        # 2. Check Lease Payment (PMT) Logic rough verification
        # Finance $70,750 approx over 3 years @ 10% + Residual
        annual_payment = calculator.calculate_annual_lease_payment()
        self.assertTrue(annual_payment > 0, "Lease payment must be positive")
        
        # 3. Check GST Savings
        # Employer claims ITC on Lease Payment + Running Costs
        # Max claimable on car is limited by LCT cap, but running costs are fully claimable.
        expected_gst_saving = (annual_payment / 11) + (total_running_costs / 11)
        # Allow small rounding diff
        self.assertAlmostEqual(results['gst_saved'], expected_gst_saving, delta=50.0)

        # 4. Net Disposable Income Check
        # Should be higher than "No Lease" scenario implies (due to tax savings)
        # We assume Tax Saving > 0
        self.assertTrue(results['tax_saved'] > 0, "Novated lease should generate tax savings")

    def test_scenario_2_ice_mazda_cx5(self):
        """
        SCENARIO 2: Mazda CX-5 (ICE - Employee Contribution Method)
        Salary: $90,000
        Term: 5 Years
        """
        # --- INPUTS ---
        car_price_ex_onroads = 38000.00
        stamp_duty = 1200.00
        rego_ctp = 800.00
        
        # 1. FBT Base Value
        fbt_base_value = car_price_ex_onroads + self.dealer_delivery
        
        # 2. Amount Financed
        amount_financed = fbt_base_value + stamp_duty + self.establishment_fee + rego_ctp
        
        # 3. Running Costs
        # Fuel ($2500) + Maint ($500) + Ins ($1000) + Mgmt Fees
        core_running = 4000.00
        annual_mgmt_fees = self.management_fee_monthly * 12
        total_running_costs = core_running + annual_mgmt_fees

        # --- EXECUTION ---
        calculator = NovatedLeaseCalculator(
            vehicle_price_ex_onroads=fbt_base_value,
            total_amount_financed=amount_financed,
            lease_term_years=5,
            annual_salary=90000,
            running_costs_annual=total_running_costs,
            is_ev=False, # ICE Vehicle
            employer_passes_gst=True
        )

        fbt_results = calculator.calculate_fbt_liability()
        results = calculator.analyze_cash_flow()

        # --- ASSERTIONS ---

        # 1. Check Statutory Formula (20% Rule)
        expected_statutory_value = fbt_base_value * 0.20
        self.assertAlmostEqual(fbt_results['taxable_value'], expected_statutory_value, delta=1.0)
        
        # 2. Check Employee Contribution (ECM)
        # To offset FBT to $0, ECM must equal Taxable Value
        self.assertAlmostEqual(fbt_results['employee_contribution_required'], expected_statutory_value, delta=1.0)
        
        # 3. Check Split Deductions
        # Post-tax deduction should exactly match the ECM required
        self.assertAlmostEqual(results['post_tax_deduction'], expected_statutory_value, delta=1.0)
        
        # Pre-tax deduction should be the remainder of the Total Package Cost
        annual_lease = calculator.calculate_annual_lease_payment()
        # GST is removed from pre-tax deduction amounts
        total_package_cost_ex_gst = (annual_lease / 1.1) + (total_running_costs / 1.1)
        
        expected_pre_tax = total_package_cost_ex_gst - results['post_tax_deduction']
        
        # Note: If ECM > Total Cost, Pre-tax is 0. Check logic in model.
        if expected_pre_tax < 0:
            expected_pre_tax = 0
            
        self.assertAlmostEqual(results['pre_tax_deduction'], expected_pre_tax, delta=1.0)

    def test_fee_components_impact(self):
        """
        Verifies that adding fees actually increases the finance cost.
        """
        base_price = 50000
        
        # Case A: No fees
        calc_a = NovatedLeaseCalculator(base_price, base_price, 3, 100000, 2000)
        pmt_a = calc_a.calculate_annual_lease_payment()
        
        # Case B: With Establishment Fee ($500)
        calc_b = NovatedLeaseCalculator(base_price, base_price + 500, 3, 100000, 2000)
        pmt_b = calc_b.calculate_annual_lease_payment()
        
        self.assertTrue(pmt_b > pmt_a, "Adding establishment fee to loan must increase annual payment")

if __name__ == '__main__':
    unittest.main()