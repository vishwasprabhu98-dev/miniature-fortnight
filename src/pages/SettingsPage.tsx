import React, { useState } from 'react';
import {
  Plus,
  Sun,
  Moon,
  Monitor,
  Pencil,
  Trash2,
  Cloud,
  HardDrive,
  LogOut,
  LogIn,
  Smartphone,
  Check,
  Coins,
  Palette,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { BottomSheet } from '../components/BottomSheet';
import {
  CATEGORY_COLORS,
  CATEGORY_ICON_KEYS,
  CURRENCIES,
} from '../lib/constants';
import type { Category, ThemeMode } from '../types';

interface SettingsPageProps {
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNotify }) => {
  const { theme, setTheme } = useTheme();
  const { user, isFirebaseEnabled, signOut, exitLocalMode } = useAuth();
  const {
    categories,
    currency,
    isCloudSynced,
    addCategory,
    updateCategory,
    deleteCategory,
    setCurrency,
  } = useData();

  const [catSheetOpen, setCatSheetOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState<string>(CATEGORY_ICON_KEYS[0]);
  const [catColor, setCatColor] = useState<string>(CATEGORY_COLORS[0]);
  const [catError, setCatError] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const openNewCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatIcon(CATEGORY_ICON_KEYS[0]);
    setCatColor(CATEGORY_COLORS[0]);
    setCatError('');
    setCatSheetOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setCatColor(cat.color);
    setCatError('');
    setCatSheetOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) {
      setCatError('Please enter a category name.');
      return;
    }

    const duplicate = categories.some(
      (c) =>
        c.name.toLowerCase() === trimmed.toLowerCase() &&
        c.id !== editingCat?.id
    );
    if (duplicate) {
      setCatError('A category with this name already exists.');
      return;
    }

    setSavingCat(true);
    try {
      if (editingCat) {
        await updateCategory(editingCat.id, {
          name: trimmed,
          icon: catIcon,
          color: catColor,
        });
        onNotify(`Category "${trimmed}" updated`);
      } else {
        await addCategory({
          name: trimmed,
          icon: catIcon,
          color: catColor,
        });
        onNotify(`Category "${trimmed}" created`);
      }
      setCatSheetOpen(false);
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Failed to save category');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (categories.length <= 1) {
      onNotify('Keep at least one spending category', 'error');
      return;
    }
    await deleteCategory(cat.id);
    onNotify(`Deleted "${cat.name}"`);
    setCatSheetOpen(false);
  };

  const themeOptions: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Lavender', icon: <Sun size={14} /> },
    { value: 'dark', label: 'Dark', icon: <Moon size={14} /> },
    { value: 'system', label: 'Auto', icon: <Monitor size={14} /> },
  ];

  return (
    <div className="space-y-6">
      {/* iOS Settings Section: Spending Categories */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between pr-1">
          <h2 className="ios-section-label">Spending Categories</h2>
          <button
            type="button"
            onClick={openNewCategory}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer transition-opacity active:opacity-70"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
            }}
          >
            <Plus size={13} strokeWidth={2.5} />
            Add
          </button>
        </div>

        <div className="ios-card rounded-[18px] overflow-hidden">
          {categories.map((cat, idx) => {
            const isLast = idx === categories.length - 1;
            return (
              <div
                key={cat.id}
                className="flex items-center gap-3 pl-3.5 pr-3"
              >
                <div
                  className="h-8 w-8 rounded-[8px] flex items-center justify-center text-white shrink-0 my-2.5"
                  style={{ backgroundColor: cat.color }}
                >
                  <CategoryIcon name={cat.icon} size={16} />
                </div>

                <div
                  className={`flex-1 min-w-0 flex items-center justify-between gap-2 py-2.5 ${
                    !isLast ? 'ios-hairline-b' : ''
                  }`}
                >
                  <span
                    className="text-[15px] font-medium truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {cat.name}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="h-7 w-7 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="h-7 w-7 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                      style={{
                        backgroundColor: 'var(--danger-soft)',
                        color: 'var(--danger)',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="ios-section-footer">
          Create custom categories for grocery, subscriptions, fuel, and more.
        </p>
      </section>

      {/* iOS Settings Section: Appearance & Currency */}
      <section className="space-y-1.5">
        <h2 className="ios-section-label">Appearance & Currency</h2>

        <div className="ios-card rounded-[18px] overflow-hidden">
          {/* Theme row */}
          <div className="px-3.5 py-3 ios-hairline-b space-y-2.5">
            <div className="flex items-center gap-3">
              <div
                className="h-7 w-7 rounded-[7px] flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: '#7C5CFF' }}
              >
                <Palette size={15} />
              </div>
              <span
                className="text-[15px] font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Theme
              </span>
            </div>

            <div
              className="grid grid-cols-3 p-0.5 rounded-[10px]"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              {themeOptions.map((opt) => {
                const active = theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTheme(opt.value)}
                    className="flex items-center justify-center gap-1.5 py-1.5 rounded-[8px] text-[12px] font-semibold transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    }}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Currency row */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-3">
            <div className="flex items-center gap-3">
              <div
                className="h-7 w-7 rounded-[7px] flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: '#10B981' }}
              >
                <Coins size={15} />
              </div>
              <label
                htmlFor="currency-select"
                className="text-[15px] font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Currency
              </label>
            </div>

            <select
              id="currency-select"
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value);
                onNotify(`Currency changed to ${e.target.value}`);
              }}
              className="bg-transparent text-[14px] font-medium outline-none text-right cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* iOS Settings Section: Firebase Cloud Sync */}
      <section className="space-y-1.5">
        <h2 className="ios-section-label">Cloud Sync</h2>

        <div className="ios-card rounded-[18px] overflow-hidden">
          {isCloudSynced && user ? (
            <>
              <div className="flex items-center gap-3 px-3.5 py-3 ios-hairline-b">
                <div
                  className="h-8 w-8 rounded-[8px] flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: 'var(--success)' }}
                >
                  <Cloud size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[15px] font-medium truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Firebase Connected
                  </div>
                  <div
                    className="text-[12px] truncate"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {user.email || user.displayName || 'Authenticated Account'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  onNotify('Signed out');
                }}
                className="w-full py-3 text-[15px] font-medium flex items-center justify-center gap-1.5 cursor-pointer active:opacity-60"
                style={{ color: 'var(--danger)' }}
              >
                <LogOut size={15} />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3 px-3.5 py-3">
                <div
                  className="h-8 w-8 rounded-[8px] flex items-center justify-center text-white shrink-0 mt-0.5"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <HardDrive size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[15px] font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Local Device Storage
                  </div>
                  <p
                    className="text-[12px] mt-0.5 leading-snug"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {isFirebaseEnabled
                      ? 'Sign in to sync your ledger and fixed bills across all devices.'
                      : 'Add Firebase credentials in .env.local to enable cloud sync.'}
                  </p>
                </div>
              </div>

              {isFirebaseEnabled && (
                <button
                  type="button"
                  onClick={exitLocalMode}
                  className="w-full py-3 ios-hairline-t text-[15px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:opacity-60"
                  style={{ color: 'var(--accent)' }}
                >
                  <LogIn size={15} />
                  Sign In to Firebase Sync
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Install PWA Info */}
      <section className="space-y-1.5">
        <h2 className="ios-section-label">Install App</h2>
        <div className="ios-card rounded-[18px] p-3.5 flex items-start gap-3">
          <div
            className="h-8 w-8 rounded-[8px] flex items-center justify-center text-white shrink-0 mt-0.5"
            style={{ backgroundColor: '#6366F1' }}
          >
            <Smartphone size={16} />
          </div>
          <div
            className="text-[13px] leading-snug"
            style={{ color: 'var(--text-secondary)' }}
          >
            <strong
              className="block text-[14px] font-semibold mb-0.5"
              style={{ color: 'var(--text-primary)' }}
            >
              Add to Home Screen
            </strong>
            On iPhone Safari tap <strong>Share → Add to Home Screen</strong>. On
            Android Chrome tap <strong>Menu → Install App</strong> for a full-screen
            native app experience.
          </div>
        </div>
      </section>

      {/* Create / Edit Category Bottom Sheet */}
      <BottomSheet
        open={catSheetOpen}
        onClose={() => setCatSheetOpen(false)}
        title={editingCat ? 'Edit Category' : 'New Category'}
        subtitle="Customize name, icon, and color"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {/* Live Preview */}
          <div className="flex items-center justify-center py-2">
            <div className="ios-card inline-flex items-center gap-2.5 px-4 py-2.5 rounded-[16px]">
              <span
                className="h-9 w-9 rounded-[10px] flex items-center justify-center text-white"
                style={{ backgroundColor: catColor }}
              >
                <CategoryIcon name={catIcon} size={18} />
              </span>
              <span
                className="text-[15px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {catName.trim() || 'Category Name'}
              </span>
            </div>
          </div>

          <div className="ios-card rounded-[16px] px-4 py-3">
            <label
              className="block text-[11px] font-semibold uppercase tracking-wide mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Name
            </label>
            <input
              type="text"
              value={catName}
              onChange={(e) => {
                setCatName(e.target.value);
                setCatError('');
              }}
              placeholder="e.g., Grocery, Subscription, Fuel"
              maxLength={32}
              autoFocus
              className="w-full bg-transparent text-[15px] outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div className="ios-card rounded-[16px] p-3.5 space-y-2.5">
            <label
              className="block text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Color
            </label>
            <div className="flex flex-wrap gap-2.5">
              {CATEGORY_COLORS.map((color) => {
                const active = catColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setCatColor(color)}
                    aria-label={`Color ${color}`}
                    className="h-9 w-9 rounded-full flex items-center justify-center text-white cursor-pointer transition-transform active:scale-90"
                    style={{
                      backgroundColor: color,
                      boxShadow: active
                        ? `0 0 0 2.5px var(--bg-surface), 0 0 0 4.5px ${color}`
                        : 'none',
                    }}
                  >
                    {active && <Check size={16} strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="ios-card rounded-[16px] p-3.5 space-y-2.5">
            <label
              className="block text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Icon
            </label>
            <div className="grid grid-cols-6 gap-2">
              {CATEGORY_ICON_KEYS.map((iconKey) => {
                const active = catIcon === iconKey;
                return (
                  <button
                    key={iconKey}
                    type="button"
                    onClick={() => setCatIcon(iconKey)}
                    className="h-11 rounded-[12px] flex items-center justify-center border cursor-pointer transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-input)',
                      borderColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    <CategoryIcon name={iconKey} size={18} />
                  </button>
                );
              })}
            </div>
          </div>

          {catError && (
            <div
              className="rounded-[12px] px-3.5 py-2.5 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--danger)',
              }}
            >
              {catError}
            </div>
          )}

          <button
            type="submit"
            disabled={savingCat}
            className="w-full h-12 rounded-[14px] font-semibold text-[15px] text-white cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {savingCat
              ? 'Saving...'
              : editingCat
                ? 'Save Category'
                : 'Create Category'}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
