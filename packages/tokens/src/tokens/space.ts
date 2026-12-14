import { groupTokens } from "./group";

/** DTCG spacing tokens grouped by their step name without the `space.` prefix. */
export const space = groupTokens("space");
export type ArkaesSpaceScale = typeof space;
