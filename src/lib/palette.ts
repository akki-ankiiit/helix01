/**
 * Categorical palette for materials and series. Muted scientific hues, readable in both themes,
 * deliberately not the UI primary: violet stays reserved for actions and the live signal.
 */
export const MATERIAL_COLORS = ['#4F7FD9', '#2FA59A', '#D99A2B', '#CF5F78', '#7E8F3A', '#8A79D0', '#9A6B4F', '#8F98A3', '#B8BEC6'];
export const materialColor = (i: number) => MATERIAL_COLORS[i % MATERIAL_COLORS.length];
