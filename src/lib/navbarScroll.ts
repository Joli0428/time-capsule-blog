export type NavbarScrollState = {
  position: number;
  direction: number;
  travel: number;
  hidden: boolean;
};

export function nextNavbarScroll(
  state: NavbarScrollState,
  position: number,
): NavbarScrollState {
  const delta = position - state.position;
  if (position <= 0)
    return { position, direction: 0, travel: 0, hidden: false };
  if (!delta) return state;
  const direction = Math.sign(delta);
  const travel =
    direction === state.direction
      ? state.travel + Math.abs(delta)
      : Math.abs(delta);
  const hidden =
    direction < 0 && travel >= 4
      ? false
      : direction > 0 && travel >= 4
        ? true
        : state.hidden;
  return { position, direction, travel, hidden };
}
