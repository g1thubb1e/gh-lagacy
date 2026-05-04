// src/utils/preloadFonts.ts
import { preloadFont } from 'troika-three-text';
import { R3F_FONTS } from '../constants/font';

const ASCII_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_./: ';

export function preloadR3FFonts() {
  // 영문 픽셀 폰트는 글리프 적어서 금방 끝남
  preloadFont({ font: R3F_FONTS.pixelEng, characters: ASCII_CHARS }, () => {});

  // 한글 픽셀 폰트는 자주 쓰는 한글만 (전체 KS X 1001은 너무 무거움)
  // 필요시점에 로드해도 됨 - 우선 기본 ASCII만
  preloadFont({ font: R3F_FONTS.pixelKr, characters: ASCII_CHARS }, () => {});
}
