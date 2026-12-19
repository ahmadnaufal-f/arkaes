import type { ArkButton } from "@arkaes/ui";

const WIDTH = 1536;
const HEIGHT = 1024;
const DURATION = 3550;

type Guide = {
  start: number;
  end: number;
  instructions: string;
  kind: "construction" | "detail" | "handwriting";
};

const GUIDE_PATHS: Guide[] = [
  // Light construction axes and measuring marks around the main dial.
  { start: 0, end: .09, instructions: "M15 519L890 519M442 22L442 977M37 489L37 548M848 489L848 548M412 67L473 67M412 929L473 929", kind: "construction" },
  { start: .015, end: .12, instructions: "M442 103C658 103 829 282 829 519C829 757 657 928 442 928C223 928 55 756 55 519C55 282 226 103 442 103Z", kind: "construction" },
  { start: .035, end: .13, instructions: "M442 119C647 119 812 290 812 519C812 745 647 908 442 908C239 908 72 744 72 519C72 290 239 119 442 119Z", kind: "detail" },

  // Main gauge rim, face, red sweep, marker and temperature lettering.
  { start: .035, end: .23, instructions: "M442 143C646 143 798 307 798 518C798 730 644 894 442 894C238 894 87 731 87 518C87 307 239 143 442 143Z", kind: "detail" },
  { start: .10, end: .25, instructions: "M442 190C617 190 757 335 757 520C757 704 617 849 442 849C263 849 126 702 126 520C126 335 265 190 442 190Z", kind: "detail" },
  { start: .16, end: .34, instructions: "M100 600C74 478 98 330 195 237C277 159 391 148 504 164C531 168 548 181 563 197", kind: "detail" },
  { start: .20, end: .38, instructions: "M560 177C676 203 765 316 787 444C796 500 793 552 783 604", kind: "detail" },
  { start: .25, end: .42, instructions: "M552 204C570 204 584 190 584 173C584 155 569 141 551 141C533 141 519 155 519 173C519 190 534 204 552 204Z", kind: "detail" },
  { start: .28, end: .44, instructions: "M545 203C527 200 515 187 516 171C518 151 534 137 553 139C571 140 586 156 586 174", kind: "detail" },
  { start: .30, end: .48, instructions: "M329 499C352 449 398 414 434 424C469 433 475 463 449 495C426 523 377 550 324 578L427 562", kind: "handwriting" },
  { start: .32, end: .49, instructions: "M492 397L422 520L554 516M530 394L528 582", kind: "handwriting" },
  { start: .34, end: .48, instructions: "M580 404C580 390 591 379 605 379C619 379 630 390 630 404C630 418 619 429 605 429C591 429 580 418 580 404Z", kind: "handwriting" },
  { start: .35, end: .48, instructions: "M303 664C303 653 312 644 323 644C334 644 343 653 343 664C343 675 334 684 323 684C312 684 303 675 303 664ZM323 626L323 639M323 689L323 704M286 664L299 664M347 664L361 664M294 638L304 648M342 680L352 691M351 638L341 648M304 680L294 691", kind: "detail" },
  { start: .37, end: .50, instructions: "M370 675C370 660 383 649 399 649L494 649C510 649 523 660 523 675C523 690 510 701 494 701L399 701C383 701 370 690 370 675Z", kind: "detail" },
  { start: .38, end: .50, instructions: "M474 675C474 660 485 649 500 649C515 649 526 660 526 675C526 691 515 702 500 702C485 702 474 691 474 675Z", kind: "detail" },
  { start: .39, end: .52, instructions: "M553 704C570 675 589 652 626 628C622 660 605 686 579 700C570 705 561 707 553 704ZM557 699C575 679 594 658 618 639", kind: "detail" },

  // TV frame and its feet.
  { start: .27, end: .45, instructions: "M914 131C914 126 920 124 928 124L1481 124C1490 124 1494 129 1494 137L1494 421C1494 428 1489 432 1481 432L925 432C918 432 914 427 914 420Z", kind: "detail" },
  { start: .30, end: .47, instructions: "M930 143L1476 143L1476 414L930 414Z", kind: "detail" },
  { start: .34, end: .49, instructions: "M995 432L1017 433L991 468L962 468ZM1397 433L1422 432L1455 468L1426 468Z", kind: "detail" },
  { start: .32, end: .49, instructions: "M953 209C953 181 973 165 999 165L1179 165C1202 165 1217 182 1217 205L1217 360C1217 385 1200 399 1177 399L997 399C972 399 953 383 953 359Z", kind: "detail" },
  { start: .35, end: .53, instructions: "M990 292C990 237 1032 192 1090 192C1147 192 1191 238 1191 293C1191 348 1147 389 1090 389C1032 389 990 347 990 292Z", kind: "detail" },
  { start: .38, end: .54, instructions: "M1000 292C1000 243 1040 202 1090 202C1141 202 1180 243 1180 292C1180 341 1141 378 1090 378C1040 378 1000 341 1000 292Z", kind: "detail" },
  { start: .40, end: .56, instructions: "M1017 275C1013 247 1031 219 1058 205C1081 193 1111 195 1134 205", kind: "detail" },
  { start: .42, end: .57, instructions: "M1124 207C1137 207 1146 198 1146 186C1146 174 1137 165 1125 165C1113 165 1104 174 1104 186C1104 198 1112 207 1124 207Z", kind: "detail" },
  { start: .44, end: .58, instructions: "M1067 298C1073 281 1088 268 1101 271C1114 274 1115 285 1105 296L1068 326L1108 322", kind: "handwriting" },
  { start: .45, end: .58, instructions: "M1118 272L1092 309L1132 308M1125 270L1124 329", kind: "handwriting" },
  { start: .46, end: .58, instructions: "M1138 278C1138 273 1143 268 1149 268C1155 268 1160 273 1160 279C1160 284 1155 289 1149 289C1143 289 1138 284 1138 278Z", kind: "handwriting" },
  { start: .45, end: .60, instructions: "M1038 323C1038 318 1042 314 1047 314C1052 314 1056 318 1056 323C1056 328 1052 332 1047 332C1042 332 1038 328 1038 323ZM1047 307L1047 312M1047 334L1047 340M1031 323L1036 323M1058 323L1064 323M1036 312L1040 317M1054 329L1058 334M1058 312L1054 317M1040 329L1036 334", kind: "detail" },
  { start: .47, end: .61, instructions: "M1063 328C1063 322 1068 318 1075 318L1104 318C1111 318 1116 322 1116 328C1116 334 1111 338 1104 338L1075 338C1068 338 1063 334 1063 328Z", kind: "detail" },
  { start: .48, end: .62, instructions: "M1244 216L1440 216C1448 216 1452 220 1452 226C1452 232 1448 236 1440 236L1244 236C1237 236 1233 232 1233 226C1233 220 1237 216 1244 216ZM1244 271L1440 271C1448 271 1452 275 1452 281C1452 287 1448 291 1440 291L1244 291C1237 291 1233 287 1233 281C1233 275 1237 271 1244 271ZM1244 326L1440 326C1448 326 1452 330 1452 336C1452 342 1448 346 1440 346L1244 346C1237 346 1233 342 1233 336C1233 330 1237 326 1244 326Z", kind: "detail" },
  { start: .50, end: .64, instructions: "M1324 226C1324 218 1330 212 1338 212C1346 212 1352 218 1352 226C1352 234 1346 240 1338 240C1330 240 1324 234 1324 226ZM1378 281C1378 273 1384 267 1392 267C1400 267 1406 273 1406 281C1406 289 1400 295 1392 295C1384 295 1378 289 1378 281ZM1294 336C1294 328 1300 322 1308 322C1316 322 1322 328 1322 336C1322 344 1316 350 1308 350C1300 350 1294 344 1294 336Z", kind: "detail" },

  // Phone silhouette, speaker and home key.
  { start: .41, end: .59, instructions: "M1040 555C1040 529 1059 514 1086 514L1218 514C1246 514 1261 531 1261 558L1261 867C1261 894 1244 910 1218 910L1085 910C1058 910 1040 894 1040 867Z", kind: "detail" },
  { start: .43, end: .61, instructions: "M1052 562C1052 540 1067 528 1088 528L1212 528C1235 528 1249 541 1249 563L1249 861C1249 882 1235 896 1212 896L1087 896C1066 896 1052 883 1052 861Z", kind: "detail" },
  { start: .45, end: .61, instructions: "M1115 542L1150 542M1183 542C1183 539 1186 536 1189 536C1193 536 1196 539 1196 542C1196 546 1193 549 1189 549C1186 549 1183 546 1183 542Z", kind: "detail" },
  { start: .47, end: .63, instructions: "M1119 879C1119 874 1123 871 1128 871L1171 871C1177 871 1180 874 1180 879C1180 884 1177 887 1171 887L1128 887C1123 887 1119 884 1119 879Z", kind: "detail" },
  { start: .49, end: .66, instructions: "M1058 568L1244 568M1057 849L1244 849", kind: "construction" },
  { start: .52, end: .70, instructions: "M1148 598C1192 598 1224 632 1224 678C1224 721 1191 756 1148 756C1104 756 1071 721 1071 678C1071 632 1104 598 1148 598Z", kind: "detail" },
  { start: .54, end: .72, instructions: "M1148 606C1188 606 1216 638 1216 678C1216 716 1188 748 1148 748C1108 748 1079 716 1079 678C1079 638 1108 606 1148 606Z", kind: "detail" },
  { start: .56, end: .73, instructions: "M1083 673C1080 645 1097 620 1120 611C1141 602 1163 606 1178 613", kind: "detail" },
  { start: .58, end: .74, instructions: "M1173 613C1182 613 1189 606 1189 597C1189 588 1182 581 1173 581C1164 581 1157 588 1157 597C1157 606 1164 613 1173 613Z", kind: "detail" },
  { start: .60, end: .75, instructions: "M1122 674C1125 663 1135 655 1144 657C1153 659 1154 667 1147 674L1122 695L1150 693", kind: "handwriting" },
  { start: .61, end: .76, instructions: "M1159 655L1140 682L1170 681M1165 655L1164 699", kind: "handwriting" },
  { start: .62, end: .76, instructions: "M1175 660C1175 656 1179 652 1183 652C1188 652 1192 656 1192 661C1192 665 1188 669 1183 669C1179 669 1175 665 1175 660Z", kind: "handwriting" },
  { start: .63, end: .77, instructions: "M1101 712C1101 708 1104 705 1108 705C1112 705 1115 708 1115 712C1115 716 1112 719 1108 719C1104 719 1101 716 1101 712ZM1108 700L1108 703M1108 721L1108 725M1096 712L1099 712M1117 712L1121 712M1099 704L1102 707M1114 717L1117 721M1117 704L1114 707M1102 717L1099 721", kind: "detail" },
  { start: .64, end: .78, instructions: "M1128 715C1128 710 1132 707 1138 707L1158 707C1164 707 1168 710 1168 715C1168 720 1164 723 1158 723L1138 723C1132 723 1128 720 1128 715Z", kind: "detail" },
  { start: .66, end: .80, instructions: "M1074 803L1222 803C1228 803 1232 807 1232 812C1232 817 1228 821 1222 821L1074 821C1068 821 1064 817 1064 812C1064 807 1068 803 1074 803Z", kind: "detail" },
  { start: .68, end: .81, instructions: "M1073 812L1162 812M1147 812C1147 805 1152 800 1159 800C1166 800 1171 805 1171 812C1171 819 1166 824 1159 824C1152 824 1147 819 1147 812Z", kind: "detail" },

  // Handwritten callouts and their hand-drawn arrows.
  { start: .10, end: .25, instructions: "M691 79C699 64 708 50 720 41C724 38 727 42 721 52L706 78C714 72 721 67 729 65C737 63 740 69 734 76C730 81 728 86 732 91C737 96 746 91 751 85M754 77C760 66 769 64 775 68C782 73 777 84 769 87C763 90 760 86 764 80L779 60", kind: "handwriting" },
  { start: .12, end: .28, instructions: "M779 91C785 99 793 99 798 91C803 82 798 72 790 72C782 72 778 83 781 91C784 99 794 101 802 95", kind: "handwriting" },
  { start: .38, end: .53, instructions: "M1144 73C1150 57 1160 43 1172 35C1177 32 1178 37 1174 45L1160 68C1168 61 1178 55 1185 53C1192 51 1195 57 1189 64C1185 69 1183 74 1187 78C1193 84 1202 77 1207 70M1209 63C1216 53 1225 49 1231 53C1239 59 1232 69 1224 73C1217 76 1214 72 1218 65L1230 46M1235 69C1243 61 1253 53 1260 55C1267 57 1260 66 1257 71C1252 79 1256 83 1263 79L1271 72M1278 49L1299 30M1288 41L1301 59M1284 55C1277 62 1276 72 1282 77C1287 82 1294 78 1299 71M1310 57C1316 49 1324 46 1330 51C1336 56 1331 65 1323 69C1316 73 1313 69 1316 63L1330 41M1337 68C1344 60 1353 52 1360 54C1367 56 1360 65 1357 70C1352 78 1356 82 1363 78L1371 71M1380 42L1400 24M1389 34L1402 54M1385 49C1379 57 1378 67 1384 72C1389 77 1396 73 1401 67", kind: "handwriting" },
  { start: .40, end: .54, instructions: "M1137 82C1115 96 1092 119 1075 160M1075 160L1064 141M1075 160L1082 139", kind: "detail" },
  { start: .36, end: .51, instructions: "M789 261C797 249 808 244 816 248C824 252 819 262 812 267C805 272 799 268 802 261L815 243M823 244L844 245M833 233L828 273M850 249C856 241 866 239 871 244C877 250 871 258 864 261C857 264 853 260 857 254L871 239M880 239L899 240M890 229L885 267M903 249C909 239 920 237 926 243C932 249 925 258 918 260C911 262 907 258 911 252L925 238M930 247C937 239 947 239 952 245C957 251 951 259 944 261C937 263 933 259 937 253L951 239", kind: "handwriting" },
  { start: .48, end: .62, instructions: "M785 282C738 302 686 319 638 342M638 342L651 323M638 342L659 345", kind: "detail" },
  { start: .55, end: .70, instructions: "M1344 814C1370 799 1391 785 1412 769M1348 835C1369 820 1394 804 1414 786M1425 775C1436 761 1449 756 1456 762C1464 768 1457 779 1449 783C1442 787 1438 782 1442 776L1454 759M1460 784C1467 775 1478 768 1485 772C1492 776 1486 784 1483 790C1479 798 1483 801 1490 797", kind: "handwriting" },
  { start: .57, end: .71, instructions: "M1331 850C1320 827 1311 800 1303 775C1298 757 1294 742 1289 728M1289 728L1307 741M1289 728L1285 750", kind: "detail" },

  // Dimension arrows and the small remote direction pad.
  { start: .50, end: .66, instructions: "M998 539L998 884M998 539L989 556M998 539L1007 556M998 884L989 867M998 884L1007 867M985 539L1011 539M985 884L1011 884", kind: "construction" },
  { start: .65, end: .80, instructions: "M968 702C974 696 981 682 984 669C986 661 982 657 977 664L964 683", kind: "handwriting" },
  { start: .58, end: .73, instructions: "M1045 941L1259 941M1045 941L1061 932M1045 941L1061 950M1259 941L1243 932M1259 941L1243 950", kind: "construction" },
  { start: .76, end: .88, instructions: "M1139 962C1148 966 1155 960 1156 950C1157 940 1150 936 1144 945L1138 955L1134 943C1131 935 1124 937 1124 946C1124 956 1130 962 1139 962M1161 958C1168 949 1176 946 1180 951C1184 956 1179 962 1173 965C1167 968 1164 964 1167 958L1178 947M1186 947L1203 948M1194 938L1191 968", kind: "handwriting" },
  { start: .55, end: .72, instructions: "M1386 550C1415 550 1439 574 1439 604C1439 634 1415 659 1386 659C1356 659 1332 634 1332 604C1332 574 1356 550 1386 550Z", kind: "construction" },
  { start: .58, end: .74, instructions: "M1386 575C1402 575 1415 588 1415 604C1415 620 1402 633 1386 633C1370 633 1357 620 1357 604C1357 588 1370 575 1386 575Z", kind: "detail" },
  { start: .60, end: .76, instructions: "M1378 581L1386 566L1394 581ZM1378 627L1386 642L1394 627ZM1364 596L1349 604L1364 612ZM1408 596L1423 604L1408 612Z", kind: "detail" },
];

