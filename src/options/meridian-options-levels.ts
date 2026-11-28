// SPDX-License-Identifier: MPL-2.0
import { registerLevels } from '../vela/register-levels';

export const OPTIONS_LEVELS = 'meridian.options-levels-preview';

export function registerOptionsLevels(): void {
  registerLevels(OPTIONS_LEVELS, 'Meridian — Options Levels (preview)', false);
}
