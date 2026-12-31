/** Motion грузится отдельным файлом и только тем, у кого анимация включена. */
import type { AnimationOptions, DOMKeyframesDefinition } from 'motion';
import { prefs } from './prefs.svelte';

export const OUT = [0.16, 1, 0.3, 1] as const;
export const motion = () => import('./motion-lib');

/** Проигрывает кадры и сообщает об окончании. С выключенной анимацией не делает ничего. */
export async function play(target: Element | Element[] | null | undefined, frames: DOMKeyframesDefinition, options: AnimationOptions): Promise<void> {
  if (!prefs.motion || !target || (Array.isArray(target) && !target.length)) return;
  const { animate } = await motion();
  await animate(target, frames, options);
}
