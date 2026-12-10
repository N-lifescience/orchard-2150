import type { PlayStyle, RunMode } from '../contract/game';
import { contractCount } from '../game/game';

// 계약당 교배, 관찰, 출하, 선발을 수업 모드 2~3분, 도전 모드 2.5~4분으로 잡아요.
// 도전 모드에는 점수를 채우기 위한 추가 출하 시간을 포함해요. 쉬는 시간과 돌아보기는 별도예요.
export function playDuration(mode: RunMode, style: PlayStyle): string {
  const count = contractCount(mode);
  const [min, max] = style === 'learning' ? [2, 3] : [2.5, 4];
  return `약 ${count * min}~${count * max}분`;
}
export const PRACTICE_DURATION = '약 5~8분';
