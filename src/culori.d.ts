declare module 'culori' {
  export function filterDeficiencyDeuter(): (s: string) => Color;
  export function filterDeficiencyProt(): (s: string) => Color;
  export function filterDeficiencyTrit(): (s: string) => Color;
  type Color = { mode: string; alpha?: number };
  type Lch = Color & { l: number; c: number; h?: number };
  export function parse(value: string): Color | undefined;
  export function oklch(value: string | Color): Lch;
  export function displayable(value: Color): boolean;
  export function formatHex(value: string | Color | Lch): string;
  export function formatHsl(value: string): string;
  export function formatRgb(value: string): string;
}