function dialTickPath(cx: number, cy: number, inner: number, outer: number, count: number): string {
  const marks: string[] = [];
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const major = index % 3 === 0;
    const start = inner - (major ? (outer - inner) * .4 : 0);
    const x1 = (cx + Math.cos(angle) * start).toFixed(1);
    const y1 = (cy + Math.sin(angle) * start).toFixed(1);
    const x2 = (cx + Math.cos(angle) * outer).toFixed(1);
    const y2 = (cy + Math.sin(angle) * outer).toFixed(1);
    marks.push(`M${x1} ${y1}L${x2} ${y2}`);
  }
  return marks.join("");
}

const GRAIN_WINDOWS = [
  [.04, .32, 45, 110, 771, 929, .42], // Broad pencil shading in the main dial.
  [.13, .43, 78, 135, 570, 615, .92], // Warm arc and outer ring.
  [.22, .51, 125, 215, 760, 850, .38], // Lightly hatched dial face.
  [.32, .58, 947, 135, 1480, 449, .82], // TV frame and screen.
  [.39, .62, 946, 158, 1224, 403, .96], // TV dial and green focus frame.
  [.47, .68, 1224, 198, 1465, 360, .9], // TV sliders.
  [.51, .76, 1062, 526, 1233, 893, .93], // Phone body and controls.
  [.73, .91, 0, 0, WIDTH, HEIGHT, .2], // Loose final pencil pass.
  [.78, .99, 0, 0, WIDTH, HEIGHT, 1],
] as const;

