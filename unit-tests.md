Novated Lease Calculator - Unit Test Specifications

These test cases are derived directly from the "Copy of EV & ICE Novated Lease Calculators" spreadsheet (Version 6.1). They serve as the "Ground Truth" for verifying the web application's logic.

Test Case 1: Default EV Scenario (FBT Exempt)

Source: MAIN (EV).csv
Scenario: A high-income earner leasing a Tesla Model 3 Long Range for 5 years. This tests the FBT Exemption logic for EVs under the LCT threshold.

Inputs

Parameter

Value

Notes

Vehicle

Tesla Model 3 Long Range



State

VIC



Driveaway Price

$81,400.00

Below LCT threshold ($91,387 for FY25/26)

Annual Salary

$180,000

Excludes Super

Lease Term

5 Years (60 Months)



Interest Rate

10.50%



Residual Value

$22,900.81

28.13% (ATO Min for 5 years)

Annual Km

15,000 km



Electricity Cost

$9.95 / 100km



Annual Running Costs





- Registration

$856.40



- Insurance

$1,200.00



- Tyres

$400.00



- Service

$300.00



Expected Outputs (Verification Targets)

Metric

Value

Logic Check

Total Pre-tax Cost

$113,425.26

Sum of all lease payments + running costs over 5 years

GST Saving

$5,758.18

GST on car price (capped) + GST on running costs

Income Tax Saving

$42,421.14

Tax saved via salary sacrifice

Net Cost to You

$65,245.94

Primary validation metric

Net Cost (Cash Buy)

$95,848.42

Opportunity cost of cash included

Saving vs Cash

$30,602.48

Difference between Net Cost and Cash Cost

Saving vs Loan

$43,973.06

Comparison against standard car loan

Test Case 2: Default ICE Scenario (FBT Applicable)

Source: MAIN (NON-EV).csv
Scenario: A middle-income earner leasing a standard ICE vehicle for 3 years. This tests the "Employee Contribution Method" (ECM) to offset FBT.

Inputs

Parameter

Value

Notes

Vehicle

Non-EV Example Car



State

VIC



Driveaway Price

$50,000.00



Annual Salary

$120,000



Lease Term

3 Years (36 Months)



Interest Rate

10.50%



Residual Value

$23,440.00

46.88% (ATO Min for 3 years)

Annual Km

15,000 km



Annual Running Costs





- Fuel

$2,100.00



- Registration

$856.40



- Insurance

$1,200.00



- Tyres

$400.00



- Service

$300.00



Expected Outputs (Verification Targets)

Metric

Value

Logic Check

Total Pre-tax Cost

$68,123.50



GST Saving

$5,165.91



Income Tax Saving

$17,834.47

Reduced by ECM payments (post-tax)

Net Cost to You

$45,123.12

Primary validation metric

Net Cost (Cash Buy)

$58,166.30



Saving vs Cash

$13,043.18



Saving vs Loan

$20,869.71



Test Case 3: Effective Interest Rate Calculation

Source: INTEREST RATE CALCULATOR.csv (Manual Entry Table)
Scenario: verifying the effective interest rate solver logic.

Inputs

Parameter

Value

Vehicle Dutiable Value

$75,500.00

Lease Term

60 Months

Residual Value

$21,248.21

Monthly Lease Payment

$1,483.56

Expected Output

Metric

Value

Effective Interest Rate

10.50%

Critical Logic Notes

Tax Brackets: The calculator must handle income crossing tax brackets. For example, if salary is $180k, part of the deduction saves 45% tax (plus medicare) and part might save 37% tax if the taxable income drops below $135k (based on FY25/26 brackets).

GST Capping: GST credits on the vehicle purchase price are capped at 1/11th of the Luxury Car Tax threshold ($69,674 for depreciation limit, usually aligned for GST purposes).

ECM (Employee Contribution Method): For ICE vehicles, the app must calculate the exact post-tax contribution required to reduce FBT liability to $0.