import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  firestoreDataService,
  localDataService,
  DuplicateFixedExpenseError,
} from '../services/dataService';
import { getDateForMonth } from '../lib/format';
import type {
  BudgetPlan,
  Category,
  CategoryInput,
  Expense,
  ExpenseInput,
  FixedExpense,
  FixedExpenseInput,
} from '../types';

interface DataContextValue {
  categories: Category[];
  expenses: Expense[];
  fixedExpenses: FixedExpense[];
  budgets: Record<string, BudgetPlan>;
  currency: string;
  loadingData: boolean;
  isCloudSynced: boolean;

  addCategory: (input: CategoryInput) => Promise<void>;
  updateCategory: (id: string, input: Partial<CategoryInput>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  addExpense: (input: ExpenseInput) => Promise<void>;
  updateExpense: (id: string, input: ExpenseInput) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  addFixedExpense: (input: FixedExpenseInput) => Promise<void>;
  updateFixedExpense: (id: string, input: FixedExpenseInput) => Promise<void>;
  deleteFixedExpense: (id: string) => Promise<void>;

  addFixedExpenseToLedger: (
    fixed: FixedExpense,
    monthKey: string,
    options?: { amount?: number; date?: string; notes?: string }
  ) => Promise<void>;
  getFixedExpenseLedgerEntry: (fixedExpenseId: string, monthKey: string) => Expense | undefined;

  saveBudget: (plan: Omit<BudgetPlan, 'id' | 'updatedAt'>) => Promise<void>;

  setCurrency: (currency: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isFirebaseEnabled, useLocalMode } = useAuth();
  const isCloudSynced = Boolean(isFirebaseEnabled && user && !useLocalMode);

  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpense[]>([]);
  const [budgets, setBudgets] = useState<Record<string, BudgetPlan>>({});
  const [currency, setCurrencyState] = useState<string>('INR');
  const [loadingData, setLoadingData] = useState<boolean>(true);

  useEffect(() => {
    if (isCloudSynced && user) {
      setLoadingData(true);
      let active = true;

      firestoreDataService.ensureDefaultCategories(user.uid).catch(console.error);

      const unsubCats = firestoreDataService.subscribeCategories(user.uid, (items) => {
        if (active) setCategories(items);
      });
      const unsubExps = firestoreDataService.subscribeExpenses(user.uid, (items) => {
        if (active) {
          setExpenses(items);
          setLoadingData(false);
        }
      });
      const unsubFixed = firestoreDataService.subscribeFixedExpenses(user.uid, (items) => {
        if (active) setFixedExpenses(items);
      });
      const unsubBudgets = firestoreDataService.subscribeBudgets(user.uid, (map) => {
        if (active) setBudgets(map);
      });
      const unsubCurr = firestoreDataService.subscribeCurrency(user.uid, (c) => {
        if (active) setCurrencyState(c);
      });

      return () => {
        active = false;
        unsubCats();
        unsubExps();
        unsubFixed();
        unsubBudgets();
        unsubCurr();
      };
    } else {
      setCategories(localDataService.getCategories());
      setExpenses(localDataService.getExpenses());
      setFixedExpenses(localDataService.getFixedExpenses());
      setBudgets(localDataService.getBudgets());
      setCurrencyState(localDataService.getCurrency());
      setLoadingData(false);
    }
  }, [isCloudSynced, user]);

  const addCategory = async (input: CategoryInput) => {
    if (isCloudSynced && user) {
      await firestoreDataService.addCategory(user.uid, input);
    } else {
      const created = localDataService.addCategory(input);
      setCategories((prev) => [...prev, created]);
    }
  };

  const updateCategory = async (id: string, input: Partial<CategoryInput>) => {
    if (isCloudSynced && user) {
      await firestoreDataService.updateCategory(user.uid, id, input);
    } else {
      setCategories(localDataService.updateCategory(id, input));
    }
  };

  const deleteCategory = async (id: string) => {
    if (isCloudSynced && user) {
      await firestoreDataService.deleteCategory(user.uid, id);
    } else {
      setCategories(localDataService.deleteCategory(id));
    }
  };

  const addExpense = async (input: ExpenseInput) => {
    if (isCloudSynced && user) {
      await firestoreDataService.addExpense(user.uid, input);
    } else {
      const created = localDataService.addExpense(input);
      setExpenses((prev) =>
        [created, ...prev].sort((a, b) =>
          b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt
        )
      );
    }
  };

  const updateExpense = async (id: string, input: ExpenseInput) => {
    if (isCloudSynced && user) {
      await firestoreDataService.updateExpense(user.uid, id, input);
    } else {
      const updated = localDataService.updateExpense(id, input);
      setExpenses(
        [...updated].sort((a, b) =>
          b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt
        )
      );
    }
  };

  const deleteExpense = async (id: string) => {
    if (isCloudSynced && user) {
      await firestoreDataService.deleteExpense(user.uid, id);
    } else {
      setExpenses(localDataService.deleteExpense(id));
    }
  };

  const addFixedExpense = async (input: FixedExpenseInput) => {
    if (isCloudSynced && user) {
      await firestoreDataService.addFixedExpense(user.uid, input);
    } else {
      const created = localDataService.addFixedExpense(input);
      setFixedExpenses((prev) => [created, ...prev]);
    }
  };

  const updateFixedExpense = async (id: string, input: FixedExpenseInput) => {
    if (isCloudSynced && user) {
      await firestoreDataService.updateFixedExpense(user.uid, id, input);
    } else {
      setFixedExpenses(localDataService.updateFixedExpense(id, input));
    }
  };

  const deleteFixedExpense = async (id: string) => {
    if (isCloudSynced && user) {
      await firestoreDataService.deleteFixedExpense(user.uid, id);
    } else {
      setFixedExpenses(localDataService.deleteFixedExpense(id));
    }
  };

  const getFixedExpenseLedgerEntry = (fixedExpenseId: string, monthKey: string) => {
    return expenses.find(
      (e) => e.fixedExpenseId === fixedExpenseId && e.monthKey === monthKey
    );
  };

  const addFixedExpenseToLedger = async (
    fixed: FixedExpense,
    monthKey: string,
    options?: { amount?: number; date?: string; notes?: string }
  ) => {
    // Client-side guard before hitting storage/Firestore transaction
    const existing = getFixedExpenseLedgerEntry(fixed.id, monthKey);
    if (existing) {
      throw new DuplicateFixedExpenseError(monthKey);
    }

    const entryDate = options?.date || getDateForMonth(monthKey, fixed.dueDay);
    // Ensure the entry date stays inside the selected monthKey
    const normalizedDate = entryDate.startsWith(monthKey)
      ? entryDate
      : getDateForMonth(monthKey, fixed.dueDay);

    await addExpense({
      title: fixed.title,
      amount: options?.amount ?? fixed.amount,
      categoryId: fixed.categoryId,
      spentFor: fixed.spentFor,
      spentForOtherName: fixed.spentForOtherName,
      date: normalizedDate,
      notes: options?.notes ?? fixed.notes,
      fixedExpenseId: fixed.id,
    });
  };

  const saveBudget = async (plan: Omit<BudgetPlan, 'id' | 'updatedAt'>) => {
    if (isCloudSynced && user) {
      await firestoreDataService.saveBudget(user.uid, plan);
    } else {
      setBudgets(localDataService.saveBudget(plan));
    }
  };

  const setCurrency = async (nextCurrency: string) => {
    setCurrencyState(nextCurrency);
    if (isCloudSynced && user) {
      await firestoreDataService.setCurrency(user.uid, nextCurrency);
    } else {
      localDataService.setCurrency(nextCurrency);
    }
  };

  const value = useMemo<DataContextValue>(
    () => ({
      categories,
      expenses,
      fixedExpenses,
      budgets,
      currency,
      loadingData,
      isCloudSynced,
      addCategory,
      updateCategory,
      deleteCategory,
      addExpense,
      updateExpense,
      deleteExpense,
      addFixedExpense,
      updateFixedExpense,
      deleteFixedExpense,
      addFixedExpenseToLedger,
      getFixedExpenseLedgerEntry,
      saveBudget,
      setCurrency,
    }),
    [categories, expenses, fixedExpenses, budgets, currency, loadingData, isCloudSynced]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
