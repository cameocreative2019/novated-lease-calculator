
import math

"""
NOVATED LEASE CALCULATOR - LOGIC EXPORT
---------------------------------------
Source: Spreadsheet Analysis (EV & ICE Novated Lease Calculators v6.1)
Target Audience: Data Analyst / Financial Modeller
Overview:
This script replicates the core mathematical logic found in the provided CSVs. 
It handles the comparison between:
1. Novated Lease (EV - FBT Exempt)
2. Novated Lease (ICE - FBT Applicable via Employee Contribution Method)
3. Cash Purchase (Opportunity cost against Mortgage Offset)
4. Car Loan
Key Variables derived from Spreadsheet:
- Lease Term: 1-5 years
- Payment Frequency: Fortnightly (usually)
- FBT Method: Statutory Fraction (20%)
- Depreciation: Exponential method (0.832^n) per Release Notes v5.0
"""

# ==========================================
# 1. GLOBAL CONSTANTS & CONFIGURATION
# ==========================================

class Constants:
    # Tax Rates (2024-2025 Resident Rates used as baseline)
    # Format: (Threshold, Base Tax, Rate over Threshold)
    TAX_BRACKETS = [
        (0, 0, 0.0),
        (18200, 0, 0.16),      # Adjusted for Stage 3 tax cuts if applicable in context
        (45000, 4288, 0.30),
        (135000, 31288, 0.37),
        (190000, 51638, 0.45)
    ]
    
    MEDICARE_LEVY_RATE = 0.02
    MEDICARE_THRESHOLD_LOW = 26000 # Approximation for phase-in
    
    # Vehicle Thresholds
    LCT_THRESHOLD_FUEL_EFFICIENT = 91387 # FY24/25
    LCT_THRESHOLD_OTHER = 76950
    GST_RATE = 0.10
    
    # FBT Constants
    FBT_RATE = 0.47
    FBT_STATUTORY_FRACTION = 0.20 # Flat 20% for most statutory formula calculations
    TYPE_1_GROSS_UP = 2.0802
    TYPE_2_GROSS_UP = 1.8868
    
    # Depreciation / Residual Values (ATO Guidelines - Min Residuals)
    # Year: Minimum % of Cost Price
    ATO_RESIDUAL_RATES = {
        1: 65.63,
        2: 56.25,
        3: 46.88,
        4: 37.50,
        5: 28.13
    }

# ==========================================
# 2. HELPER FUNCTIONS
# ==========================================

def calculate_income_tax(annual_income):
    """
    Calculates standard PAYG income tax based on progressive brackets.
    Does not include Medicare Levy.
    """
    tax = 0
    for threshold, base, rate in reversed(Constants.TAX_BRACKETS):
        if annual_income > threshold:
            tax = base + (annual_income - threshold) * rate
            return tax
    return 0

def calculate_medicare_levy(annual_income):
    """
    Calculates Medicare Levy (simplified 2% flat for high income).
    """
    if annual_income > Constants.MEDICARE_THRESHOLD_LOW:
        return annual_income * Constants.MEDICARE_LEVY_RATE
    return 0

def get_marginal_tax_rate(annual_income):
    """
    Returns the marginal tax rate (including medicare levy) for a specific dollar.
    Used for calculating savings on pre-tax deductions.
    """
    base_rate = 0
    for threshold, base, rate in reversed(Constants.TAX_BRACKETS):
        if annual_income > threshold:
            base_rate = rate
            break
    return base_rate + Constants.MEDICARE_LEVY_RATE

def calculate_market_depreciation(initial_price, years):
    """
    Logic from Release Notes v5.0:
    "Intrapolation of car depreciation now assumes an exponential decline...
    0.832^n rather than linear."
    """
    decay_rate = 0.832
    return initial_price * (decay_rate ** years)

# ==========================================
# 3. NOVATED LEASE LOGIC (EV & ICE)
# ==========================================

