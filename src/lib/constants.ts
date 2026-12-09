import type { Category, SpentForOption } from '../types';

export const SPENT_FOR_OPTIONS: { value: SpentForOption; label: string }[] = [
  { value: 'myself', label: 'Myself' },
  { value: 'family', label: 'Family' },
  { value: 'father', label: 'Father' },
  { value: 'mother', label: 'Mother' },
  { value: 'friend', label: 'Friend' },
  { value: 'other', label: 'Other' },
];

export const CREDIT_SOURCES = [
  'Salary',
  'Bonus',
  'Freelance',
  'Refund',
  'Investment',
  'Gift',
  'Other',
] as const;

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'AED', symbol: 'د.إ', label: 'UAE Dirham (AED)' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (A$)' },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar (C$)' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)' },
] as const;

export const CATEGORY_COLORS = [
  '#7C5CFF', // Lavender primary
  '#9B6BFF', // Orchid
  '#EC4899', // Pink
  '#F43F5E', // Rose
  '#F97316', // Orange
  '#EAB308', // Amber
  '#10B981', // Emerald
  '#14B8A6', // Teal
  '#06B6D4', // Cyan
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
];

export const CATEGORY_ICON_KEYS = [
  'shopping-cart',
  'repeat',
  'fuel',
  'utensils',
  'home',
  'zap',
  'heart-pulse',
  'shopping-bag',
  'car',
  'film',
  'wifi',
  'smartphone',
  'graduation-cap',
  'gift',
  'plane',
  'dumbbell',
  'coffee',
  'wallet',
] as const;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-grocery', name: 'Grocery', icon: 'shopping-cart', color: '#10B981', createdAt: 1 },
  { id: 'cat-subscription', name: 'Subscription', icon: 'repeat', color: '#7C5CFF', createdAt: 2 },
  { id: 'cat-fuel', name: 'Fuel', icon: 'fuel', color: '#F97316', createdAt: 3 },
  { id: 'cat-dining', name: 'Dining', icon: 'utensils', color: '#EC4899', createdAt: 4 },
  { id: 'cat-housing', name: 'Rent & Home', icon: 'home', color: '#6366F1', createdAt: 5 },
  { id: 'cat-utilities', name: 'Utilities', icon: 'zap', color: '#EAB308', createdAt: 6 },
  { id: 'cat-health', name: 'Healthcare', icon: 'heart-pulse', color: '#F43F5E', createdAt: 7 },
  { id: 'cat-shopping', name: 'Shopping', icon: 'shopping-bag', color: '#9B6BFF', createdAt: 8 },
  { id: 'cat-transport', name: 'Transport', icon: 'car', color: '#06B6D4', createdAt: 9 },
  { id: 'cat-internet', name: 'Internet & Phone', icon: 'wifi', color: '#3B82F6', createdAt: 10 },
];
