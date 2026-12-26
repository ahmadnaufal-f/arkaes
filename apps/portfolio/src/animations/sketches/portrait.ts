import { stroke } from "../stroke";

const pencil = [
  // Find the tilt with light construction lines, then commit to the jaw.
  stroke(0, .16, "M127 95C117 52 159 21 201 24Q266 29 256 105", 1, .38),
  stroke(.08, .17, "M147 85L150 109 M154 132Q157 151 185 167Q203 178 237 133", 1.4, .84),
  stroke(.16, .1, "M156 142Q171 163 194 171 M214 159L235 136", 1, .35),
  stroke(.19, .09, "M237 105Q247 85 254 101Q258 118 237 125", 1.4, .82),
  stroke(.24, .1, "M241 109Q247 97 250 106L244 116 M237 131Q238 156 249 170", 1.1, .65),
  stroke(.26, .11, "M192 169L193 181Q166 200 125 211L99 222 M249 169L329 206", 1.05, .51),

  // Brows and pupils, a small smile, then each rim of the glasses.
  stroke(.32, .07, "M151 103Q159 95 169 99Q158 99 153 103 M189 94Q198 85 212 90Q200 89 190 94", 1.7),
  stroke(.37, .07, "M166 111C161 111 164 124 168 120Q171 112 166 111L167 119 M202 103C196 104 201 117 205 112Q208 103 202 103L203 111", 1.8),
  stroke(.42, .06, "M179 115Q172 129 177 133L185 132", 1.15, .7),
  stroke(.46, .06, "M179 146Q193 145 203 137", 1.35, .9),
  stroke(.5, .1, "M142 112L166 106Q175 105 175 115L174 125Q171 133 153 132Q146 131 143 112", 1.9),
  stroke(.58, .1, "M174 111Q178 105 185 109L190 122Q196 127 214 122Q221 119 218 101Q217 94 191 100Q182 101 185 109", 1.9),
  stroke(.66, .06, "M217 100L241 98 M142 114Q164 105 174 110 M186 104Q200 96 218 100", 1.5, .86),

  // Work out from the part in curved strands, lifting at the tips.
  stroke(.69, .12, "M149 109L140 91L131 98Q125 87 135 74L120 79Q136 75 141 60Q128 60 128 48Q136 58 157 39Q142 42 145 29Q153 38 183 25", 1.45),
  stroke(.76, .1, "M160 29Q188 12 218 29L214 17Q228 20 229 34Q239 25 251 37Q242 33 236 39Q259 47 263 67", 1.4, .87),
  stroke(.82, .1, "M145 89Q165 85 183 64L164 86Q192 77 203 56Q214 85 230 90L234 108", 1.65),
  stroke(.88, .08, "M214 42Q241 81 267 65Q264 77 253 75Q264 88 255 101 M250 119L240 142", 1.45),
  stroke(.92, .11, "M202 39C174 34 158 66 131 70 M202 46Q178 52 155 84 M205 49Q202 68 185 79 M212 49Q232 83 252 81", 1.2, .66),
  stroke(.98, .09, "M134 87Q156 76 173 54 M147 54Q177 47 189 29 M204 40Q220 27 252 54 M221 67L246 91", 1, .5),
  stroke(1, .1, "M124 77Q161 68 171 49 M140 89Q169 77 185 48 M178 73L198 51 M222 53Q233 74 257 71 M225 74L239 91 M230 84L235 91", 1.1, .54),
  stroke(1.04, .1, "M195 172L209 163 M195 176L221 157 M196 181L215 167 M199 185L208 177", 1, .46),

  // Collar, shoulders and sleeve seams around the tablet.
  stroke(1.02, .12, "M192 177Q178 204 216 194Q235 190 249 168L264 177Q235 215 192 212Q165 208 186 180", 1.5),
  stroke(1.1, .13, "M181 185L129 210Q111 215 100 285L88 340L91 351Q81 368 86 384Q128 404 243 401", 1.4),
  stroke(1.17, .14, "M260 176L306 198Q338 218 359 330Q369 367 342 374L257 397", 1.55),
  stroke(1.23, .12, "M122 217Q131 317 118 394 M308 201Q250 219 295 322Q326 284 357 333", 1.3, .8),
  stroke(1.26, .11, "M107 236Q87 305 78 389 M116 341L124 293 M304 197Q340 205 365 349 M286 305Q273 284 275 240", 1.05, .4),
  stroke(1.28, .09, "M184 187L189 208 M199 197L198 211 M212 196L214 210 M225 191L230 205 M240 180L247 193 M97 332L121 346 M300 316Q332 303 351 333", 1.1, .64),
  stroke(1.32, .12, "M175 326L190 249Q192 236 205 242L276 269 M184 382L247 403", 1.8),
  stroke(1.38, .1, "M178 323L194 249Q196 242 204 246L278 273 M207 255a4 4 0 1 1-8 0a4 4 0 1 1 8 0", 1.15, .72),
  stroke(1.44, .13, "M230 347Q213 345 202 328L178 322L163 327Q164 334 196 336L165 336Q154 341 166 355Q158 360 166 369Q159 382 191 384L231 379", 1.5),
  stroke(1.53, .07, "M165 354Q179 359 191 352 M164 367L182 370 M167 376L179 379", 1.05, .7),
  stroke(1.55, .1, "M226 347Q236 369 225 391L263 390L258 345L226 347Q269 346 307 320Q333 313 358 339", 1.55),
  stroke(1.6, .08, "M231 354L258 352 M232 362L258 361 M232 371L260 370 M229 381L261 380 M65 374Q123 404 231 402Q342 392 381 356", 1, .45),
];

