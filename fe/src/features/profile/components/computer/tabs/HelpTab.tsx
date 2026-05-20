// src/features/profile/components/computer/tabs/HelpTab.tsx
export function HelpTab() {
  return (
    <div className="p-8 text-[#00ffff] font-mono text-[14px] leading-relaxed max-w-2xl">
      <div className="mb-6 text-[16px] border-b border-dashed border-[#00ffff]/30 pb-2 text-[#00ffff]/80 uppercase tracking-wider font-semibold">
        {`// SYSTEM REMOTE CONSOLE HELP`}
      </div>
      <div className="space-y-4">
        <div>
          <span className="text-white font-bold">[1] NAVIGATION</span>
          <p className="text-gray-400 mt-1 pl-4">
            - 상단 탭을 마우스로 클릭하거나 터치하여 메뉴를 탐색할 수 있습니다.
          </p>
        </div>
        <div>
          <span className="text-white font-bold">[2] PROFILE & TECH STACKS</span>
          <p className="text-gray-400 mt-1 pl-4">
            - Profile 탭에서 현재 연동된 Github 프로필과 내 상세 정보를 확인할 수 있습니다.
            <br />
            - <span className="text-[#00ffff]/80">[EDIT TECH STACKS]</span> 버튼을 눌러 본인의 개발 기술 스택 정보를 실시간으로 수정 및 반영할 수 있습니다.
          </p>
        </div>
        <div>
          <span className="text-white font-bold">[3] EXIT CONSOLE</span>
          <p className="text-gray-400 mt-1 pl-4">
            - 화면 우측 상단의 <span className="text-white font-bold">[×]</span> 버튼을 클릭하거나, 키보드의 <span className="text-white font-bold">[ESC]</span> 키를 누르면 안전하게 가상 콘솔 연결이 해제됩니다.
          </p>
        </div>
      </div>
    </div>
  );
}
