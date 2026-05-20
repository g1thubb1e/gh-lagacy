// src/features/profile/components/computer/ComputerCloseupScreen.tsx
import { useEffect, useState } from 'react';
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import { useInputLockStore } from '../../stores/inputLockStore';
import { useMyProfile } from '../../hooks/useProfile';
import BrowserChrome from './BrowserChrome';
import ComputerFooter from './ComputerFooter';
import ProfileTab from './tabs/ProfileTab';
import AchievementTab from './tabs/AchievementTab';
import HelpTab from './tabs/HelpTab';
import { TechStackOnboardingModal } from '../techstack/components/TechStackOnboardingModal';

type TabId = 'profile' | 'achievement' | 'help';

function CornerMarkers() {
  const arm = { position: 'absolute' as const };
  const s = 18;
  const t = 1.5;
  const off = 10;
  return (
    <>
      {/* top-left */}
      <span style={{ ...arm, left: off, top: off, width: s, height: t, background: '#00d4ff', boxShadow: '0 0 6px #00d4ff' }} />
      <span style={{ ...arm, left: off, top: off, width: t, height: s, background: '#00d4ff', boxShadow: '0 0 6px #00d4ff' }} />
      {/* top-right */}
      <span style={{ ...arm, right: off, top: off, width: s, height: t, background: '#00d4ff', boxShadow: '0 0 6px #00d4ff' }} />
      <span style={{ ...arm, right: off, top: off, width: t, height: s, background: '#00d4ff', boxShadow: '0 0 6px #00d4ff' }} />
      {/* bottom-left */}
      <span style={{ ...arm, left: off, bottom: off, width: s, height: t, background: '#00d4ff', boxShadow: '0 0 6px #00d4ff' }} />
      <span style={{ ...arm, left: off, bottom: off, width: t, height: s, background: '#00d4ff', boxShadow: '0 0 6px #00d4ff' }} />
      {/* bottom-right */}
      <span style={{ ...arm, right: off, bottom: off, width: s, height: t, background: '#00d4ff', boxShadow: '0 0 6px #00d4ff' }} />
      <span style={{ ...arm, right: off, bottom: off, width: t, height: s, background: '#00d4ff', boxShadow: '0 0 6px #00d4ff' }} />
    </>
  );
}

export default function ComputerCloseupScreen() {
  const mode = useComputerInteractionStore((s) => s.mode);
  const exitCloseup = useComputerInteractionStore((s) => s.exitCloseup);
  const isReady = useComputerInteractionStore((s) => s.isCloseupReady);

  const [activeTab, setActiveTab] = useState<TabId>('profile');
  const [showTechModal, setShowTechModal] = useState(false);

  const { data: profile } = useMyProfile();

  // closeup 진입 시 캐릭터 이동 입력 잠금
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
    <div className="fixed inset-0 z-[200] bg-[#05070f] pointer-events-auto select-none">
      {/* CRT flicker & effects wrapper */}
      <div className="relative w-full h-full p-10 grid place-items-center computer-crt-flicker">
        {/* CRT 배경 — bg-grid */}
        <div className="absolute inset-0 computer-crt-bg-grid opacity-60 pointer-events-none" />

        {/* 스캔라인 */}
        <div className="absolute inset-0 computer-crt-scanlines pointer-events-none" />

        {/* 느린 스캔 sweep */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="computer-crt-scan-sweep" style={{ animationDuration: '11s' }} />
        </div>

      {/* 터미널 윈도우 */}
      <div
        className="crt-on relative w-full h-full"
        style={{ maxWidth: '1040px', maxHeight: '680px', transformOrigin: '50% 50%' }}
      >
        {/* 윈도우 헤일로 */}
        <div
          className="absolute pointer-events-none"
          style={{
            inset: '-6px',
            background:
              'radial-gradient(ellipse at center, rgba(0,212,255,0.18) 0%, rgba(0,212,255,0.06) 40%, transparent 70%)',
            filter: 'blur(6px)',
          }}
        />

        {/* 링 프레임 */}
        <div
          className="absolute inset-0 crt-ring-frame overflow-hidden"
          style={{ background: '#060810' }}
        >
          <CornerMarkers />

          <div className="absolute inset-0 flex flex-col">
            {/* 상단 브라우저 크롬 */}
            <BrowserChrome
              active={activeTab}
              setActive={setActiveTab}
              username={profile?.username ?? '...'}
              onClose={exitCloseup}
            />

            {/* 탭 콘텐츠 */}
            <div
              className="flex-1 min-h-0 overflow-auto"
              style={{ background: '#07091a', scrollbarWidth: 'none' }}
            >
              {activeTab === 'profile' && (
                <ProfileTab onEditTechStack={() => setShowTechModal(true)} />
              )}
              {activeTab === 'achievement' && <AchievementTab />}
              {activeTab === 'help' && <HelpTab />}
            </div>

            {/* 하단 푸터 */}
            <ComputerFooter />
          </div>
        </div>
      </div>

      {/* 테크스택 편집 모달 */}
      {showTechModal && profile?.username && (
        <TechStackOnboardingModal
          username={profile.username}
          onClose={() => setShowTechModal(false)}
          skipInputLock={true}
        />
      )}
      </div>
    </div>
  );
}
