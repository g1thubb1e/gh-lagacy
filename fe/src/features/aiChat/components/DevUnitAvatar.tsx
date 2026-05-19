import { useEffect, useState } from 'react';

// 모니터 영역에 흘러가는 스캔 커맨드 목록
const SCAN_CMDS = ['> scan', '> ast', '> embed', '> rank ok'];

const DU_ASCII = [
  '   ▄▄▄▄▄▄▄▄▄    ',
  '  █ ▀     ▀ █   ',
  '  █    ▼    █   ',
  '  █▄▄▄▄▄▄▄▄▄█   ',
  '   ║       ║    ',
  '  ▟█▙     ▟█▙   ',
];

/** thinking=true 일 때 커맨드를 한 글자씩 타이핑 후 다음으로 순환 */
function useScanCycle(active: boolean) {
  const [cmdIdx, setCmdIdx] = useState(0);
  const [chars, setChars] = useState(0);

  useEffect(() => {
    if (!active) {
      setCmdIdx(0);
      setChars(0);
      return;
    }
    const cmd = SCAN_CMDS[cmdIdx];
    if (chars < cmd.length) {
      const t = setTimeout(() => setChars((c) => c + 1), 55);
      return () => clearTimeout(t);
    }
    // 다음 커맨드로 전환 (잠시 멈춤)
    const t = setTimeout(() => {
      setCmdIdx((i) => (i + 1) % SCAN_CMDS.length);
      setChars(0);
    }, 380);
    return () => clearTimeout(t);
  }, [active, cmdIdx, chars]);

  return SCAN_CMDS[cmdIdx].slice(0, chars);
}

interface Props {
  size?: number;
  color?: string;
  thinking?: boolean;
}

export function DevUnitAvatar({ size = 32, color = '#4EC9B0', thinking = false }: Props) {
  const scanText = useScanCycle(thinking);
  // ASCII 아트가 커졌으므로 폰트 크기를 조금 더 줄이고, 컨테이너 너비를 자동(auto)으로 변경합니다.
  const fontSize = Math.max(7, Math.floor(size * 0.22));

  return (
    <div
      aria-label="DEV-UNIT 아바타"
      aria-busy={thinking}
      style={{
        width: 'auto',
        flexShrink: 0,
        fontFamily: 'var(--font-mono-code, var(--font-mono))',
        fontSize,
        lineHeight: 1.15,
        color,
        whiteSpace: 'pre',
        textAlign: 'center',
        userSelect: 'none',
      }}
    >
      {DU_ASCII.join('\n')}
      {thinking && (
        <div
          style={{
            fontSize: fontSize - 1,
            color: 'var(--color-term-ink-dim)',
            letterSpacing: '.04em',
            marginTop: 1,
            minHeight: '1.2em',
          }}
        >
          {scanText}
          {/* 타이핑 커서 */}
          <span
            style={{
              display: 'inline-block',
              width: '0.45em',
              height: '0.85em',
              background: 'var(--color-term-ink-dim)',
              verticalAlign: '-0.05em',
              marginLeft: 1,
              animation: 'term-blink 1s steps(2,end) infinite',
            }}
          />
        </div>
      )}
    </div>
  );
}