type Stroke = {
  time: number;
  x: number;
  y: number;
  endX: number;
  endY: number;
  opacity: number;
  width: number;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function buildStrokes(): Stroke[] {
  const strokes: Stroke[] = [];
  for (const [start, end, x, y, right, bottom, opacity] of GRAIN_WINDOWS) {
    // Shorten diagonal strokes on narrow features to keep nearby controls separate.
    const rows = Math.ceil((bottom - y) / Math.min(150, (right - x) / 2));
    const length = (bottom - y) / rows;
    const slant = length * .7;
    const columns = Math.ceil((right - x + slant) / 12);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const z = Math.sin(3.2 * column + row * 8.36);
        const u = Math.sin(37.7 * column + row * 3.57);
        const left = x - slant + (row % 2 ? columns - column : column) * 12;
        const top = y + row * length;
        const x0 = left + z * 4;
        const x1 = left + slant + u * 6;
        const y0 = top + length + 16 + u * 12;
        const y1 = top - 16 + z * 12;
        const reverse = (column + row) % 2 === 0;
        strokes.push({
          time: start + (end - start) * ((row + column / columns) / rows + z * .025),
          x: reverse ? x1 : x0,
          y: reverse ? y1 : y0,
          endX: reverse ? x0 : x1,
          endY: reverse ? y0 : y1,
          opacity,
          width: 15 + u * 3,
        });
      }
    }
  }
  return strokes.sort((a, b) => a.time - b.time);
}

