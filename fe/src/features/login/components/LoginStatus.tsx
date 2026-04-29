// src/features/login/LoginStatus.tsx
export default function LoginStatus() {
  return (
    <div className="fixed top-[22px] right-7 z-10 font-mono-jb text-[11px] text-space-muted tracking-[0.08em] flex items-center gap-1.5">
      <div
        className="w-1.5 h-1.5 rounded-full bg-green-neon"
        style={{
          boxShadow: '0 0 8px var(--color-green-neon)',
          animation: 'var(--animate-login-blink)',
        }}
      />
      SYSTEM ONLINE
    </div>
  );
}
