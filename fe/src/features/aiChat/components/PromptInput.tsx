import { useRef, useState } from "react";

interface Props {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function PromptInput({ onSend, disabled, placeholder = "질문을 입력해 주세요..." }: Props) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const send = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  };

  return (
    <div className="flex items-stretch border border-term-line bg-term-inset transition-colors focus-within:border-term-line-strong">
      {/* 프롬프트 기호 */}
      <span
        aria-hidden="true"
        className="flex items-center pl-3 pr-2 font-mono text-[13px] font-semibold text-term-prompt select-none"
      >
        {">"}
      </span>

      {/* 입력 */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={placeholder}
        disabled={disabled}
        aria-label="질문 입력"
        className="
          flex-1 min-w-0 bg-transparent border-0 outline-none
          font-mono text-[13px] text-term-ink
          py-2.5 pr-2
          placeholder:text-term-ink-dimmer
          [caret-color:var(--color-term-prompt)]
          disabled:opacity-50
        "
      />

      {/* SEND 키캡 */}
      <button
        type="button"
        onClick={send}
        disabled={disabled}
        aria-label="전송 (Enter)"
        className="
          self-center mx-1.5 px-2.5 py-1
          border border-term-line-strong bg-term-line/30
          font-mono text-[10px] text-term-ink-dim tracking-[.10em]
          transition-colors
          hover:text-term-ink hover:border-term-ink-dim hover:bg-white/[.05]
          active:translate-y-px
          disabled:opacity-40 disabled:cursor-not-allowed disabled:active:translate-y-0
        "
      >
        SEND&nbsp;↵
      </button>
    </div>
  );
}
