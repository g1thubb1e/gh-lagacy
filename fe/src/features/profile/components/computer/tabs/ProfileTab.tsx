// src/features/profile/components/computer/tabs/ProfileTab.tsx
import { useMyProfile } from '../../../hooks/useProfile';

interface ProfileTabProps {
  onEditTechStack: () => void;
}

export function ProfileTab({ onEditTechStack }: ProfileTabProps) {
  const { data: profile, isPending, isError } = useMyProfile();

  if (isPending) {
    return (
      <div className="p-8 text-[#00ffff] font-mono text-[14px] animate-pulse">
        {`// RETRIEVING PROFILE SYSTEM DATA...`}
        <div className="mt-6 space-y-3">
          <div className="h-4 bg-[#00ffff]/10 rounded w-1/3"></div>
          <div className="h-20 bg-[#00ffff]/5 rounded w-full"></div>
          <div className="h-4 bg-[#00ffff]/10 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="p-8 text-red-500 font-mono text-[14px]">
        {`// ERROR: FAILED TO FETCH USER DATA FROM SYSTEM.`}
      </div>
    );
  }

  const joinYear = profile.createdAt ? new Date(profile.createdAt).getFullYear() : 'N/A';

  return (
    <div className="p-8 text-[#00ffff] font-mono text-[14px] flex flex-col h-full justify-between">
      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* 아바타 영역 */}
        <div className="flex flex-col items-center gap-4 border border-[#00ffff]/30 p-4 bg-[#0a0e1f] rounded-lg shadow-[0_0_15px_rgba(0,255,255,0.05)] w-full md:w-48">
          <img
            src={profile.githubAvatarUrl}
            alt={profile.username}
            className="w-32 h-32 rounded-md border-2 border-[#00ffff]/50 object-cover"
          />
          <div className="text-center">
            <div className="text-white font-bold text-[16px]">{profile.name || profile.username}</div>
            <div className="text-[#00ffff]/60 text-[12px]">@{profile.username}</div>
          </div>
        </div>

        {/* 상세 정보 영역 */}
        <div className="flex-1 space-y-4 w-full">
          <div>
            <span className="text-[#00ffff]/50 font-bold uppercase tracking-wider text-[11px] block">
              {`▸ bio`}
            </span>
            <div className="text-gray-300 mt-1 pl-2 border-l border-[#00ffff]/20 italic">
              {profile.bio || 'No bio available.'}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="border border-[#00ffff]/20 p-3 bg-[#0a0e1f]/50 rounded">
              <span className="text-[#00ffff]/50 text-[11px] uppercase block">{`▸ public repositories`}</span>
              <span className="text-white text-[20px] font-bold mt-1 block">
                {profile.publicReposCount}
              </span>
            </div>
            <div className="border border-[#00ffff]/20 p-3 bg-[#0a0e1f]/50 rounded">
              <span className="text-[#00ffff]/50 text-[11px] uppercase block">{`▸ 2026 contributions`}</span>
              <span className="text-white text-[20px] font-bold mt-1 block">
                {profile.thisYearContributions}
              </span>
            </div>
          </div>

          <div className="text-[#00ffff]/60 text-[12px] pt-2">
            System Account Created: <span className="text-white">{joinYear}</span>
          </div>
        </div>
      </div>

      {/* 하단 기술 스택 편집 버튼 */}
      <div className="mt-8 pt-4 border-t border-dashed border-[#00ffff]/20 flex justify-end">
        <button
          onClick={onEditTechStack}
          className="px-6 py-2.5 bg-transparent border border-[#00ffff] text-[#00ffff] font-mono text-[12px] font-semibold tracking-wider hover:bg-[#00ffff] hover:text-[#0a0e1f] transition-all duration-200 cursor-pointer shadow-[0_0_10px_rgba(0,255,255,0.1)] active:scale-95"
        >
          {`> EDIT TECH STACKS`}
        </button>
      </div>
    </div>
  );
}
