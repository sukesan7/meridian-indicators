// SPDX-License-Identifier: MPL-2.0
import { registerLevels } from '../vela/register-levels';

export const FUTURES_LEVELS = 'meridian.futures-levels-preview';

export function registerFuturesLevels(): void {
  registerLevels(FUTURES_LEVELS, 'Meridian — Futures Levels (preview)', true);
}
