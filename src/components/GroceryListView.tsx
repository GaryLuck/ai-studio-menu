import {useMemo, useState} from 'react';
import {
  Check,
  Copy,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {GroceryCategory, GroceryEntry} from '../types/mealPlanner';
import {
  COMMON_UNITS,
  GROCERY_CATEGORIES,
  formatGroceryListText,
  groupGroceryByCategory,
} from '../utils/mealPlanner';

interface GroceryListViewProps {
  entries: GroceryEntry[];
  weekLabel: string;
  scope: 'week' | 'all';
  onChangeScope: (scope: 'week' | 'all') => void;
  onToggleEntry: (entry: GroceryEntry) => void;
  onAddCustomItem: (item: {
    name: string;
    amount: number;
    unit: string;
    category: GroceryCategory;
  }) => void;
  onDeleteCustomItem: (customId: string) => void;
  onClearCheckedCustomAndReset: () => void;
  onGoToPlanner: () => void;
}

type ChecklistFilter = 'all' | 'remaining' | 'checked';

export function GroceryListView({
  entries,
  weekLabel,
  scope,
  onChangeScope,
  onToggleEntry,
  onAddCustomItem,
  onDeleteCustomItem,
  onClearCheckedCustomAndReset,
  onGoToPlanner,
}: GroceryListViewProps) {
  const [filter, setFilter] = useState<ChecklistFilter>('all');
  const [copied, setCopied] = useState(false);

  const [itemName, setItemName] = useState('');
  const [itemAmount, setItemAmount] = useState('1');
  const [itemUnit, setItemUnit] = useState('');
  const [itemCategory, setItemCategory] = useState<GroceryCategory>('Produce');
  const [formError, setFormError] = useState('');

  const checkedCount = useMemo(
    () => entries.filter((e) => e.checked).length,
    [entries],
  );
  const totalCount = entries.length;
  const remainingCount = totalCount - checkedCount;
  const progressPct = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  const filteredEntries = useMemo(() => {
    if (filter === 'remaining') return entries.filter((e) => !e.checked);
    if (filter === 'checked') return entries.filter((e) => e.checked);
    return entries;
  }, [entries, filter]);

  const grouped = useMemo(
    () => groupGroceryByCategory(filteredEntries),
    [filteredEntries],
  );

  const handleCopy = async () => {
    const label = scope === 'week' ? weekLabel : 'All Planned Meals';
    const text = formatGroceryListText(entries, label);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback textarea copy
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = itemName.trim();
    if (!cleaned) {
      setFormError('Enter an item name.');
      return;
    }
    const amt = Math.max(0, Number(itemAmount) || 0);
    onAddCustomItem({
      name: cleaned,
      amount: amt,
      unit: itemUnit,
      category: itemCategory,
    });
    setItemName('');
    setItemAmount('1');
    setItemUnit('');
    setFormError('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E7E5E4]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#18181B]">
            Grocery Checklist
          </h1>
          <p className="text-sm text-[#57534E] mt-1 tabular-nums">
            <span>{scope === 'week' ? weekLabel : 'All planned meals'}</span>
            <span className="mx-2 text-[#D6D3D1]" aria-hidden="true">·</span>
            <span>{remainingCount} remaining</span>
            <span className="mx-2 text-[#D6D3D1]" aria-hidden="true">·</span>
            <span>{totalCount} total items</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="flex items-center gap-0.5 p-1 bg-[#F5F5F4] rounded-lg">
            <button
              type="button"
              onClick={() => onChangeScope('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'week'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => onChangeScope('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'all'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              All Weeks
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={totalCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#18181B] bg-white hover:bg-[#F5F5F4] border border-[#D6D3D1] rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#1F513B]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy List'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            disabled={totalCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#18181B] bg-white hover:bg-[#F5F5F4] border border-[#D6D3D1] rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse lg:flex-row gap-6 items-start">
        {/* Main Categorized Checklist */}
        <section className="flex-1 w-full min-w-0 print-only-full">
          {totalCount === 0 ? (
            <div className="py-16 px-6 text-center bg-white border border-[#E7E5E4] rounded-xl space-y-3">
              <h2 className="text-lg font-semibold text-[#18181B]">
                Your grocery list is empty
              </h2>
              <p className="text-sm text-[#57534E] max-w-md mx-auto">
                Schedule meals on your 7-day calendar to automatically compile and scale every ingredient, or add custom items on the right.
              </p>
              <button
                type="button"
                onClick={onGoToPlanner}
                className="mt-2 px-4 py-2 text-sm font-medium text-white bg-[#1F513B] hover:bg-[#163B2B] rounded-lg transition-colors cursor-pointer"
              >
                Go to Weekly Plan
              </button>
            </div>
          ) : grouped.length === 0 ? (
            <div className="py-12 px-6 text-center bg-white border border-[#E7E5E4] rounded-xl space-y-2">
              <p className="text-sm font-medium text-[#18181B]">
                {filter === 'remaining'
                  ? 'Every item on your list is checked off.'
                  : 'No items have been checked off yet.'}
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="text-xs font-medium text-[#1F513B] hover:underline cursor-pointer"
              >
                Show all items
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {grouped.map((group) => {
                const groupChecked = group.items.filter((i) => i.checked).length;
                return (
                  <div
                    key={group.category}
                    className="bg-white border border-[#E7E5E4] rounded-xl overflow-hidden"
                  >
                    <div className="px-5 py-3 bg-[#FAFAF9] border-b border-[#E7E5E4] flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#18181B]">
                        {group.category}
                      </h2>
                      <span className="text-xs text-[#78716C] tabular-nums">
                        {groupChecked}/{group.items.length} checked
                      </span>
                    </div>

                    <ul className="divide-y divide-[#F5F5F4]">
                      {group.items.map((entry) => (
                        <li
                          key={entry.key}
                          className={`group flex items-start gap-3 px-5 py-3 transition-colors hover:bg-[#FAFAF9] ${
                            entry.checked ? 'bg-[#FAFAF9]/60' : ''
                          }`}
                        >
                          <label className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={entry.checked}
                              onChange={() => onToggleEntry(entry)}
                              className="mt-0.5 w-4 h-4 rounded border-[#D6D3D1] accent-[#1F513B] shrink-0 cursor-pointer"
                            />
                            <div className="min-w-0 flex-1">
                              <span
                                className={`block text-sm transition-colors ${
                                  entry.checked
                                    ? 'line-through text-[#78716C]'
                                    : 'text-[#18181B] font-medium'
                                }`}
                              >
                                {entry.name}
                              </span>
                              {entry.isCustom ? (
                                <span className="block text-xs text-[#78716C] mt-0.5">
                                  Custom item
                                </span>
                              ) : (
                                entry.sources.length > 0 && (
                                  <span className="block text-xs text-[#78716C] mt-0.5 leading-snug">
                                    {entry.sources
                                      .map(
                                        (s) =>
                                          `${s.recipeTitle} (${s.servings} srv)`,
                                      )
                                      .join(' · ')}
                                  </span>
                                )
                              )}
                            </div>
                          </label>

                          <div className="flex items-center gap-2 shrink-0 pt-0.5">
                            <span
                              className={`font-mono text-xs tabular-nums whitespace-nowrap ${
                                entry.checked ? 'text-[#A8A29E] line-through' : 'text-[#1F513B] font-medium'
                              }`}
                            >
                              {entry.amount > 0 ? entry.amountDisplay : '—'}
                            </span>

                            {entry.isCustom && entry.customId && (
                              <button
                                type="button"
                                onClick={() => onDeleteCustomItem(entry.customId!)}
                                aria-label={`Remove ${entry.name}`}
                                className="p-1 text-[#A8A29E] hover:text-[#991B1B] rounded transition-colors no-print cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Controls & Quick-Add Sidebar */}
        <aside className="w-full lg:w-[320px] shrink-0 space-y-4 lg:sticky lg:top-20 no-print">
          {/* Progress Summary */}
          <div className="bg-white border border-[#E7E5E4] rounded-xl p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#18181B]">Shopping Progress</h2>
              <span
                data-testid="grocery-progress-text"
                className="text-xs font-medium text-[#57534E] tabular-nums"
              >
                {checkedCount} of {totalCount}
              </span>
            </div>

            <div className="w-full h-1.5 bg-[#F5F5F4] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1F513B] transition-all duration-200 rounded-full"
                style={{width: `${progressPct}%`}}
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F5F5F4] rounded-lg">
              {([
                {id: 'all', label: 'All'},
                {id: 'remaining', label: 'To Buy'},
                {id: 'checked', label: 'Checked'},
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    filter === opt.id
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {checkedCount > 0 && (
              <button
                type="button"
                onClick={onClearCheckedCustomAndReset}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] border border-[#E7E5E4] rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Checkmarks
              </button>
            )}
          </div>

          {/* Add Custom Item */}
          <div className="bg-white border border-[#E7E5E4] rounded-xl p-5">
            <h2 className="text-sm font-semibold text-[#18181B] mb-3">Add Custom Item</h2>
            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label htmlFor="custom-item-name" className="block text-xs text-[#57534E] mb-1">
                  Item name *
                </label>
                <input
                  id="custom-item-name"
                  type="text"
                  value={itemName}
                  onChange={(e) => {
                    setItemName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g., Almond milk"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B] focus:ring-2 focus:ring-[#1F513B]/15"
                />
                {formError && (
                  <p className="mt-1 text-xs text-[#B91C1C]" role="alert">
                    {formError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="custom-item-amount" className="block text-xs text-[#57534E] mb-1">
                    Amount
                  </label>
                  <input
                    id="custom-item-amount"
                    type="number"
                    step="any"
                    min="0"
                    value={itemAmount}
                    onChange={(e) => setItemAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B]"
                  />
                </div>
                <div>
                  <label htmlFor="custom-item-unit" className="block text-xs text-[#57534E] mb-1">
                    Unit
                  </label>
                  <select
                    id="custom-item-unit"
                    value={itemUnit}
                    onChange={(e) => setItemUnit(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B]"
                  >
                    {COMMON_UNITS.map((u) => (
                      <option key={u || 'none'} value={u}>
                        {u || 'whole'}
                      </option>
                    ))}
                    <option value="bag">bag</option>
                    <option value="bottle">bottle</option>
                    <option value="box">box</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="custom-item-category" className="block text-xs text-[#57534E] mb-1">
                  Aisle
                </label>
                <select
                  id="custom-item-category"
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value as GroceryCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B]"
                >
                  {GROCERY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium text-white bg-[#1F513B] hover:bg-[#163B2B] rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add to Checklist
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
