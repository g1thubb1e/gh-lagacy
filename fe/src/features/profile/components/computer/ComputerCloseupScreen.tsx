// src/features/profile/components/computer/ComputerCloseupScreen.tsx
import { useEffect, useState } from 'react';
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import { useInputLockStore } from '../../stores/inputLockStore';
import { BrowserChrome } from './BrowserChrome';
import { ProfileTab } from './tabs/ProfileTab';
import { AchievementTab } from './tabs/AchievementTab';
import { HelpTab } from './tabs/HelpTab';
import { TechStackOnboardingModal } from '../techstack/components/TechStackOnboardingModal';
import { useMyProfile } from '../../hooks/useProfile';

type TabType = 'Profile' | 'Achievement' | 'Help';

export default function ComputerCloseupScreen() {
  const mode = useComputerInteractionStore((s) => s.mode);
  const exitCloseup = useComputerInteractionStore((s) => s.exitCloseup);
  const isReady = useComputerInteractionStore((s) => s.isCloseupReady);

  const [activeTab, setActiveTab] = useState<TabType>('Profile');
  const [showTechModal, setShowTechModal] = useState(false);

  const { data: profile } = useMyProfile();

  // closeup 상태 진입 시 키보드 인풋 잠금 (움직임 등 방지)
  useEffect(() => {
    if (mode === 'closeup') {
      useInputLockStore.getState().lock();
      return () => {
        useInputLockStore.getState().unlock();
      };
    }
  }, [mode]);

  if (mode !== 'closeup' || !isReady) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black text-[#00ffff] font-mono flex flex-col pointer-events-auto select-none">
      {/* 상단 브라우저 크롬 */}
      <BrowserChrome
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onClose={exitCloseup}
      />

      {/* 내부 컨텐츠 영역 */}
      <div className="flex-1 overflow-y-auto bg-[#050814]/95 p-4 md:p-8">
        <div className="max-w-5xl mx-auto border border-[#00ffff]/20 rounded-md bg-[#0a0e1f]/80 min-h-[450px] shadow-[0_0_30px_rgba(0,255,255,0.02)] flex flex-col justify-between">
          <div>
            {activeTab === 'Profile' && (
              <ProfileTab onEditTechStack={() => setShowTechModal(true)} />
            )}
            {activeTab === 'Achievement' && <AchievementTab />}
            {activeTab === 'Help' && <HelpTab />}
          </div>
        </div>
      </div>

      {/* 테크스택 온보딩/편집 모달 */}
      {showTechModal && profile?.username && (
        <TechStackOnboardingModal
          username={profile.username}
          onClose={() => setShowTechModal(false)}
          skipInputLock={true}
        />
      )}
    </div>
  );
}
