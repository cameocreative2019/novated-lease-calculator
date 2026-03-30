import { useMemo, useCallback, useRef, useState, useEffect } from 'react';
import { Sankey } from '@nivo/sankey';
import { ComparisonResult } from '../../engine/types';
import { Info } from 'lucide-react';
import { useCalculatorStore } from '../../state/store';

interface Props {
  data: ComparisonResult;
}

export const SankeyDiagram = ({ data }: Props) => {
  const activeTab = useCalculatorStore((s) => s.sankeyTab);
  const setActiveTab = useCalculatorStore((s) => s.setSankeyTab);

  // --- 1. Node Ranking (Visual Stability) ---
  const nodeRank: Record<string, number> = {
    'Gross Salary': 0,
    'Tax & Medicare': 10,
    'Net Pay': 10,
    'Vehicle Costs': 20, // Pre-Tax contribution bucket
    'Take Home Pay': 20,
    'Loan Repayment': 30,
    'Vehicle Finance': 30,
    'Running Costs': 30,
    'EV Profit': 30 // New node for the arbitrage
  };
  const nodeSort = (a: any, b: any) => (nodeRank[a.id] || 99) - (nodeRank[b.id] || 99);

  // --- 2. Data Logic (Annualized) ---
  const { nodes, links } = useMemo(() => {
    const term = data.termYears;
    const createNode = (id: string, color: string) => ({ id, nodeColor: color });

    const annualGross = data.income.gross;
    const annualStandardNet = data.income.netStandard;
    const annualStandardTax = annualGross - annualStandardNet;

    // Colors
    const cGross = '#1e293b';
    const cTax = '#eab308';       // Yellow
    const cNet = '#64748b';
    const cVehicle = '#a855f7';   // Purple
    const cFinance = '#ef4444';   // Red
    const cRunning = '#3b82f6';   // Blue
    const cTakeHome = '#10b981';
    const cProfit = '#34d399';    // Light Green

    const fmt = (v: number) => Math.round(v);

    // --- SCENARIO: NOVATED LEASE ---
    if (activeTab === 'lease') {
      const s = data.scenarios.lease;
      const annualFinance = s.breakdown.financeTotal / term;

      // We use the "Gross" running cost (budgeted amount) for the flow entering "Vehicle Costs"
      const annualRunningBudget = s.breakdown.runningTotal / term;

      // Calculate the profit portion
      const annualProfit = s.breakdown.chargingDelta / term;

      // Actual money spent on running cars
      const annualRunningActual = annualRunningBudget - annualProfit;

      const annualPackage = annualFinance + annualRunningBudget;
      const annualTaxSaving = Math.abs(s.breakdown.taxImpact / term);
      const annualLeaseTax = annualStandardTax - annualTaxSaving;

      // Take Home = Gross - Tax - Package + Profit (Profit flows back to pocket)
      const annualTakeHome = annualGross - annualLeaseTax - annualPackage + annualProfit;

      const nodes = [
        createNode('Gross Salary', cGross),
        createNode('Vehicle Costs', cVehicle),
        createNode('Tax & Medicare', cTax),
        createNode('Net Pay', cNet),
        createNode('Take Home Pay', cTakeHome),
        createNode('Vehicle Finance', cFinance),
        createNode('Running Costs', cRunning),
      ];

      const links = [
        { source: 'Gross Salary', target: 'Vehicle Costs', value: fmt(annualPackage) },
        { source: 'Gross Salary', target: 'Tax & Medicare', value: fmt(annualLeaseTax) },
        { source: 'Gross Salary', target: 'Net Pay', value: fmt(annualTakeHome - annualProfit) }, // Base Net
        { source: 'Net Pay', target: 'Take Home Pay', value: fmt(annualTakeHome - annualProfit) },

        { source: 'Vehicle Costs', target: 'Vehicle Finance', value: fmt(annualFinance) },
      ];

      if (annualProfit > 0) {
        nodes.push(createNode('EV Profit', cProfit));
        // Split running costs into Actual vs Profit
        links.push({ source: 'Vehicle Costs', target: 'Running Costs', value: fmt(annualRunningActual) });
        links.push({ source: 'Vehicle Costs', target: 'EV Profit', value: fmt(annualProfit) });
        // Profit flows back to Take Home Pay
        links.push({ source: 'EV Profit', target: 'Take Home Pay', value: fmt(annualProfit) });
      } else {
        links.push({ source: 'Vehicle Costs', target: 'Running Costs', value: fmt(annualRunningBudget) });
      }

      return { nodes, links };
    }

    // --- SCENARIO: LOAN ---
    if (activeTab === 'loan') {
      const s = data.scenarios.loan;
      const totalRepayments = s.totalCost - s.breakdown.runningTotal + s.breakdown.assetValueAtEnd;
      const annualRepayment = totalRepayments / term;
      const annualRunning = s.breakdown.runningTotal / term;
      const annualVehicleCosts = annualRepayment + annualRunning;
      const annualDisposable = annualStandardNet - annualVehicleCosts;

      return {
        nodes: [
          createNode('Gross Salary', cGross),
          createNode('Tax & Medicare', cTax),
          createNode('Net Pay', cNet),
          createNode('Vehicle Costs', cVehicle),
          createNode('Loan Repayment', cFinance),
          createNode('Running Costs', cRunning),
          createNode('Take Home Pay', cTakeHome),
        ],
        links: [
          { source: 'Gross Salary', target: 'Tax & Medicare', value: fmt(annualStandardTax) },
          { source: 'Gross Salary', target: 'Net Pay', value: fmt(annualStandardNet) },
          { source: 'Net Pay', target: 'Vehicle Costs', value: fmt(annualVehicleCosts) },
          { source: 'Net Pay', target: 'Take Home Pay', value: fmt(annualDisposable) },
          { source: 'Vehicle Costs', target: 'Loan Repayment', value: fmt(annualRepayment) },
          { source: 'Vehicle Costs', target: 'Running Costs', value: fmt(annualRunning) },
        ]
      };
    }



    return { nodes: [], links: [] };
  }, [data, activeTab]);

  // Measure outer container; enforce minimum chart width so nivo always renders 3 columns
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(700);
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => setContainerWidth(entries[0].contentRect.width));
    ro.observe(el);
    setContainerWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const CHART_MIN_WIDTH = 560;
  const CHART_HEIGHT = 350;
  const chartWidth = Math.max(containerWidth, CHART_MIN_WIDTH);

  const fmt = (v: number) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(v);
  const LABEL_THRESHOLD = data.income.gross * 0.02;
  const ALWAYS_SHOW = ['Take Home Pay', 'Tax & Medicare', 'Net Pay', 'Vehicle Costs', 'EV Profit'];

  const CustomLabels = useCallback(({ nodes, width }: any) => {
    return nodes.map((node: any) => {
      if (!ALWAYS_SHOW.includes(node.id) && node.value < LABEL_THRESHOLD) return null;
      const isLeft = node.x < width / 2;
      const x = isLeft ? node.x - 12 : node.x + node.width + 12;
      const textAnchor = isLeft ? 'end' : 'start';
      return (
        <g key={node.id} transform={`translate(${x},${node.y + node.height / 2})`} style={{ pointerEvents: 'none' }}>
          <text textAnchor={textAnchor} dominantBaseline="middle" style={{ fontSize: 11, fontWeight: 600, fill: '#334155' }}>
            <tspan x="0" dy="-0.6em">{node.id}</tspan>
            <tspan x="0" dy="1.2em" fontSize={10} fill="#64748b">{fmt(node.value)}</tspan>
          </text>
        </g>
      );
    });
  }, [LABEL_THRESHOLD]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 mt-6">
      <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-4">
        <div>
          <h3 className="font-bold text-slate-700">Salary & Tax Impact (1 Year)</h3>
          <p className="text-xs text-slate-400 mt-1">Values shown inline.</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg overflow-x-auto">
          {(['lease', 'loan'] as const).map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all capitalize whitespace-nowrap ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {tab === 'lease' ? 'Novated Lease' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Measure available width; scroll horizontally when narrower than CHART_MIN_WIDTH */}
      <div ref={wrapperRef} className="w-full">
        <div className="overflow-x-auto -mx-4 sm:-mx-6">
          <div style={{ width: chartWidth, height: CHART_HEIGHT }} className="px-4 sm:px-6">
          <Sankey
            width={chartWidth}
            height={CHART_HEIGHT}
            data={{ nodes, links }}
            sort={nodeSort}
            margin={{ top: 20, right: 130, bottom: 20, left: 130 }}
            align="justify"
            colors={(node) => node.nodeColor}
            nodeOpacity={1}
            nodeThickness={18}
            nodeInnerPadding={3}
          nodeBorderRadius={3}
          linkBlendMode="multiply"
          linkOpacity={0.25}
          linkHoverOpacity={0.6}
          enableLinkGradient={true}
          animate={false}
          enableLabels={false}
          layers={['links', 'nodes', CustomLabels as any]}
          theme={{
            tooltip: {
              container: {
                background: '#ffffff',
                fontSize: '12px',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                padding: '8px 12px'
              },
            },
          }}
          linkTooltip={({ link }) => (
            <div className="bg-white px-3 py-2 rounded-lg shadow-lg border border-slate-100">
              <span className="font-semibold text-slate-700">{link.source.id}</span>
              <span className="text-slate-400 mx-2">→</span>
              <span className="font-semibold text-slate-700">{link.target.id}</span>
              <div className="font-mono text-blue-600 font-bold mt-1">{fmt(link.value)}</div>
            </div>
          )}
          />
          </div>
        </div>
      </div>

      <div className="mt-4 p-3 bg-slate-50 rounded-lg text-xs text-slate-600 border border-slate-100 flex gap-3">
        <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
        <div>
          <strong>How to read this:</strong> The flow starts with your <strong>Gross Salary</strong>.
          In a Lease, <strong>Vehicle Costs</strong> are deducted <em>before</em> tax.
          If you have an EV, notice the <strong>EV Profit</strong> stream flowing back into your <strong>Take Home Pay</strong> — this represents tax-free reimbursement for charging you did cheaply (or free via solar).
        </div>
      </div>
    </div>
  );
};