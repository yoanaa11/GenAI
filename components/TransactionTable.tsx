
import React, { useMemo } from 'react';
import { Transaction } from '../types';

interface TransactionTableProps {
  transactions: Transaction[];
}

const COLORS = [
  '#6366F1', // Indigo
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EF4444', // Rose
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#64748B', // Slate
];

const CATEGORY_COLORS: Record<string, string> = {
  groceries: '#10B981',
  dining: '#F59E0B',
  transport: '#6366F1',
  salary: '#059669',
  bills: '#EF4444',
  entertainment: '#8B5CF6',
  health: '#EC4899',
  shopping: '#06B6D4',
  other: '#64748B'
};

export const TransactionTable: React.FC<TransactionTableProps> = ({ transactions }) => {
  const downloadCSV = () => {
    const headers = ['Date', 'Description', 'Amount', 'Category', 'Notes'];
    const rows = transactions.map(t => [
      t.date,
      `"${t.description.replace(/"/g, '""')}"`,
      t.amount.toString(),
      t.category,
      `"${(t.notes || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `bank_transactions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const { totalIn, totalOut, netBalance, recordCount, sortedCategories } = useMemo(() => {
    const tin = transactions.reduce((acc, t) => t.amount > 0 ? acc + t.amount : acc, 0);
    const tout = transactions.reduce((acc, t) => t.amount < 0 ? acc + t.amount : acc, 0);
    const count = transactions.length;

    const catTotals = transactions.reduce((acc, t) => {
      if (t.amount < 0) {
        const cat = t.category.toLowerCase();
        acc[cat] = (acc[cat] || 0) + Math.abs(t.amount);
      }
      return acc;
    }, {} as Record<string, number>);

    const sorted = (Object.entries(catTotals) as [string, number][]).sort((a, b) => b[1] - a[1]);

    return {
      totalIn: tin,
      totalOut: tout,
      netBalance: tin + tout,
      recordCount: count,
      sortedCategories: sorted
    };
  }, [transactions]);

  const pieSlices = useMemo(() => {
    let cumulativePercent = 0;
    const absTotalOut = Math.abs(totalOut) || 1;

    return sortedCategories.map(([category, amount], index) => {
      const startPercent = cumulativePercent;
      const percent = amount / absTotalOut;
      cumulativePercent += percent;

      const getCoordinatesForPercent = (percent: number) => {
        const x = Math.cos(2 * Math.PI * percent);
        const y = Math.sin(2 * Math.PI * percent);
        return [x, y];
      };

      const [startX, startY] = getCoordinatesForPercent(startPercent);
      const [endX, endY] = getCoordinatesForPercent(cumulativePercent);
      const largeArcFlag = percent > 0.5 ? 1 : 0;

      const pathData = [
        `M ${startX} ${startY}`,
        `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`,
        `L 0 0`,
      ].join(' ');

      return {
        category,
        amount,
        percent: (percent * 100).toFixed(1),
        pathData,
        color: CATEGORY_COLORS[category] || COLORS[index % COLORS.length]
      };
    });
  }, [sortedCategories, totalOut]);

  return (
    <div className="space-y-8 animate-in fade-in duration-1000">
      <section>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
          <div>
            <h3 className="text-2xl font-black text-slate-800">Financial Insights</h3>
            <p className="text-sm text-slate-500 font-medium">Aggregated view across {recordCount} transactions</p>
          </div>
          <button
            onClick={downloadCSV}
            className="group flex items-center gap-2 bg-indigo-50 text-indigo-700 px-5 py-2.5 rounded-xl font-bold text-sm transition-all hover:bg-indigo-600 hover:text-white"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            Export to CSV
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
            <div className="flex items-center gap-3 text-slate-400 mb-3">
              <div className="bg-slate-100 p-2 rounded-xl">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <span className="text-xs font-black uppercase tracking-widest">Transactions</span>
            </div>
            <div className="text-4xl font-black text-slate-900">{recordCount}</div>
            <p className="text-[10px] text-slate-400 font-bold uppercase mt-2">Parsed correctly</p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
            <div className="flex items-center gap-3 text-emerald-500 mb-3">
              <div className="bg-emerald-50 p-2 rounded-xl">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <span className="text-xs font-black uppercase tracking-widest">Total Income</span>
            </div>
            <div className="text-4xl font-black text-emerald-600">${totalIn.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-[10px] text-slate-400 font-bold uppercase mt-2">Deposits Found</p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
            <div className="flex items-center gap-3 text-rose-500 mb-3">
              <div className="bg-rose-50 p-2 rounded-xl">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6" />
                </svg>
              </div>
              <span className="text-xs font-black uppercase tracking-widest">Total Expenses</span>
            </div>
            <div className="text-4xl font-black text-rose-600">${Math.abs(totalOut).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-[10px] text-slate-400 font-bold uppercase mt-2">Cash Outflow</p>
          </div>

          <div className={`p-6 rounded-3xl border shadow-sm transition-all hover:shadow-md ${netBalance >= 0 ? 'bg-indigo-600 border-indigo-500' : 'bg-amber-500 border-amber-400'}`}>
            <div className="flex items-center gap-3 text-white/70 mb-3">
              <div className="bg-white/20 p-2 rounded-xl">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="white">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-white">Net Balance</span>
            </div>
            <div className="text-4xl font-black text-white">
              {netBalance >= 0 ? '+' : ''}${netBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[10px] text-white/50 font-bold uppercase mt-2">Final Position</p>
          </div>
        </div>
      </section>

      {sortedCategories.length > 0 && (
        <section className="bg-white p-8 sm:p-10 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <div className="flex flex-col lg:flex-row gap-12 items-center">
            <div className="w-64 h-64 sm:w-80 sm:h-80 flex-shrink-0 relative">
              <svg viewBox="-1 -1 2 2" className="transform -rotate-90 w-full h-full drop-shadow-2xl">
                {pieSlices.map((slice) => (
                  <path
                    key={slice.category}
                    d={slice.pathData}
                    fill={slice.color}
                    className="hover:opacity-90 transition-opacity cursor-help"
                  >
                    <title>{`${slice.category.toUpperCase()}: ${slice.percent}% ($${slice.amount.toFixed(2)})`}</title>
                  </path>
                ))}
                <circle cx="0" cy="0" r="0.65" fill="white" />
                <g className="pointer-events-none transform rotate-90">
                  <text 
                    x="0" 
                    y="-0.05" 
                    textAnchor="middle" 
                    dominantBaseline="middle" 
                    className="fill-slate-900 font-black text-[0.14px]"
                  >
                    ${Math.abs(totalOut).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </text>
                  <text 
                    x="0" 
                    y="0.1" 
                    textAnchor="middle" 
                    dominantBaseline="middle" 
                    className="fill-slate-400 font-black text-[0.06px] uppercase tracking-widest"
                  >
                    SPENDING
                  </text>
                </g>
              </svg>
            </div>

            <div className="flex-1 w-full space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Spending Breakdown</h3>
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{sortedCategories.length} Categories</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
                {pieSlices.map((slice) => (
                  <div key={slice.category} className="group">
                    <div className="flex justify-between items-center mb-2 text-sm">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 shadow-sm" style={{ backgroundColor: slice.color }}></span>
                        <span className="font-bold text-slate-700 capitalize">{slice.category}</span>
                      </div>
                      <span className="font-black text-slate-900">${slice.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="w-full bg-slate-50 rounded-full h-2.5 overflow-hidden border border-slate-100">
                      <div 
                        className="h-full rounded-full transition-all duration-1000 ease-in-out group-hover:opacity-80" 
                        style={{ 
                          width: `${slice.percent}%`,
                          backgroundColor: slice.color
                        }}
                      ></div>
                    </div>
                    <div className="flex justify-between items-center mt-1.5 px-0.5">
                      <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">{slice.percent}% of expenses</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <section>
        <h3 className="text-lg font-black text-slate-800 mb-5 px-2 uppercase tracking-tight">Statement History</h3>
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 uppercase text-[9px] font-black tracking-[0.15em] border-b border-slate-100">
                  <th className="px-8 py-5">Date</th>
                  <th className="px-8 py-5">Merchant / Description</th>
                  <th className="px-8 py-5">Category</th>
                  <th className="px-8 py-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-5 text-slate-400 font-mono text-xs whitespace-nowrap">{t.date}</td>
                    <td className="px-8 py-5">
                      <div className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors line-clamp-1 text-sm">{t.description}</div>
                      {t.notes && <div className="text-[10px] text-slate-400 mt-1 font-medium italic">{t.notes}</div>}
                    </td>
                    <td className="px-8 py-5">
                      <span 
                        className="inline-flex items-center px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider border"
                        style={{ 
                          backgroundColor: (CATEGORY_COLORS[t.category.toLowerCase()] || '#F1F5F9') + '15',
                          color: CATEGORY_COLORS[t.category.toLowerCase()] || '#64748B',
                          borderColor: (CATEGORY_COLORS[t.category.toLowerCase()] || '#E2E8F0') + '40'
                        }}
                      >
                        {t.category}
                      </span>
                    </td>
                    <td className={`px-8 py-5 text-right font-black text-sm ${t.amount >= 0 ? 'text-emerald-500' : 'text-slate-900'}`}>
                      {t.amount >= 0 ? '+' : ''}{t.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