function makeGuidePaths() {
  const guides: Guide[] = [
    ...GUIDE_PATHS,
    { start: .12, end: .34, instructions: dialTickPath(442, 519, 253, 280, 36), kind: "detail" },
    { start: .39, end: .57, instructions: dialTickPath(1090, 292, 68, 79, 36), kind: "detail" },
    { start: .55, end: .73, instructions: dialTickPath(1148, 678, 55, 66, 36), kind: "detail" },
  ];
  return guides.map(({ start, end, instructions, kind }) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", instructions);
    return { start, end, kind, path: new Path2D(instructions), length: path.getTotalLength() };
  });
}

export interface SketchRevealController {
  readonly ready: Promise<boolean>;
  play(): boolean;
  finish(): void;
  dispose(): void;
}

export function bindSketchReveal(root: HTMLElement): SketchRevealController {
  const stage = root.querySelector<HTMLElement>("[data-frame]");
  const image = stage?.querySelector("img");
  const output = stage?.querySelector("canvas");
  const button = root.querySelector<ArkButton>("[data-replay]");
  const label = button?.querySelector("span");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const forcedColors = matchMedia("(forced-colors: active)");
  const print = matchMedia("print");
  const lifecycle = new AbortController();
  const events = { signal: lifecycle.signal };
  let frame = 0;
  let generation = 0;
  let mask: HTMLCanvasElement | undefined;
  let painted: HTMLCanvasElement | undefined;
  let decoded = false;
  let canvasLost = false;
  let disposed = false;
  let readySettled = false;
  let resolveReady!: (ready: boolean) => void;

  const ready = new Promise<boolean>((resolve) => {
    resolveReady = resolve;
  });

  function settleReady(value: boolean) {
    if (readySettled) return;
    readySettled = true;
    resolveReady(value);
  }

  function usableContext(): boolean {
    if (!output) return false;
    try {
      output.width = output.height = 1;
      const context = output.getContext("2d");
      const usable = Boolean(context && !context.isContextLost?.());
      output.width = output.height = 0;
      return usable;
    } catch {
      if (output) output.width = output.height = 0;
      return false;
    }
  }

  function canPlay(): boolean {
    return Boolean(
      !disposed &&
      root.isConnected &&
      stage && image && output && button && label &&
      decoded &&
      window.Path2D &&
      !canvasLost &&
      !motion.matches &&
      !forcedColors.matches &&
      !print.matches &&
      !document.hidden &&
      stage.getBoundingClientRect().width >= 1,
    );
  }

  function updateButton() {
    if (!button) return;
    const disabled = !canPlay();
    if (disabled && document.activeElement === button) button.blur();
    button.disabled = disabled;
  }

  function stop() {
    generation++;
    cancelAnimationFrame(frame);
    stage?.removeAttribute("data-running");
    if (label) label.textContent = "Replay sketch";
    if (mask) mask.width = mask.height = 0;
    if (painted) painted.width = painted.height = 0;
    mask = painted = undefined;
    if (output) output.width = output.height = 0;
  }

  function setupPlayback(width: number, height: number) {
    const nextMask = document.createElement("canvas");
    const nextPainted = document.createElement("canvas");
    mask = nextMask;
    painted = nextPainted;
    const layers = [output!, nextMask, nextPainted].map((layer) => {
      layer.width = width;
      layer.height = height;
      const context = layer.getContext("2d");
      if (!context || context.isContextLost?.()) throw new Error("Canvas context unavailable");
      context.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
      return context;
    });
    return layers as [CanvasRenderingContext2D, CanvasRenderingContext2D, CanvasRenderingContext2D];
  }

  function play(): boolean {
    if (stage?.hasAttribute("data-running")) return true;
    if (!canPlay()) return false;

    stop();
    try {
      const { width } = stage!.getBoundingClientRect();
      const backingWidth = Math.min(WIDTH, Math.round(width * devicePixelRatio));
      const backingHeight = Math.round(backingWidth * HEIGHT / WIDTH);
      const [context, ink, brush] = setupPlayback(backingWidth, backingHeight);
      const guidePaths = makeGuidePaths();
      const strokes = buildStrokes();
      const run = generation;
      let started: number | undefined;
      let cursor = 0;
      brush.lineCap = "round";
      context.strokeStyle = getComputedStyle(root).getPropertyValue("--ark-color-blush-600").trim();

      function paint(now: number) {
        if (run !== generation) return;
        started ??= now;
        const progress = (now - started) / DURATION;
        if (
          progress >= 1 || motion.matches || forcedColors.matches || print.matches ||
          document.hidden || !root.isConnected
        ) {
          stop();
          updateButton();
          return;
        }

        try {
          context.clearRect(0, 0, WIDTH, HEIGHT);
          context.save();
          context.lineCap = "round";
          const fade = 1 - clamp((progress - .56) / .42);
          guidePaths.forEach(({ start, end, kind, path, length }) => {
            if (progress <= start) return;
            const drawn = clamp((progress - start) / (end - start));
            const construction = kind === "construction";
            context.globalAlpha = (construction ? .32 : .71) * fade;
            context.lineWidth = construction ? 1.5 : kind === "handwriting" ? 2.2 : 2.6;
            context.setLineDash(drawn === 1 ? [] : [length * drawn, length + 5]);
            context.stroke(path);
          });
          context.restore();

          while (cursor < strokes.length && strokes[cursor].time <= progress) {
            const stroke = strokes[cursor++];
            brush.globalAlpha = stroke.opacity;
            brush.lineWidth = stroke.width;
            brush.beginPath();
            brush.moveTo(stroke.x, stroke.y);
            brush.lineTo(stroke.endX, stroke.endY);
            brush.stroke();
          }

          ink.clearRect(0, 0, WIDTH, HEIGHT);
          ink.drawImage(painted!, 0, 0, WIDTH, HEIGHT);
          if (progress > .87) {
            ink.globalAlpha = clamp((progress - .87) / .12);
            ink.fillRect(0, 0, WIDTH, HEIGHT);
            ink.globalAlpha = 1;
          }
          ink.globalCompositeOperation = "source-in";
          ink.drawImage(image!, 0, 0, WIDTH, HEIGHT);
          ink.globalCompositeOperation = "source-over";
          context.drawImage(mask!, 0, 0, WIDTH, HEIGHT);
          frame = requestAnimationFrame(paint);
        } catch {
          canvasLost = true;
          stop();
          updateButton();
        }
      }

      // Running is set before the coordinator clears its pending image suppression.
      stage!.setAttribute("data-running", "");
      label!.textContent = "Finish sketch";
      frame = requestAnimationFrame(paint);
      return true;
    } catch {
      stop();
      canvasLost = true;
      updateButton();
      return false;
    }
  }

  function finish() {
    stop();
    updateButton();
  }

  function activateManually(action: "replay" | "finish") {
    button!.dispatchEvent(new CustomEvent("sketch:manual", {
      bubbles: true,
      detail: { action },
    }));
  }

  button?.addEventListener("click", () => {
    if (!canPlay()) return;
    const running = Boolean(stage?.hasAttribute("data-running"));
    activateManually(running ? "finish" : "replay");
    if (running) finish();
    else play();
  }, events);

  const updateMotion = () => {
    if (motion.matches || forcedColors.matches || print.matches) finish();
    else updateButton();
  };
  motion.addEventListener("change", updateMotion, events);
  forcedColors.addEventListener("change", updateMotion, events);
  print.addEventListener("change", updateMotion, events);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finish();
    else updateButton();
  }, events);
  window.addEventListener("pagehide", finish, events);
  window.addEventListener("pageshow", updateButton, events);
  window.addEventListener("resize", finish, { ...events, passive: true });
  document.addEventListener("astro:before-swap", finish, events);
  output?.addEventListener("contextlost", () => {
    canvasLost = true;
    finish();
  }, events);
  output?.addEventListener("contextrestored", () => {
    canvasLost = !usableContext();
    updateButton();
  }, events);

  if (!stage || !image || !output || !button || !label || !window.Path2D || typeof image.decode !== "function") {
    settleReady(false);
    updateButton();
  } else {
    button.disabled = true;
    try {
      void image.decode().then(() => {
        if (disposed || !root.isConnected) {
          settleReady(false);
          return;
        }
        if (!usableContext()) {
          settleReady(false);
          updateButton();
          return;
        }
        decoded = true;
        settleReady(true);
        updateButton();
      }).catch(() => {
        if (disposed || !root.isConnected) {
          settleReady(false);
          return;
        }
        settleReady(false);
        updateButton();
      });
    } catch {
      settleReady(false);
      updateButton();
    }
  }

  return {
    ready,
    play,
    finish,
    dispose() {
      if (disposed) return;
      disposed = true;
      settleReady(false);
      lifecycle.abort();
      stop();
      if (button) button.disabled = true;
    },
  };
}
