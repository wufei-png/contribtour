export const engines: Record<
  string,
  { name: string; url: string; load: () => Promise<void> }
>;
export function render(
  view: string,
  mount: HTMLElement,
  groups: unknown,
  repo: string,
  selected: string,
  pick: (id: string) => void,
  aggregate?: boolean,
  camera?: object,
): { dispose: () => void; select: (id: string) => boolean };