class NovatedLeaseCalculator:
    def __init__(self, 
                 vehicle_price_ex_onroads, 
                 total_amount_financed, 
                 lease_term_years, 
                 annual_salary, 
                 running_costs_annual, 
                 is_ev=False, 
                 employer_passes_gst=True,
                 interest_rate=0.10): # 10% lease interest assumption
        
        self.vehicle_price = vehicle_price_ex_onroads # Dutiable value
        self.finance_amount = total_amount_financed # Includes GST on car (up to limit), fleet mgmt fees
        self.term = lease_term_years
        self.salary = annual_salary
        self.running_costs = running_costs_annual # Fuel, Insurance, Rego, Maintenance
        self.is_ev = is_ev
        self.pass_gst = employer_passes_gst
        self.lease_interest_rate = interest_rate
        
        # Determine Residual Value (Balloon)
        self.residual_percentage = Constants.ATO_RESIDUAL_RATES.get(self.term, 28.13) / 100.0
        self.residual_value_inc_gst = self.finance_amount * self.residual_percentage

    def calculate_annual_lease_payment(self):
        """
        Calculates the pure finance payment (Principal + Interest) for the lease.
        Standard PMT formula logic.
        """
        # Simplified PMT calculation (monthly compounding approximation)
        rate_per_period = self.lease_interest_rate / 12
        periods = self.term * 12
        pv = self.finance_amount
        fv = -self.residual_value_inc_gst
        
        # PMT formula: (r * PV - r * FV / (1+r)^n) / (1 - 1/(1+r)^n)
        # Note: Actual financiers use daily compounding, this is a close approximation for analysis.
        pmt = (rate_per_period * (pv - fv * (1 + rate_per_period)**(-periods))) / (1 - (1 + rate_per_period)**(-periods))
        
        return pmt * 12 # Annualized

    def calculate_fbt_liability(self):
        """
        Logic from 'MAIN (EV)' and 'MAIN (NON-EV)' tabs.
        """
        # 1. Determine FBT Exempt Status
        if self.is_ev and self.vehicle_price < Constants.LCT_THRESHOLD_FUEL_EFFICIENT:
            return {
                "fbt_payable": 0,
                "taxable_value": 0,
                "employee_contribution_required": 0,
                "reportable_fringe_benefit": 0 # RFBA is 0 if exempt (check specific legislation updates, usually exempt creates $0 RFBA unless specifically reported)
            }
        
        # 2. Statutory Formula Method (ICE or Luxury EV)
        # Base Value x Statutory Fraction (20%) x Days Held / 365
        statutory_value = self.vehicle_price * Constants.FBT_STATUTORY_FRACTION
        
        # Grossed up value (Type 1 - GST Creditable)
        fbt_payable_grossed = statutory_value * Constants.TYPE_1_GROSS_UP * Constants.FBT_RATE
        
        # Logic: We usually use Employee Contribution Method (ECM) to reduce FBT to $0
        # The employee pays post-tax to offset the taxable value.
        ecm_required = statutory_value 
        
        # RFBA Logic from 'ADJUSTED TAXABLE INCOME' Tab
        # If ECM is used to reduce FBT to 0, RFBA is 0. 
        # If not, RFBA = Taxable Value * Type 2 Gross Up (usually).
        
        return {
            "fbt_payable": fbt_payable_grossed, # If no ECM
            "taxable_value": statutory_value,
            "employee_contribution_required": ecm_required,
            "reportable_fringe_benefit": 0 # Assuming full ECM is utilized
        }

    def analyze_cash_flow(self):
        """
        Generates the Net Disposable Income comparison.
        """
        # 1. Baseline (No Lease)
        base_tax = calculate_income_tax(self.salary)
        base_medicare = calculate_medicare_levy(self.salary)
        net_pay_baseline = self.salary - base_tax - base_medicare
        
        # 2. Lease Costs
        annual_lease_cost = self.calculate_annual_lease_payment()
        total_running_costs = self.running_costs
        
        # GST Handling (Input Tax Credits)
        # If employer passes GST, the amount deducted from salary is EX-GST
        if self.pass_gst:
            deductible_lease = annual_lease_cost / 1.1
            deductible_running = total_running_costs / 1.1
        else:
            deductible_lease = annual_lease_cost
            deductible_running = total_running_costs

        total_package_cost = deductible_lease + deductible_running
        
        # 3. FBT / ECM Handling
        fbt_data = self.calculate_fbt_liability()
        ecm_amt = fbt_data['employee_contribution_required']
        
        # ECM is paid with POST-TAX dollars. The rest is PRE-TAX.
        # Total deduction required = total_package_cost
        # Pre-tax deduction = Total Package - ECM
        
        if ecm_amt > total_package_cost:
            # Edge case where statutory value > actual cost (rare but possible on cheap leases / high price cars)
            post_tax_deduction = total_package_cost
            pre_tax_deduction = 0
        else:
            post_tax_deduction = ecm_amt
            pre_tax_deduction = total_package_cost - ecm_amt
            
        # 4. New Tax Calculation
        new_taxable_income = self.salary - pre_tax_deduction
        new_tax = calculate_income_tax(new_taxable_income)
        new_medicare = calculate_medicare_levy(new_taxable_income)
        
        net_pay_lease = self.salary - pre_tax_deduction - new_tax - new_medicare - post_tax_deduction
        
        annual_saving = net_pay_lease - (net_pay_baseline - (annual_lease_cost + total_running_costs)) 
        # Note: The baseline comparison above assumes paying running costs + lease amount out of pocket post-tax
        
        return {
            "pre_tax_deduction": pre_tax_deduction,
            "post_tax_deduction": post_tax_deduction,
            "tax_saved": (base_tax + base_medicare) - (new_tax + new_medicare),
            "gst_saved": (annual_lease_cost + total_running_costs) - (deductible_lease + deductible_running),
            "net_disposable_income": net_pay_lease,
            "annual_cash_benefit": net_pay_lease - (net_pay_baseline - total_running_costs) # Comparing only against running costs, assuming car is acquired anyway
        }

