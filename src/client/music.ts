/** Ставит плеер рядом с body: так он не перезагружается, когда страница меняется внутри части. */
export async function dock(): Promise<void> {
  if (document.getElementById('music')) return;
  const target = document.createElement('div');
  target.id = 'music';
  document.documentElement.append(target);
  const [{ mount }, { default: Dock }] = await Promise.all([import('svelte'), import('~/components/music/Dock.svelte')]);
  mount(Dock, { target });
}
