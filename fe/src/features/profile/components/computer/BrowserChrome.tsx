// src/features/profile/components/computer/BrowserChrome.tsx
type TabType = 'Profile' | 'Achievement' | 'Help';

interface BrowserChromeProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  onClose: () => void;
}

export function BrowserChrome({ activeTab, onTabChange, onClose }: BrowserChromeProps) {
  const tabs: TabType[] = ['Profile', 'Achievement', 'Help'];

  return (
    <div className="flex items-center justify-between border-b border-[#00ffff]/30 bg-[#0a0e1f] px-6 h-14 font-mono select-none">
      {/* 탭 가로 배열 */}
      <div className="flex h-full items-end gap-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              className={`h-11 px-6 text-[13px] font-semibold flex items-center transition-all duration-150 cursor-pointer border-t border-x rounded-t-md ${
                isActive
                  ? 'border-[#00ffff]/30 border-b-[#0a0e1f] bg-[#0a0e1f] text-[#00ffff] shadow-[0_-2px_10px_rgba(0,255,255,0.05)]'
                  : 'border-transparent bg-transparent text-gray-500 hover:text-[#00ffff]/80 hover:bg-[#00ffff]/5'
              }`}
              style={{
                marginBottom: '-1px', // border-b 겹침 해결
              }}
            >
              <span className={isActive ? 'text-[#00ffff] mr-1.5' : 'text-gray-600 mr-1.5'}>
                {isActive ? '●' : '○'}
              </span>
              {`> ${tab}`}
            </button>
          );
        })}
      </div>

      {/* 우측 닫기 버튼 */}
      <button
        onClick={onClose}
        className="w-8 h-8 rounded border border-[#00ffff]/20 hover:border-[#00ffff] flex items-center justify-center text-[#00ffff] text-[20px] leading-none transition-all duration-150 cursor-pointer hover:bg-[#00ffff]/10 active:scale-95"
        aria-label="Close terminal console"
      >
        ×
      </button>
    </div>
  );
}