# ==========================================
# 4. COMPARISON LOGIC (OFFSET & LOAN)
# ==========================================

class ComparisonModels:
    @staticmethod
    def calculate_offset_impact(cash_outlay, mortgage_rate, years):
        """
        Logic from 'MAIN' tabs regarding 'Interest Impact'.
        If you spend $50k cash on a car, you lose the ability to offset 
        $50k of your mortgage, costing you interest.
        """
        # Simple compound interest cost logic used in spreadsheet summaries
        # Future Value of the cash if it sat in offset
        fv = cash_outlay * ((1 + mortgage_rate) ** years)
        interest_lost = fv - cash_outlay
        return interest_lost

    @staticmethod
    def calculate_adjusted_taxable_income(salary, rfba):
        """
        Logic from 'ADJUSTED TAXABLE INCOME' tab.
        ATI is used for Child Care Subsidy, HELP repayment, etc.
        """
        # Adjusted Taxable Income = Taxable Income + RFBA + Net Investment Losses (ignored here) + Super contributions
        # In NL context:
        # Taxable Income is LOWER due to pre-tax deductions.
        # But RFBA is ADDED back.
        
        # Note: If EV (Exempt), RFBA is often 0 or distinct from Reportable.
        # If ICE with full ECM, RFBA is 0.
        # If ICE without ECM, RFBA = Taxable Value * 1.8868.
        
        return salary + rfba

# ==========================================
# 5. EXECUTION EXAMPLE (Logic Trace)
# ==========================================

if __name__ == "__main__":
    # Example inputs based on "MAIN (EV)" tab defaults
    print("--- EV Novated Lease Analysis ---")
    
    # Inputs
    car_price = 75500 # Model Y roughly
    salary = 150000
    term = 5
    running = 3000 # Insurance, Charging, Rego
    mortgage_rate = 0.06
    
    # 1. Instantiate Model
    ev_lease = NovatedLeaseCalculator(
        vehicle_price_ex_onroads=car_price,
        total_amount_financed=car_price, # Assuming no trade-in/deposit
        lease_term_years=term,
        annual_salary=salary,
        running_costs_annual=running,
        is_ev=True,
        employer_passes_gst=True
    )
    
    # 2. Calculate Lease Outcomes
    results = ev_lease.analyze_cash_flow()
    
    print(f"Vehicle: ${car_price}")
    print(f"Salary: ${salary}")
    print(f"Lease Term: {term} years")
    print("-" * 30)
    print(f"Pre-tax Deduction: ${results['pre_tax_deduction']:.2f}")
    print(f"Post-tax Deduction (ECM): ${results['post_tax_deduction']:.2f}")
    print(f"Income Tax + Medicare Saved: ${results['tax_saved']:.2f}")
    print(f"GST Saved (passed on by employer): ${results['gst_saved']:.2f}")
    print(f"Net Disposable Income (Annual): ${results['net_disposable_income']:.2f}")
    
    # 3. Compare with Cash Purchase (Opportunity Cost)
    print("\n--- Comparison: Cash Purchase ---")
    # In cash purchase, you pay the car price upfront
    offset_loss = ComparisonModels.calculate_offset_impact(car_price, mortgage_rate, term)
    depreciated_value = calculate_market_depreciation(car_price, term)
    actual_cost_cash = car_price + (running * term) + offset_loss - depreciated_value
    
    print(f"Interest lost in Offset (5 years): ${offset_loss:.2f}")
    print(f"Estimated Market Value after 5 years (Exponential): ${depreciated_value:.2f}")
    
    # 4. Adjusted Income Check
    print("\n--- Adjusted Taxable Income Impact ---")
    # For EV, RFBA is 0
    ati = ComparisonModels.calculate_adjusted_taxable_income(salary - results['pre_tax_deduction'], 0)
    print(f"Adjusted Taxable Income: ${ati:.2f}")
    print("(Note: If this drops below threshold, Child Care Subsidy % may increase)")
