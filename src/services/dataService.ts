import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  getDocs,
  runTransaction,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_CATEGORIES } from '../lib/constants';
import { getMonthKey } from '../lib/format';
import type {
  BudgetPlan,
  Category,
  CategoryInput,
  Expense,
  ExpenseInput,
  FixedExpense,
  FixedExpenseInput,
} from '../types';

export class DuplicateFixedExpenseError extends Error {
  constructor(monthKey: string) {
    super(`This fixed expense has already been added to ${monthKey}.`);
    this.name = 'DuplicateFixedExpenseError';
  }
}

const LOCAL_KEYS = {
  categories: 'lavendr_categories_v1',
  expenses: 'lavendr_expenses_v1',
  fixedExpenses: 'lavendr_fixed_expenses_v1',
  budgets: 'lavendr_budgets_v1',
  currency: 'lavendr_currency_v1',
};

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): DocumentData {
  const cleaned: DocumentData = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      cleaned[key] = val;
    }
  }
  return cleaned;
}

// ============================================================================
// LOCAL STORAGE IMPLEMENTATION
// ============================================================================
export const localDataService = {
  getCategories(): Category[] {
    const existing = readLocal<Category[] | null>(LOCAL_KEYS.categories, null);
    if (existing && existing.length > 0) return existing;
    writeLocal(LOCAL_KEYS.categories, DEFAULT_CATEGORIES);
    return DEFAULT_CATEGORIES;
  },

  saveCategories(categories: Category[]): void {
    writeLocal(LOCAL_KEYS.categories, categories);
  },

  addCategory(input: CategoryInput): Category {
    const list = this.getCategories();
    const created: Category = {
      ...input,
      id: generateId('cat'),
      createdAt: Date.now(),
    };
    const next = [...list, created];
    this.saveCategories(next);
    return created;
  },

  updateCategory(id: string, input: Partial<CategoryInput>): Category[] {
    const next = this.getCategories().map((c) =>
      c.id === id ? { ...c, ...input } : c
    );
    this.saveCategories(next);
    return next;
  },

  deleteCategory(id: string): Category[] {
    const next = this.getCategories().filter((c) => c.id !== id);
    this.saveCategories(next);
    return next;
  },

  getExpenses(): Expense[] {
    return readLocal<Expense[]>(LOCAL_KEYS.expenses, []);
  },

  saveExpenses(expenses: Expense[]): void {
    writeLocal(LOCAL_KEYS.expenses, expenses);
  },

  addExpense(input: ExpenseInput): Expense {
    const list = this.getExpenses();
    const monthKey = getMonthKey(input.date);

    if (input.fixedExpenseId) {
      const alreadyExists = list.some(
        (e) => e.fixedExpenseId === input.fixedExpenseId && e.monthKey === monthKey
      );
      if (alreadyExists) {
        throw new DuplicateFixedExpenseError(monthKey);
      }
    }

    const now = Date.now();
    const created: Expense = {
      ...input,
      id: input.fixedExpenseId
        ? `fixed_${input.fixedExpenseId}_${monthKey}`
        : generateId('exp'),
      monthKey,
      createdAt: now,
      updatedAt: now,
    };
    const next = [created, ...list];
    this.saveExpenses(next);
    return created;
  },

  updateExpense(id: string, input: ExpenseInput): Expense[] {
    const monthKey = getMonthKey(input.date);
    const next = this.getExpenses().map((e) =>
      e.id === id
        ? {
            ...e,
            ...input,
            monthKey,
            updatedAt: Date.now(),
          }
        : e
    );
    this.saveExpenses(next);
    return next;
  },

  deleteExpense(id: string): Expense[] {
    const next = this.getExpenses().filter((e) => e.id !== id);
    this.saveExpenses(next);
    return next;
  },

  getFixedExpenses(): FixedExpense[] {
    return readLocal<FixedExpense[]>(LOCAL_KEYS.fixedExpenses, []);
  },

  saveFixedExpenses(items: FixedExpense[]): void {
    writeLocal(LOCAL_KEYS.fixedExpenses, items);
  },

  addFixedExpense(input: FixedExpenseInput): FixedExpense {
    const list = this.getFixedExpenses();
    const now = Date.now();
    const created: FixedExpense = {
      ...input,
      id: generateId('fix'),
      createdAt: now,
      updatedAt: now,
    };
    const next = [created, ...list];
    this.saveFixedExpenses(next);
    return created;
  },

  updateFixedExpense(id: string, input: FixedExpenseInput): FixedExpense[] {
    const next = this.getFixedExpenses().map((f) =>
      f.id === id ? { ...f, ...input, updatedAt: Date.now() } : f
    );
    this.saveFixedExpenses(next);
    return next;
  },

  deleteFixedExpense(id: string): FixedExpense[] {
    const next = this.getFixedExpenses().filter((f) => f.id !== id);
    this.saveFixedExpenses(next);
    return next;
  },

  getCurrency(): string {
    return readLocal<string>(LOCAL_KEYS.currency, 'INR');
  },

  setCurrency(currency: string): void {
    writeLocal(LOCAL_KEYS.currency, currency);
  },

  getBudgets(): Record<string, BudgetPlan> {
    return readLocal<Record<string, BudgetPlan>>(LOCAL_KEYS.budgets, {});
  },

  saveBudget(plan: Omit<BudgetPlan, 'id' | 'updatedAt'>): Record<string, BudgetPlan> {
    const existing = this.getBudgets();
    const next: Record<string, BudgetPlan> = {
      ...existing,
      [plan.periodKey]: {
        ...plan,
        id: plan.periodKey,
        updatedAt: Date.now(),
      },
    };
    writeLocal(LOCAL_KEYS.budgets, next);
    return next;
  },
};

