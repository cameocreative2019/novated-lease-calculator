import { Download } from 'lucide-react';
import { ComparisonResult } from '../../engine/types';

interface Props {
    results: ComparisonResult;
    inputs: any; // Using any for the store state to avoid circular deps or complex type imports if not strictly needed, but ideally should be CalculatorState
}

export const DownloadResultsButton = ({ results, inputs }: Props) => {
    const handleDownload = () => {
        const data = {
            timestamp: new Date().toISOString(),
            inputs,
            results
        };

        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `novated-lease-calc-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <button
            onClick={handleDownload}
            className="bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg shadow-sm hover:bg-slate-50 flex items-center gap-2 transition-colors"
            title="Download Results JSON"
        >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline text-xs font-medium">Export</span>
        </button>
    );
};
