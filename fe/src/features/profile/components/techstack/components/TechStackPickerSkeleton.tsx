const SKELETON_WIDTHS = [88, 72, 104, 80, 96, 76, 92, 84, 100, 78, 90, 82, 98, 74, 86, 94, 80, 88, 102, 76];

export function TechStackPickerSkeleton() {
  return (
    <div aria-label="기술 스택 목록 불러오는 중" role="status">
      {/* 검색바 자리 */}
      <div className="w-full h-[34px] bg-bg-darkest border border-border-purple-soft rounded-[5px] mb-[10px] animate-pulse" />

      {/* 칩 그리드 자리 */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-[6px] max-h-[170px] overflow-hidden border-t border-b border-border-purple-soft py-2">
        {SKELETON_WIDTHS.map((w, i) => (
          <div
            key={i}
            className="h-[26px] rounded-[4px] bg-[rgba(127,119,221,0.06)] border border-border-purple-soft animate-pulse"
            style={{
              maxWidth: `${w}%`,
              animationDelay: `${(i % 6) * 80}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
