import { useApp } from '../context/AppContext';
import type { ComponentType } from 'react';
import {
  FileText, Package, Settings,
  Zap,
} from 'lucide-react';
import { cn } from '../utils/cn';

interface NavItem {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const sections: NavSection[] = [
  {
    title: 'Действия',
    items: [
      { id: 'invoice', label: 'Выставить КП', icon: Zap },
    ],
  },
  {
    title: 'Справочники',
    items: [
      { id: 'products', label: 'Товары', icon: Package },
    ],
  },
  {
    title: 'Система',
    items: [
      { id: 'settings', label: 'Настройки', icon: Settings },
    ],
  },
];

export function Sidebar() {
  const { activeTab, setActiveTab } = useApp();

  return (
    <aside className="w-60 bg-gray-900 text-white flex flex-col min-h-screen shrink-0">
      <div className="p-4 border-b border-gray-700">
        <h1 className="text-lg font-bold flex items-center gap-2">
          <FileText className="w-5 h-5 text-emerald-400" />
          Bill AI Commercial
        </h1>
        <p className="text-[11px] text-gray-500 mt-0.5">Генератор КП • v2.0.0</p>
      </div>

      <nav className="flex-1 py-2 overflow-y-auto">
        {sections.map((section, si) => (
          <div key={section.title}>
            {si > 0 && <div className="border-t border-gray-800 my-1" />}
            <p className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
              {section.title}
            </p>
            {section.items.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left',
                  activeTab === tab.id
                    ? 'bg-emerald-600/90 text-white'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                )}
              >
                <tab.icon className="w-4 h-4 shrink-0" />
                {tab.label}
              </button>
            ))}
          </div>
        ))}
      </nav>

      {/* Sync status removed */}
      <div className="p-3 border-t border-gray-800">
        <button
          onClick={() => setActiveTab('settings')}
          className="mt-2 w-full text-left text-[11px] text-gray-500 hover:text-gray-300 transition-colors"
        >
          Настройки →
        </button>
      </div>
    </aside>
  );
}
