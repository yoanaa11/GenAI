
export interface Transaction {
  date: string;
  description: string;
  amount: number;
  category: "groceries" | "dining" | "transport" | "salary" | "bills" | "entertainment" | "health" | "shopping" | "other" | string;
  notes?: string;
}

export interface Summary {
  total_transactions: number;
  total_income: number;
  total_expenses: number;
  net_balance: number;
}

export interface CategoryBreakdown {
  category: string;
  total_spent: number;
  percentage: number;
}

export interface ExtractionResponse {
  transactions: Transaction[];
  summary: Summary;
  spending_by_category: CategoryBreakdown[];
}

export type FileStatus = 'pending' | 'processing' | 'completed' | 'error';

export interface ExtractionState {
  isLoading: boolean;
  error: string | null;
  transactions: Transaction[];
  files: File[];
  filesProcessed: number;
  totalFiles: number;
  fileStatuses: Record<string, FileStatus>;
}