// ============================================================================
// FIRESTORE IMPLEMENTATION
// ============================================================================
function userCol(uid: string, name: string) {
  if (!db) throw new Error('Firestore is not initialized');
  return collection(db, 'users', uid, name);
}

function userDoc(uid: string, name: string, docId: string) {
  if (!db) throw new Error('Firestore is not initialized');
  return doc(db, 'users', uid, name, docId);
}

export const firestoreDataService = {
  async ensureDefaultCategories(uid: string): Promise<void> {
    const snap = await getDocs(userCol(uid, 'categories'));
    if (snap.empty) {
      await Promise.all(
        DEFAULT_CATEGORIES.map((cat) =>
          setDoc(userDoc(uid, 'categories', cat.id), {
            name: cat.name,
            icon: cat.icon,
            color: cat.color,
            createdAt: cat.createdAt,
          })
        )
      );
    }
  },

  subscribeCategories(uid: string, cb: (items: Category[]) => void): Unsubscribe {
    const q = query(userCol(uid, 'categories'), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => {
      const items: Category[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Category, 'id'>),
      }));
      cb(items);
    });
  },

  async addCategory(uid: string, input: CategoryInput): Promise<void> {
    await addDoc(userCol(uid, 'categories'), {
      ...stripUndefined(input as Record<string, unknown>),
      createdAt: Date.now(),
    });
  },

  async updateCategory(uid: string, id: string, input: Partial<CategoryInput>): Promise<void> {
    await updateDoc(
      userDoc(uid, 'categories', id),
      stripUndefined(input as Record<string, unknown>)
    );
  },

  async deleteCategory(uid: string, id: string): Promise<void> {
    await deleteDoc(userDoc(uid, 'categories', id));
  },

  subscribeExpenses(uid: string, cb: (items: Expense[]) => void): Unsubscribe {
    const q = query(userCol(uid, 'expenses'), orderBy('date', 'desc'));
    return onSnapshot(q, (snap) => {
      const items: Expense[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Expense, 'id'>),
      }));
      items.sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      });
      cb(items);
    });
  },

  async addExpense(uid: string, input: ExpenseInput): Promise<void> {
    if (!db) throw new Error('Firestore is not initialized');
    const monthKey = getMonthKey(input.date);
    const now = Date.now();
    const payload = stripUndefined({
      ...input,
      monthKey,
      createdAt: now,
      updatedAt: now,
    } as Record<string, unknown>);

    if (input.fixedExpenseId) {
      // Deterministic ID per (fixedExpenseId, monthKey) guarantees
      // a fixed expense can only ever be added ONCE per month atomically.
      const deterministicId = `fixed_${input.fixedExpenseId}_${monthKey}`;
      const targetRef = userDoc(uid, 'expenses', deterministicId);
      await runTransaction(db, async (tx) => {
        const existing = await tx.get(targetRef);
        if (existing.exists()) {
          throw new DuplicateFixedExpenseError(monthKey);
        }
        tx.set(targetRef, payload);
      });
      return;
    }

    await addDoc(userCol(uid, 'expenses'), payload);
  },

  async updateExpense(uid: string, id: string, input: ExpenseInput): Promise<void> {
    const monthKey = getMonthKey(input.date);
    await updateDoc(
      userDoc(uid, 'expenses', id),
      stripUndefined({
        ...input,
        monthKey,
        updatedAt: Date.now(),
      } as Record<string, unknown>)
    );
  },

  async deleteExpense(uid: string, id: string): Promise<void> {
    await deleteDoc(userDoc(uid, 'expenses', id));
  },

  subscribeFixedExpenses(uid: string, cb: (items: FixedExpense[]) => void): Unsubscribe {
    const q = query(userCol(uid, 'fixedExpenses'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      const items: FixedExpense[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FixedExpense, 'id'>),
      }));
      cb(items);
    });
  },

  async addFixedExpense(uid: string, input: FixedExpenseInput): Promise<void> {
    const now = Date.now();
    await addDoc(
      userCol(uid, 'fixedExpenses'),
      stripUndefined({
        ...input,
        createdAt: now,
        updatedAt: now,
      } as Record<string, unknown>)
    );
  },

  async updateFixedExpense(uid: string, id: string, input: FixedExpenseInput): Promise<void> {
    await updateDoc(
      userDoc(uid, 'fixedExpenses', id),
      stripUndefined({
        ...input,
        updatedAt: Date.now(),
      } as Record<string, unknown>)
    );
  },

  async deleteFixedExpense(uid: string, id: string): Promise<void> {
    await deleteDoc(userDoc(uid, 'fixedExpenses', id));
  },

  subscribeCurrency(uid: string, cb: (currency: string) => void): Unsubscribe {
    return onSnapshot(userDoc(uid, 'meta', 'preferences'), (snap) => {
      const data = snap.data();
      if (data && typeof data.currency === 'string') {
        cb(data.currency);
      }
    });
  },

  async setCurrency(uid: string, currency: string): Promise<void> {
    await setDoc(userDoc(uid, 'meta', 'preferences'), { currency }, { merge: true });
  },

  subscribeBudgets(
    uid: string,
    cb: (budgets: Record<string, BudgetPlan>) => void
  ): Unsubscribe {
    return onSnapshot(userCol(uid, 'budgets'), (snap) => {
      const map: Record<string, BudgetPlan> = {};
      for (const d of snap.docs) {
        const data = d.data() as Omit<BudgetPlan, 'id'>;
        map[d.id] = {
          id: d.id,
          ...data,
        };
      }
      cb(map);
    });
  },

  async saveBudget(
    uid: string,
    plan: Omit<BudgetPlan, 'id' | 'updatedAt'>
  ): Promise<void> {
    await setDoc(
      userDoc(uid, 'budgets', plan.periodKey),
      {
        periodType: plan.periodType,
        periodKey: plan.periodKey,
        masterAmount: plan.masterAmount,
        categoryBudgets: plan.categoryBudgets,
        updatedAt: Date.now(),
      },
      { merge: true }
    );
  },
};
