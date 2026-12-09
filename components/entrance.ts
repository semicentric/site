export const WORD = "semicentric".split("");
export const LEAD_S = 0.08;
export const STEP_S = 0.045;
export const LOGO_AT_S = LEAD_S + (WORD.length - 1) * STEP_S + 0.08;
export const AFTER_S = LOGO_AT_S + 0.28;

export const EASE = [0.22, 1, 0.36, 1] as const;
export const CSS_EASE = `cubic-bezier(${EASE.join(", ")})`;
export const TEXT_ENTRANCE = { duration: 0.75, ease: EASE };
export const TEXT_BLUR = "blur(6px)";
export const CARD_ENTRANCE = { duration: 0.5, ease: EASE };
export const CARD_TEXT_DELAY = 0.35;
export const ARROW_ENTRANCE_S = 0.8;

export function cardEntranceDelay(index: number) {
  return AFTER_S + 0.05 + index * 0.12;
}
