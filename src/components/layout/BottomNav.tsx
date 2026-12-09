import { CircleUser, Contact, Home, Soup } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { TabKey } from '../../types/diet';

const NAV_ITEMS: { key: TabKey; label: string; Icon: typeof Home }[] = [
  { key: 'home', label: '首頁', Icon: Home },
  { key: 'recipes', label: '食譜', Icon: Soup },
  { key: 'body', label: '身體檔案', Icon: Contact },
  { key: 'me', label: '我的', Icon: CircleUser },
];

export function BottomNav() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  return (
    <nav className="bottom-nav px-3 pt-2 grid grid-cols-4" aria-label="主要導覽">
      {NAV_ITEMS.map(({ key, label, Icon }) => {
        const active = activeTab === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`flex flex-col items-center justify-center py-1 transition ${
              active ? 'text-cyan-500 font-semibold' : 'text-gray-400 font-medium'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[11px] mt-1">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
