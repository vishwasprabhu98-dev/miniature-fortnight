export type SpentForOption =
  | 'myself'
  | 'family'
  | 'father'
  | 'mother'
  | 'friend'
  | 'other';

export type ThemeMode = 'light' | 'dark' | 'system';

export type TabKey = 'ledger' | 'fixed' | 'stats' | 'settings';

export type BudgetPeriodType = 'monthly' | 'yearly';

export interface BudgetPlan {
  id: string; // periodKey: 'YYYY-MM' or 'YYYY'
  periodType: BudgetPeriodType;
  periodKey: string;
  masterAmount: number;
  categoryBudgets: Record<string, number>;
  updatedAt: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  createdAt: number;
}

export type TransactionType = 'debit' | 'credit';

export interface Expense {
  id: string;
  type?: TransactionType; // defaults to 'debit'
  title: string;
  amount: number;
  categoryId: string;
  creditSource?: string;
  spentFor: SpentForOption;
  spentForOtherName?: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  notes?: string;
  fixedExpenseId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface FixedExpense {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  spentFor: SpentForOption;
  spentForOtherName?: string;
  dueDay?: number; // 1-31
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserPreferences {
  currency: string;
  theme: ThemeMode;
}

export type ExpenseInput = Omit<Expense, 'id' | 'createdAt' | 'updatedAt' | 'monthKey'>;
export type FixedExpenseInput = Omit<FixedExpense, 'id' | 'createdAt' | 'updatedAt'>;
export type CategoryInput = Omit<Category, 'id' | 'createdAt'>;
