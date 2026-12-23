/**
 * Arrow-key movement for tab lists and radio groups. Put it on the group element; give the selected
 * item `tabIndex={0}` and the others `-1`, so the group is a single Tab stop.
 */
export function handleRovingKeys(event) {
  const items = [...event.currentTarget.querySelectorAll('[role="tab"], [role="radio"]')];
  const index = items.indexOf(event.target);
  if (index === -1) return;

  const last = items.length - 1;
  const next = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowDown: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    ArrowUp: index === 0 ? last : index - 1,
    Home: 0,
    End: last,
  }[event.key];
  if (next === undefined) return;

  event.preventDefault();
  items[next].focus();
  items[next].click();
}
