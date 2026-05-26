// src/features/explorer/components/TelescopeArrivalFade.tsx
import { useEffect, useState } from 'react';

const FADE_MS = 1500;

export default function TelescopeArrivalFade({ children }: { children: React.ReactNode }) {
    // 망원경 경유 진입 여부를 첫 렌더 전에 동기적으로 결정
    const [fromTelescope] = useState(() => {
        try {
            const flag = sessionStorage.getItem('telescope-transition') === '1';
            if (flag) sessionStorage.removeItem('telescope-transition');
            return flag;
        } catch {
            return false;
        }
    });

    // 망원경 경유면 0으로 시작, 아니면 1로 시작
    const [opacity, setOpacity] = useState(fromTelescope ? 0 : 1);

    useEffect(() => {
        if (!fromTelescope) return;
        // 다음 프레임에 1로 — transition 트리거
        const raf = requestAnimationFrame(() => {
            setOpacity(1);
        });
        return () => cancelAnimationFrame(raf);
    }, [fromTelescope]);

    if (!fromTelescope) {
        return <>{children}</>;
    }

    return (
        <div
            style={{
                opacity,
                transition: `opacity ${FADE_MS}ms ease-in-out`,
            }}
        >
            {children}
        </div>
    );
}