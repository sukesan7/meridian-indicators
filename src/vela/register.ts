// SPDX-License-Identifier: MPL-2.0
import { FUTURES_LEVELS, registerFuturesLevels } from '../futures/meridian-futures-levels';
import { OPTIONS_LEVELS, registerOptionsLevels } from '../options/meridian-options-levels';

export { FUTURES_LEVELS, OPTIONS_LEVELS };

/** Call once before constructing the host chart/workspace. */
export function registerMeridianIndicators(): void {
  registerFuturesLevels();
  registerOptionsLevels();
}
