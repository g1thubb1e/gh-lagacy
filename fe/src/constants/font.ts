// src/constants/fonts.ts

/**
 * R3F <Text> (troika-three-text) 전용 폰트 경로 상수.
 * troika는 .ttf/.otf만 읽을 수 있어 woff2와 별개로 ttf 경로가 필요합니다.
 * CSS의 font-family 이름이 아닌 파일 URL을 직접 넘겨야 합니다.
 */
export const R3F_FONTS = {
  pixelKr: '/fonts/galmuri/Galmuri11.ttf',
  pixelKrBold: '/fonts/galmuri/Galmuri11-Bold.ttf',
  pixelKrSmall: '/fonts/galmuri/Galmuri9.ttf',
  pixelMono: '/fonts/galmuri/GalmuriMono11.ttf',
  textKr: '/fonts/mona/Mona12.ttf',
  textKrBold: '/fonts/mona/Mona12-Bold.ttf',
  pixelEng: '/fonts/rounded-fixedsys/RoundedFixedsys.ttf',
  pixelEmoji: '/fonts/mona/Mona12.ttf',
  pixelEmojiBlack: '/fonts/mona/Mona12emoji.ttf',
} as const;
