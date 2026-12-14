import { groupTokens } from "./group";

/** DTCG radius tokens grouped by their name without the `radius.` prefix. */
export const radius = groupTokens("radius");
export type ArkaesRadiusScale = typeof radius;
