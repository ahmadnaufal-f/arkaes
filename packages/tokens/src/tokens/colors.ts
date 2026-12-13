import { groupTokens } from "./group";

/** DTCG color tokens grouped by their name without the `color.` prefix. */
export const colors = groupTokens("color");
export type ArkaesColorScale = typeof colors;
