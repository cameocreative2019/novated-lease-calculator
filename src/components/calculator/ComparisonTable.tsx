
import { ComparisonResult } from '../../engine/types';

interface Props {
  data: ComparisonResult;
  showCashScenario: boolean;
  showKeepCurrent: boolean;
}

export const ComparisonTable = ({ data, showCashScenario, showKeepCurrent }: Props) => {
  const { keep, cash, loan, lease } = data.scenarios;
  const term = data.termYears;

  const fmt = (v: number) =>
    new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(v);

  const Row = ({ label, v1, v2, v3, v4, notes, isSubtle = false, isHighlight = false }: any) => (
    <tr className={`hover:bg-slate-50/50 transition-colors border-b border-slate-100 last:border-0 ${isSubtle ? 'text-slate-500' : ''} ${isHighlight ? 'bg-emerald-50/50' : ''}`}>
      <td className="px-4 py-3 font-medium text-slate-700 text-sm">{label}</td>
      {showKeepCurrent && (
        <td className="px-4 py-3 text-right text-slate-600 text-sm">
          {v1 !== 0 ? fmt(v1) : '-'}
          {notes && <div className="text-[10px] text-slate-400">{notes[0]}</div>}
        </td>
      )}
      {showCashScenario && (
        <td className="px-4 py-3 text-right text-purple-700 bg-purple-50/30 font-medium text-sm">
          {v2 !== 0 ? fmt(v2) : '-'}
          {notes && <div className="text-[10px] text-purple-600/70">{notes[1]}</div>}
        </td>
      )}
      <td className="px-4 py-3 text-right text-slate-600 text-sm">
        {v3 !== 0 ? fmt(v3) : '-'}
        {notes && <div className="text-[10px] text-slate-400">{notes[2]}</div>}
      </td>
      <td className="px-4 py-3 text-right text-emerald-700 font-medium bg-emerald-50/30 text-sm">
        {v4 !== 0 ? fmt(v4) : '-'}
        {notes && <div className="text-[10px] text-emerald-600/70">{notes[3]}</div>}
      </td>
    </tr>
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-6">
      <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex justify-between items-center">
        <h3 className="font-bold text-slate-700">Financial Breakdown (Total over {term} Year Lease)</h3>
        <div className="text-xs text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
          Nominal Dollars
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs uppercase text-slate-500 bg-slate-50/50 border-b border-slate-100">
              <th className="px-4 py-3">Cost Component</th>
              {showKeepCurrent && <th className="px-4 py-3 text-right">Keep Car</th>}
              {showCashScenario && <th className="px-4 py-3 text-right text-purple-700 bg-purple-50/30">Cash / Offset</th>}
              <th className="px-4 py-3 text-right">Loan</th>
              <th className="px-4 py-3 text-right bg-emerald-50 text-emerald-800">Novated Lease</th>
            </tr>
          </thead>
          <tbody>
            <Row
              label="Running Costs"
              v1={keep.breakdown.runningTotal}
              v2={cash.breakdown.runningTotal}
              v3={loan.breakdown.runningTotal}
              v4={lease.breakdown.runningTotal}
              notes={['Post-Tax', 'Post-Tax', 'Post-Tax', 'Pre-Tax Budget']}
            />

            {/* NEW ROW: EV Energy Profit */}
            {lease.breakdown.chargingDelta > 0 && (
              <Row
                label="EV Energy Profit"
                v1={0} v2={0} v3={0}
                v4={-lease.breakdown.chargingDelta}
                notes={['', '', '', 'ATO Claim > Actual Cost']}
                isHighlight={true}
              />
            )}

            <Row
              label="Vehicle Cost / Depr."
              v1={keep.breakdown.principalTotal}
              v2={cash.breakdown.principalTotal}
              v3={loan.breakdown.principalTotal}
              v4={lease.breakdown.principalTotal}
              notes={['Depreciation Loss', 'Purchase Price', 'Loan Principal', 'Principal Paid']}
            />

            <tr className="hover:bg-slate-50/50 transition-colors border-b border-slate-100">
              <td className="px-4 py-3 font-medium text-slate-700 text-sm">Interest & Fees</td>
              {showKeepCurrent && <td className="px-4 py-3 text-right text-slate-600 text-sm">{fmt(keep.breakdown.interestTotal)}<div className="text-[10px] text-slate-400">Opp. Cost</div></td>}
              {showCashScenario && <td className="px-4 py-3 text-right text-purple-700 bg-purple-50/30 font-medium text-sm">{fmt(cash.breakdown.interestTotal)}<div className="text-[10px] text-purple-600/70">Offset Loss</div></td>}
              <td className="px-4 py-3 text-right text-slate-600 text-sm">{fmt(loan.breakdown.interestTotal)}<div className="text-[10px] text-slate-400">Loan Interest</div></td>
              <td className="px-4 py-3 text-right text-emerald-700 font-medium bg-emerald-50/30 text-sm">{fmt(lease.breakdown.interestTotal + lease.breakdown.feesTotal)}<div className="text-[10px] text-emerald-600/70">Interest + Mgmt</div></td>
            </tr>

            <Row
              label="Tax Impact"
              v1={0} v2={0} v3={0}
              v4={lease.breakdown.taxImpact}
              notes={['', '', '', 'Income Tax Saved']}
            />
            <Row
              label="Asset Value (End)"
              v1={-keep.breakdown.assetValueAtEnd}
              v2={-cash.breakdown.assetValueAtEnd}
              v3={-loan.breakdown.assetValueAtEnd}
              v4={-lease.breakdown.assetValueAtEnd}
              notes={['Equity', 'Equity', 'Equity', 'Equity']}
            />
            <Row
              label="Residual Payout"
              v1={0} v2={0} v3={0}
              v4={lease.breakdown.residualOrBalloon}
              notes={['', '', '', 'Balloon (Inc GST)']}
            />

            <tr className="bg-slate-900 text-white font-bold text-base">
              <td className="px-4 py-4">NET COST</td>
              {showKeepCurrent && <td className="px-4 py-4 text-right">{fmt(keep.totalCost)}</td>}
              {showCashScenario && <td className="px-4 py-4 text-right text-purple-300">{fmt(cash.totalCost)}</td>}
              <td className="px-4 py-4 text-right">{fmt(loan.totalCost)}</td>
              <td className="px-4 py-4 text-right bg-emerald-600">{fmt(lease.totalCost)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};