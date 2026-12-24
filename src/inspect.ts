import type { Tokens } from './model';
type Studio = 'components' | 'layout' | 'color';
export function inspect(t: Tokens) {
  const { colors: c, layout: l } = t;
  const findings: { label: string; studio: Studio; priority: string }[] = [];
  const add = (label: string, studio: Studio = 'color', priority = 'Suggestion') =>
    findings.push({ label, studio, priority });
  const used = [
    ...Object.values(c.light),
    ...Object.values(c.dark),
    ...c.stops,
    ...c.palette.flatMap((p) => (p.alias ? [p.alias] : [])),
  ];
  for (const id of new Set(used))
    if (!c.palette.some((p) => p.id === id))
      add('Mapping missing ' + id + '. Restore the affected color.', 'color', 'High');
  const unused = c.palette.filter((p) => !used.includes(p.id));
  if (unused.length)
    add('Unmapped colors · ' + unused.map((x) => x.id).join(', ') + '. Map them or remove extras.');
  for (const [i, p] of c.palette.entries()) {
    if (p.alias) continue;
    const same = c.palette
      .slice(0, i)
      .find((x) => !x.alias && x.value.toLowerCase() === p.value.toLowerCase());
    if (same) add(p.id + ' matches ' + same.id + '. Consider sharing one reference.');
  }
  for (const [kind, o] of Object.entries(t.components)) {
    if (
      (o.space !== undefined && !l.spacing.includes(o.space)) ||
      (o.radius !== undefined && ![0.5, 1, 2].some((n) => l.radius * n === o.radius))
    )
      add(
        kind + ' uses a value outside the spacing or radius scale. Review overrides.',
        'components',
      );
  }
  if (l.spacing.some((v, i) => i && l.spacing[i - 1] >= v))
    add('Spacing scale is not ascending. Check adjacent steps.', 'layout');
  return findings;
}
