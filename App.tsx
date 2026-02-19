
import React, { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { TransactionTable } from './components/TransactionTable';
import { ExtractionState, FileStatus, Transaction } from './types';
import { extractTransactionsFromFile } from './services/geminiService';

const App: React.FC = () => {
  const [state, setState] = useState<ExtractionState>({
    isLoading: false,
    error: null,
    transactions: [],
    files: [],
    filesProcessed: 0,
    totalFiles: 0,
    fileStatuses: {}
  });

  const handleProcess = async () => {
    if (state.files.length === 0) return;

    const total = state.files.length;
    const initialStatuses: Record<string, FileStatus> = {};
    state.files.forEach(f => {
      initialStatuses[f.name] = 'pending';
    });

    setState(prev => ({ 
      ...prev, 
      isLoading: true, 
      error: null, 
      filesProcessed: 0, 
      totalFiles: total,
      fileStatuses: initialStatuses,
      transactions: []
    }));

    // Temporary storage to prevent duplicates across files
    const seenTransactions = new Set<string>();
    const allExtractedTransactions: Transaction[] = [];

    for (let i = 0; i < state.files.length; i++) {
      const file = state.files[i];
      
      setState(prev => ({
        ...prev,
        fileStatuses: { ...prev.fileStatuses, [file.name]: 'processing' }
      }));

      try {
        const result = await extractTransactionsFromFile(file);
        
        // Basic deduplication logic: check if date + description + amount already exists
        const newTransactions = result.transactions.filter(t => {
          const key = `${t.date}|${t.description}|${t.amount}`;
          if (seenTransactions.has(key)) return false;
          seenTransactions.add(key);
          return true;
        });

        allExtractedTransactions.push(...newTransactions);

        setState(prev => ({
          ...prev,
          filesProcessed: i + 1,
          transactions: [...allExtractedTransactions].sort((a, b) => b.date.localeCompare(a.date)),
          fileStatuses: { ...prev.fileStatuses, [file.name]: 'completed' }
        }));
      } catch (err: any) {
        console.error(`Error processing ${file.name}:`, err);
        setState(prev => ({
          ...prev,
          fileStatuses: { ...prev.fileStatuses, [file.name]: 'error' }
        }));
      }
    }

    setState(prev => ({
      ...prev,
      isLoading: false,
      error: prev.transactions.length === 0 ? "No unique transactions could be extracted from these documents." : null
    }));
  };

  const reset = () => {
    setState({
      isLoading: false,
      error: null,
      transactions: [],
      files: [],
      filesProcessed: 0,
      totalFiles: 0,
      fileStatuses: {}
    });
  };

  const progressPercentage = state.totalFiles > 0 
    ? Math.round((state.filesProcessed / state.totalFiles) * 100) 
    : 0;

  return (
    <div className="min-h-screen pb-12">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 text-white p-1.5 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-indigo-800">
              StatementScan AI
            </h1>
          </div>
          {state.transactions.length > 0 && (
            <button
              onClick={reset}
              className="text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors"
            >
              Reset All
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-8">
        {!state.isLoading && state.transactions.length === 0 && (
          <div className="mb-10 text-center md:text-left">
            <h2 className="text-4xl font-black text-slate-900 tracking-tight leading-tight">
              AI-Powered Bank Statement <span className="text-indigo-600">OCR</span>
            </h2>
            <p className="mt-2 text-slate-500 max-w-2xl text-lg mx-auto md:mx-0">
              Extract, categorize, and visualize transactions from any bank statement. Upload PDFs or images to get a clean CSV in seconds.
            </p>
          </div>
        )}

        {state.isLoading && (
          <div className="max-w-3xl mx-auto space-y-8 py-10 animate-in fade-in zoom-in-95 duration-500">
            <div className="text-center space-y-2">
              <h3 className="text-2xl font-black text-slate-800">Processing Statements...</h3>
              <p className="text-slate-500 font-medium">Document {state.filesProcessed + 1} of {state.totalFiles}</p>
            </div>

            <div className="relative pt-1">
              <div className="flex mb-2 items-center justify-between">
                <div>
                  <span className="text-xs font-bold inline-block py-1 px-2 uppercase rounded-full text-indigo-600 bg-indigo-100">
                    Total Progress
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold inline-block text-indigo-600">
                    {progressPercentage}%
                  </span>
                </div>
              </div>
              <div className="overflow-hidden h-3 mb-4 text-xs flex rounded-full bg-indigo-100 shadow-inner">
                <div 
                  style={{ width: `${progressPercentage}%` }} 
                  className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-indigo-600 transition-all duration-500 ease-out"
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm text-center">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Items Extracted</div>
                <div className="text-3xl font-black text-indigo-600">{state.transactions.length}</div>
              </div>
              <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm text-center">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Queue Status</div>
                <div className="text-3xl font-black text-slate-800">{state.totalFiles - state.filesProcessed} Left</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <span className="font-bold text-slate-700">Analysis Queue</span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {state.files.map((file) => (
                  <div key={file.name} className="px-6 py-3 flex items-center justify-between bg-white">
                    <div className="flex items-center gap-3 overflow-hidden">
                      {state.fileStatuses[file.name] === 'completed' ? (
                        <div className="bg-emerald-100 p-1 rounded-full flex-shrink-0">
                          <svg className="h-4 w-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      ) : state.fileStatuses[file.name] === 'processing' ? (
                        <div className="bg-indigo-100 p-1 rounded-full flex-shrink-0">
                          <svg className="animate-spin h-4 w-4 text-indigo-600" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        </div>
                      ) : (
                        <div className="bg-slate-100 p-1 rounded-full flex-shrink-0">
                          <div className="h-4 w-4"></div>
                        </div>
                      )}
                      <span className={`text-sm font-medium truncate ${state.fileStatuses[file.name] === 'processing' ? 'text-indigo-600' : 'text-slate-600'}`}>
                        {file.name}
                      </span>
                    </div>
                    <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded flex-shrink-0 ml-4 ${
                      state.fileStatuses[file.name] === 'completed' ? 'bg-emerald-50 text-emerald-600' :
                      state.fileStatuses[file.name] === 'processing' ? 'bg-indigo-50 text-indigo-600' :
                      state.fileStatuses[file.name] === 'error' ? 'bg-rose-50 text-rose-600' :
                      'bg-slate-50 text-slate-400'
                    }`}>
                      {state.fileStatuses[file.name]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!state.isLoading && state.transactions.length === 0 && (
          <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <FileUpload
              files={state.files}
              onFilesChange={(files) => setState(prev => ({ ...prev, files }))}
              isLoading={state.isLoading}
            />

            {state.error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 px-6 py-4 rounded-2xl flex items-center gap-4 shadow-sm">
                <div className="bg-rose-100 p-2 rounded-full">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className="font-bold">Extraction Failed</p>
                  <p className="text-sm opacity-90">{state.error}</p>
                </div>
              </div>
            )}

            <button
              disabled={state.files.length === 0 || state.isLoading}
              onClick={handleProcess}
              className={`w-full py-5 rounded-2xl font-black text-xl shadow-2xl transition-all transform active:scale-[0.97] flex items-center justify-center gap-4 ${
                state.files.length === 0 || state.isLoading
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-indigo-500/40'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Analyze Statements ({state.files.length})</span>
            </button>
          </div>
        )}

        {!state.isLoading && state.transactions.length > 0 && (
          <TransactionTable transactions={state.transactions} />
        )}
      </main>

      {state.transactions.length > 0 && !state.isLoading && (
        <div className="fixed bottom-8 right-8 z-40">
          <button
            onClick={reset}
            className="group flex items-center gap-3 bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-2xl hover:bg-slate-800 transition-all hover:-translate-y-1 active:translate-y-0"
          >
            <div className="bg-white/20 p-1 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <span className="font-bold">Process More</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
