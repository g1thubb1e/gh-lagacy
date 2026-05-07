// src/features/profile/components/ui/LogoutButton.tsx
import { LogOut } from 'lucide-react';
import { useLogout } from '../../../login/hooks/useLogout';

export const LogoutButton = () => {
  const { mutate: logout, isPending } = useLogout();

  return (
    <button
      onClick={() => logout()}
      disabled={isPending}
      className="
        group relative flex items-center justify-center
        w-4 h-4 rounded
        text-white/40 
        bg-transparent border border-white/10
        transition-all duration-150 ease-out
        hover:text-red-400 hover:border-red-400/50 hover:bg-red-500/10
        hover:shadow-[0_0_12px_rgba(248,113,113,0.3)]
        active:scale-95
        disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent
        disabled:hover:border-white/10 disabled:hover:text-white/40
      "
    >
      <LogOut size={13} strokeWidth={2} />
      <span
        className="
          pointer-events-none absolute right-full mr-2
          px-1.5 py-0.5 rounded text-[10px] font-mono tracking-wider
          bg-black/80 text-red-300 border border-red-400/30
          opacity-0 -translate-x-1
          group-hover:opacity-100 group-hover:translate-x-0
          transition-all duration-150
          whitespace-nowrap
        "
      >
        LOGOUT
      </span>
    </button>
  );
};
