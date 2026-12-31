import { mount, unmount } from 'svelte';
import Intro from '~/components/ui/Intro.svelte';

/** ask — спросить про звук; иначе заставка просто мелькнёт. В done приходит выбор или null. */
export function open(ask: boolean, done: (loud: boolean | null) => void): void {
  if (document.getElementById('intro')) return;
  const app = mount(Intro, {
    target: document.body,
    props: { ask, choose: done, gone: () => void unmount(app) },
  });
}