// Sweep between two edges of a patch, alternating direction on each pass.
// One continuous path lets the dash advance across the hatching in order.
type Edge = [number, number, number, number];

function hatch(start: number, duration: number, a: Edge, b: Edge, passes: number, width = 3) {
  function point([x, y, endX, endY]: Edge, i: number) {
    // Stagger the pencil lifts so the moving edge doesn't look like a wipe.
    const t = (i + .32 * Math.sin(i * 2.4)) / passes;
    const px = Math.round(x + (endX - x) * t + 7 * Math.sin(i * 1.7));
    const py = Math.round(y + (endY - y) * t - 5 * Math.sin(i * 1.7));
    return `${px} ${py}`;
  }
  let d = "M" + point(a, 0);
  for (let i = 1; i <= passes; i++) {
    d += "L" + point(i % 2 ? b : a, i);
  }
  return stroke(start, duration, d, width, .85);
}

const shading = [
  // Start with the dark hair and glasses, then turn the strokes along the cheek.
  hatch(1.68, .18, [119, 79, 186, 89], [156, 23, 224, 18], 24),
  hatch(1.8, .13, [204, 28, 201, 102], [258, 44, 263, 126], 28),
  hatch(1.87, .14, [143, 82, 163, 172], [232, 48, 257, 143], 32, 3.5),
  hatch(1.96, .13, [179, 171, 192, 213], [238, 116, 259, 190], 22),
  hatch(2.01, .15, [103, 59, 159, 148], [225, 18, 267, 112], 29, 3),
  // Follow the grain of the knit down the torso and around each sleeve.
  hatch(2.09, .19, [84, 250, 80, 405], [190, 166, 190, 321], 41, 3.5),
  hatch(2.19, .14, [127, 253, 172, 341], [255, 153, 294, 245], 31),
  hatch(2.27, .16, [264, 204, 285, 367], [320, 180, 369, 319], 44, 3.5),
  hatch(2.36, .15, [188, 242, 167, 394], [275, 204, 302, 362], 47, 3.5),
  hatch(2.47, .13, [86, 347, 118, 410], [211, 298, 253, 380], 36),
  hatch(2.54, .15, [205, 372, 264, 411], [323, 302, 382, 363], 29, 3.5),
  // Lighter cross-hatching closes the gaps, preserving the paper highlights.
  hatch(2.57, .18, [96, 198, 310, 167], [149, 402, 363, 376], 76, 3),
  hatch(2.7, .16, [61, 319, 94, 416], [349, 303, 374, 384], 36, 3),
];

export default { duration: 3, pencil, shading };
