// src/types/troika-three-text.d.ts

declare module 'troika-three-text' {
  /**
   * 폰트를 미리 로드하는 함수 정의
   */
  export function preloadFont(
    config: {
      font: string; // 폰트 파일 경로
      characters?: string | string[]; // 미리 로드할 글자들
      sdfGlyphSize?: number;
    },
    callback?: () => void,
  ): void;

  // 필요한 다른 함수가 있다면 아래에 추가 선언할 수 있습니다.
  // export function 다른함수(): void;
}
