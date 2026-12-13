import { pose, standHipY, GROUND_Y as G, type Pose, type Vec } from './skeleton';

export interface Props {
  mat?: boolean;
  /** Stuhl: x = linke Kante der Sitzfläche, back = Seite der Lehne */
  chair?: { x: number; back: 'left' | 'right' };
  bellicon?: boolean;
  /** Wand an x-Position */
  wall?: number;
  weights?: 'bottle' | 'dumbbell';
  /** Band: zwischen Händen, von Händen zu Füssen oder zu einem Ankerpunkt */
  band?: 'hands' | 'feet' | Vec;
  bandKnees?: boolean;
}

export interface AnimSpec {
  frames: Pose[];
  /** pingpong: A→B→A; cycle: A→B→C→A; hold: statisch mit leichter Atembewegung */
  mode: 'pingpong' | 'cycle' | 'hold';
  props?: Props;
}

const SY = standHipY(G); // 81
const BEL = 114; // Oberfläche Bellicon
const BY = standHipY(BEL); // 63
const SUP = 126; // Hüfthöhe Rückenlage
const SIT_HIP: Vec = [84, 107];
const SUPPORT_CHAIR = { x: 124, back: 'left' as const };
const SUPPORT_HAND: Vec = [125, 86];
const SEAT_CHAIR = { x: 62, back: 'left' as const };

/* ---------------- Stehen ---------------- */
const stand = pose({ hip: [100, SY], torso: 0 });
const standArmsFwd = pose({ hip: [100, SY], torso: 0, armN: [90, 90], armF: [90, 90] });
const standArmsUp = pose({ hip: [100, SY], torso: 0, armN: [5, 5], armF: [5, 5] });
const standSupport = pose({ hip: [100, SY], torso: 0, armN: { to: SUPPORT_HAND } });

const frontStand = pose({ hip: [100, SY], torso: 0, front: true, armN: [175, 175], armF: [-175, -175] });

/* ---------------- Bellicon ---------------- */
const belStand = pose({ hip: [100, BY], torso: 0, legN: { to: [100, BEL] }, legF: { to: [100, BEL] } });
const belDip = pose({ hip: [99, BY + 5], torso: 2, legN: { to: [100, BEL + 3] }, legF: { to: [100, BEL + 3] }, armN: [170, 160], armF: [170, 160] });
const belStandSwing = pose({ hip: [100, BY], torso: 0, legN: { to: [100, BEL] }, legF: { to: [100, BEL] }, armN: [120, 95], armF: [215, 200] });
const belDipSwing = pose({ hip: [99, BY + 5], torso: 2, legN: { to: [100, BEL + 3] }, legF: { to: [100, BEL + 3] }, armN: [215, 200], armF: [120, 95] });
const belHeelUp = pose({ hip: [100, BY - 4], torso: 0, legN: { to: [100, BEL - 4] }, legF: { to: [100, BEL - 4] }, footN: 140, footF: 140 });
const belMarchA = pose({ hip: [100, BY + 1], torso: 0, legN: { to: [103, BEL - 6] }, legF: { to: [100, BEL + 1] }, footN: 145, armN: [200, 185], armF: [145, 110] });
const belMarchB = pose({ hip: [100, BY + 1], torso: 0, legF: { to: [103, BEL - 6] }, legN: { to: [100, BEL + 1] }, footF: 145, armF: [200, 185], armN: [145, 110] });
const belBoxA = pose({ hip: [99, BY + 3], torso: 3, legN: { to: [100, BEL + 2] }, legF: { to: [100, BEL + 2] }, armN: [88, 88], armF: [150, 25] });
const belBoxB = pose({ hip: [99, BY + 3], torso: 3, legN: { to: [100, BEL + 2] }, legF: { to: [100, BEL + 2] }, armF: [88, 88], armN: [150, 25] });
const belArmsUpA = pose({ hip: [100, BY], torso: 0, legN: { to: [100, BEL] }, legF: { to: [100, BEL] }, armN: [8, 5], armF: [8, 5] });
const belArmsUpB = pose({ hip: [99, BY + 5], torso: 2, legN: { to: [100, BEL + 3] }, legF: { to: [100, BEL + 3] }, armN: [15, 10], armF: [15, 10] });
const belJogA = pose({ hip: [100, BY - 6], torso: 5, legN: [120, 190], legF: { to: [96, BEL - 5] }, armN: [210, 120], armF: [140, 60] });
const belJogB = pose({ hip: [100, BY - 6], torso: 5, legF: [120, 190], legN: { to: [96, BEL - 5] }, armF: [210, 120], armN: [140, 60] });
const belJackA = pose({ hip: [100, BY], torso: 0, front: true, legN: { to: [107, BEL] }, legF: { to: [93, BEL] }, armN: [175, 175], armF: [-175, -175] });
const belJackB = pose({ hip: [100, BY - 6], torso: 0, front: true, legN: { to: [118, BEL - 4] }, legF: { to: [82, BEL - 4] }, armN: [25, 10], armF: [-25, -10] });
const belShiftA = pose({ hip: [94, BY + 3], torso: 0, front: true, legN: { to: [110, BEL] }, legF: { to: [90, BEL] }, armN: [160, 160], armF: [-160, -160] });
const belShiftB = pose({ hip: [106, BY + 3], torso: 0, front: true, legN: { to: [110, BEL] }, legF: { to: [90, BEL] }, armN: [160, 160], armF: [-160, -160] });
const belBalanceA = pose({ hip: [100, BY], torso: 0, legF: { to: [100, BEL] }, legN: [150, 185], armN: [140, 130], armF: [140, 130] });
const belBalanceB = pose({ hip: [101, BY + 1], torso: 2, legF: { to: [100, BEL + 1] }, legN: [148, 183], armN: [135, 125], armF: [145, 135] });

/* ---------------- Aufwärmen / Stand ---------------- */
const marchA = pose({ hip: [100, SY], torso: 0, legN: [105, 180], armN: [200, 190], armF: [145, 105] });
const marchB = pose({ hip: [100, SY], torso: 0, legF: [105, 180], armF: [200, 190], armN: [145, 105] });
const walkA = pose({ hip: [100, SY + 1], torso: 2, legN: { to: [112, G] }, legF: { to: [90, G] }, armN: [200, 190], armF: [160, 150] });
const walkB = pose({ hip: [100, SY + 1], torso: 2, legF: { to: [112, G] }, legN: { to: [90, G] }, armF: [200, 190], armN: [160, 150] });
const stepTouchA = pose({ hip: [98, SY + 2], torso: 0, front: true, legN: { to: [106, G] }, legF: { to: [90, G] }, armN: [160, 150], armF: [-160, -150] });
const stepTouchB = pose({ hip: [102, SY + 2], torso: 0, front: true, legN: { to: [120, G - 2] }, legF: { to: [94, G] }, armN: [120, 100], armF: [-120, -100] });
const armCircle = [
  pose({ hip: [100, SY], torso: 0, armN: [180, 180], armF: [180, 180] }),
  pose({ hip: [100, SY], torso: 0, armN: [90, 90], armF: [90, 90] }),
  pose({ hip: [100, SY], torso: 0, armN: [0, 0], armF: [0, 0] }),
  pose({ hip: [100, SY], torso: 0, armN: [-90, -90], armF: [-90, -90] }),
];
const hipCircle = [
  pose({ hip: [96, SY + 2], torso: 0, front: true, legN: { to: [108, G] }, legF: { to: [92, G] }, armN: [150, -147], armF: [-150, 147] }),
  pose({ hip: [100, SY + 0.5], torso: 0, front: true, legN: { to: [108, G] }, legF: { to: [92, G] }, armN: [150, -147], armF: [-150, 147] }),
  pose({ hip: [104, SY + 2], torso: 0, front: true, legN: { to: [108, G] }, legF: { to: [92, G] }, armN: [150, -147], armF: [-150, 147] }),
  pose({ hip: [100, SY + 4], torso: 0, front: true, legN: { to: [108, G] }, legF: { to: [92, G] }, armN: [150, -147], armF: [-150, 147] }),
];

/* ---------------- Beine ---------------- */
const miniSquat = pose({ hip: [92, SY + 7], torso: 22, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: [85, 85], armF: [85, 85] });
const miniSquatChair = pose({ hip: [90, SY + 9], torso: 22, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: { to: SUPPORT_HAND }, armF: { to: SUPPORT_HAND } });
const deepSquat = pose({ hip: [84, 112], torso: 40, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: [85, 85], armF: [85, 85] });
const lungeUp = pose({ hip: [98, SY + 3], torso: 0, legN: { to: [124, G] }, legF: { to: [74, G] }, footF: 150 });
const lungeDown = pose({ hip: [98, SY + 22], torso: 0, legN: { to: [124, G] }, legF: { to: [74, G] }, footF: 150 });
const calfUp = pose({ hip: [100, SY - 5], torso: 0, legN: { to: [100, G - 5] }, legF: { to: [100, G - 5] }, footN: 140, footF: 140, armN: { to: SUPPORT_HAND } });
const sit = pose({ hip: SIT_HIP, torso: 0, legN: [90, 180], legF: [90, 180], armN: [170, 100], armF: [170, 100] });
const sitArmsCross = pose({ hip: SIT_HIP, torso: 0, legN: { to: [110, G] }, legF: { to: [110, G] }, armN: [150, 40], armF: [150, 40] });
const sitLean = pose({ hip: [92, 103], torso: 40, legN: { to: [110, G] }, legF: { to: [110, G] }, armN: [120, 60], armF: [120, 60] });
const standFromChair = pose({ hip: [109, SY], torso: 0, legN: { to: [110, G] }, legF: { to: [110, G] }, armN: [150, 40], armF: [150, 40] });
const sitKneeExt = pose({ hip: SIT_HIP, torso: 0, legN: [90, 92], legF: [90, 180], footN: 0, armN: [175, 120], armF: [175, 120] });
const longSit = pose({ hip: [78, SUP], torso: -10, legN: [90, 90], legF: [90, 90], footN: 0, footF: 0, armN: [200, 185], armF: [200, 185] });
const longSitTense = pose({ hip: [78, SUP], torso: -10, legN: [88, 90], legF: [90, 90], footN: -25, footF: 0, armN: [200, 185], armF: [200, 185] });
const wallSit = pose({ hip: [80, 94], torso: 0, legN: { to: [104, G] }, legF: { to: [104, G] }, armN: [175, 175], armF: [175, 175] });
const wallSitB = pose({ hip: [80, 93], torso: 0, legN: { to: [104, G] }, legF: { to: [104, G] }, armN: [175, 175], armF: [175, 175] });
const hipExtA = pose({ hip: [100, SY], torso: 8, armN: { to: SUPPORT_HAND }, armF: { to: SUPPORT_HAND } });
const hipExtB = pose({ hip: [100, SY], torso: 10, legN: [205, 200], armN: { to: SUPPORT_HAND }, armF: { to: SUPPORT_HAND } });
const sideLegA = pose({ hip: [100, SY], torso: 0, front: true, legN: [180, 180], legF: [180, 180], armN: [160, 150], armF: [-150, -140] });
const sideLegB = pose({ hip: [99, SY], torso: -4, front: true, legN: [152, 152], legF: [180, 180], armN: [160, 150], armF: [-150, -140] });
const bandWalkA = pose({ hip: [100, SY + 4], torso: 0, front: true, legN: { to: [112, G] }, legF: { to: [88, G] }, armN: [160, 120], armF: [-160, -120] });
const bandWalkB = pose({ hip: [106, SY + 4], torso: 0, front: true, legN: { to: [126, G] }, legF: { to: [92, G] }, armN: [160, 120], armF: [-160, -120] });
const gobletA = pose({ hip: [100, SY], torso: 0, armN: [160, 30], armF: [160, 30] });
const gobletB = pose({ hip: [90, SY + 9], torso: 22, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: [150, 30], armF: [150, 30] });

/* ---------------- Rückenlage ---------------- */
const supKnees = pose({ hip: [100, SUP], torso: -90, legN: { to: [128, G - 3] }, legF: { to: [128, G - 3] }, armN: [90, 90], armF: [90, 90] });
const bridgeUp = pose({ hip: [100, 108], torso: [64, SUP], legN: { to: [128, G - 3] }, legF: { to: [128, G - 3] }, armN: [100, 92], armF: [100, 92] });
const bridgeMarch = pose({ hip: [100, 108], torso: [64, SUP], legN: [35, 120], legF: { to: [128, G - 3] }, armN: [100, 92], armF: [100, 92] });
const deadbugA = pose({ hip: [100, SUP], torso: -90, legN: [0, 90], legF: [0, 90], armN: [0, 0], armF: [0, 0] });
const deadbugB = pose({ hip: [100, SUP], torso: -90, legN: [75, 82], legF: [0, 90], armN: [-72, -78], armF: [0, 0] });
const heelTapA = pose({ hip: [100, SUP], torso: -90, legN: [0, 90], legF: [0, 90], armN: [90, 90], armF: [90, 90] });
const heelTapB = pose({ hip: [100, SUP], torso: -90, legN: { to: [126, G - 3] }, legF: [0, 90], armN: [90, 90], armF: [90, 90] });
const slrA = pose({ hip: [100, SUP], torso: -90, legN: [90, 90], footN: 0, legF: { to: [128, G - 3] }, armN: [90, 90], armF: [90, 90] });
const slrB = pose({ hip: [100, SUP], torso: -90, legN: [62, 62], footN: -28, legF: { to: [128, G - 3] }, armN: [90, 90], armF: [90, 90] });
const heelSlideA = pose({ hip: [100, SUP], torso: -90, legN: [90, 90], footN: 0, legF: [90, 90], footF: 0, armN: [90, 90], armF: [90, 90] });
const heelSlideB = pose({ hip: [100, SUP], torso: -90, legN: { to: [126, G - 3] }, legF: [90, 90], footF: 0, armN: [90, 90], armF: [90, 90] });
const supBreath = pose({ hip: [100, SUP], torso: -90, legN: { to: [128, G - 3] }, legF: { to: [128, G - 3] }, armN: { to: [88, 117] }, armF: { to: [84, 117] } });

/* ---------------- Bauchlage ---------------- */
const proneRest = pose({ hip: [92, 127], torso: 90, head: 90, legN: [-90, -90], legF: [-90, -90], armN: [-90, -90], armF: [-90, -90] });
const proneExt = pose({ hip: [92, 127], torso: 76, head: 72, legN: [-90, -90], legF: [-90, -90], armN: [-100, -100], armF: [-100, -100] });
const swimA = pose({ hip: [92, 127], torso: 84, head: 84, legN: [-92, -92], legF: [-84, -84], armN: [80, 80], armF: [92, 92] });
const swimB = pose({ hip: [92, 127], torso: 84, head: 84, legN: [-84, -84], legF: [-92, -92], armN: [92, 92], armF: [80, 80] });

/* ---------------- Vierfüsslerstand & Stütz ---------------- */
const QH: Vec = [80, 102];
const quad = pose({ hip: QH, torso: 78, legN: [180, -90], legF: [180, -90], armN: { to: [116, 129], bend: -1 }, armF: { to: [116, 129], bend: -1 } });
const birdDog = pose({ hip: QH, torso: 82, legN: [180, -90], legF: [-86, -86], armN: [84, 84], armF: { to: [116, 129], bend: -1 } });
const cat = pose({ hip: QH, torso: 76, head: 140, curve: 1, legN: [180, -90], legF: [180, -90], armN: { to: [116, 129], bend: -1 }, armF: { to: [116, 129], bend: -1 } });
const cow = pose({ hip: QH, torso: 80, head: 55, curve: -0.8, legN: [180, -90], legF: [180, -90], armN: { to: [116, 129], bend: -1 }, armF: { to: [116, 129], bend: -1 } });
const donkeyB = pose({ hip: QH, torso: 80, legN: [-82, -10], legF: [180, -90], armN: { to: [116, 129], bend: -1 }, armF: { to: [116, 129], bend: -1 } });
const kneePlank = pose({ hip: [92, 118], torso: 78, legN: [-115, -80], legF: [-115, -80], armN: [180, 90], armF: [180, 90] });
const kneePlankB = pose({ hip: [92, 117], torso: 78, legN: [-115, -80], legF: [-115, -80], armN: [180, 90], armF: [180, 90] });
const kneePushUp = pose({ hip: [88, 108], torso: 78, legN: [-125, -80], legF: [-125, -80], armN: { to: [124, 129], bend: -1 }, armF: { to: [124, 129], bend: -1 } });
const kneePushDown = pose({ hip: [88, 116], torso: 84, legN: [-112, -80], legF: [-112, -80], armN: { to: [124, 129], bend: 1 }, armF: { to: [124, 129], bend: 1 } });
const sidePlankDown = pose({ hip: [95, 123], torso: [128, 112], legN: [-118, -70], legF: [-118, -70], armN: [160, 60], armF: [180, 90] });
const sidePlankUp = pose({ hip: [95, 113], torso: [128, 108], legN: [-125, -70], legF: [-125, -70], armN: [10, 10], armF: [180, 90] });

/* ---------------- Seitlage ---------------- */
const SL: Vec = [100, 118];
const sideLyingA = pose({ hip: SL, torso: -90, head: -95, legN: [91, 91], legF: [92, 92], armN: { to: [80, 128] }, armF: [-100, -30] });
const sideLyingB = pose({ hip: SL, torso: -90, head: -95, legN: [64, 64], legF: [92, 92], armN: { to: [80, 128] }, armF: [-100, -30] });
const clamA = pose({ hip: SL, torso: -90, head: -95, legN: [93, 257], legF: [95, 255], armN: { to: [80, 128] }, armF: [-100, -30] });
const clamB = pose({ hip: SL, torso: -90, head: -95, legN: [58, 218], legF: [95, 255], armN: { to: [80, 128] }, armF: [-100, -30] });

/* ---------------- Oberkörper stehend ---------------- */
const curlDown = pose({ hip: [100, SY], torso: 0, armN: [178, 178], armF: [178, 178] });
const curlUp = pose({ hip: [100, SY], torso: 0, armN: [178, 25], armF: [178, 25] });
const frontRaiseUp = pose({ hip: [100, SY], torso: 0, armN: [90, 90], armF: [90, 90] });
const ohTriDown = pose({ hip: [100, SY], torso: 0, armN: [8, 190], armF: [8, 190] });
const ohTriUp = pose({ hip: [100, SY], torso: 0, armN: [8, 4], armF: [8, 4] });
const latRaiseDown = frontStand;
const latRaiseUp = pose({ hip: [100, SY], torso: 0, front: true, armN: [92, 92], armF: [-92, -92] });
const pressFrontA = pose({ hip: [100, SY], torso: 0, front: true, armN: [100, 5], armF: [-100, -5] });
const pressFrontB = pose({ hip: [100, SY], torso: 0, front: true, armN: [12, 3], armF: [-12, -3] });
const seatPressA = pose({ hip: SIT_HIP, torso: 0, legN: [90, 180], legF: [90, 180], armN: [160, 15], armF: [160, 15] });
const seatPressB = pose({ hip: SIT_HIP, torso: 0, legN: [90, 180], legF: [90, 180], armN: [6, 4], armF: [6, 4] });
const wallAngelA = pose({ hip: [100, SY], torso: 0, front: true, armN: [92, 2], armF: [-92, -2] });
const wallAngelB = pose({ hip: [100, SY], torso: 0, front: true, armN: [32, 15], armF: [-32, -15] });
const pullApartA = pose({ hip: [100, SY], torso: 0, front: true, armN: [140, 260], armF: [-140, -260] });
const pullApartB = pose({ hip: [100, SY], torso: 0, front: true, armN: [92, 92], armF: [-92, -92] });
const latPullA = pose({ hip: [100, SY], torso: 0, front: true, armN: [18, 12], armF: [-18, -12] });
const latPullB = pose({ hip: [100, SY], torso: 0, front: true, armN: [130, 20], armF: [-130, -20] });
const WALL_X = 150;
const wallPushA = pose({ hip: [117, 84], torso: 20, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: { to: [WALL_X - 1, 54] }, armF: { to: [WALL_X - 1, 54] } });
const wallPushB = pose({ hip: [124, 88], torso: 30, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: { to: [WALL_X - 1, 54] }, armF: { to: [WALL_X - 1, 54] } });
const wallPlank = pose({ hip: [121, 86], torso: 28, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: [100, 2], armF: [100, 2] });
const wallPlankB = pose({ hip: [121, 86], torso: 28, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: [102, 4], armF: [102, 4] });
const hingeTop = pose({ hip: [100, SY], torso: 0, armN: [178, 178], armF: [178, 178] });
const hingeBottom = pose({ hip: [86, SY + 4], torso: 58, legN: { to: [100, G] }, legF: { to: [100, G] }, armN: [180, 180], armF: [180, 180] });
const rowA = pose({ hip: [92, SY + 2], torso: 52, legN: { to: [104, G] }, legF: { to: [96, G] }, armN: [178, 178], armF: { to: [130, 108] } });
const rowB = pose({ hip: [92, SY + 2], torso: 52, legN: { to: [104, G] }, legF: { to: [96, G] }, armN: [235, 172], armF: { to: [130, 108] } });
const kickA = pose({ hip: [92, SY + 2], torso: 52, legN: { to: [104, G] }, legF: { to: [96, G] }, armN: [225, 160], armF: { to: [130, 108] } });
const kickB = pose({ hip: [92, SY + 2], torso: 52, legN: { to: [104, G] }, legF: { to: [96, G] }, armN: [228, 232], armF: { to: [130, 108] } });
const bandRowA = pose({ hip: [96, SY], torso: 0, armN: [92, 92], armF: [92, 92] });
const bandRowB = pose({ hip: [96, SY], torso: 0, armN: [210, 95], armF: [210, 95] });
const pallofA = pose({ hip: [100, SY], torso: 0, armN: [165, 40], armF: [165, 40] });
const pallofB = pose({ hip: [100, SY], torso: 0, armN: [92, 92], armF: [92, 92] });
const sitStandPressB = pose({ hip: [109, SY], torso: 0, legN: { to: [110, G] }, legF: { to: [110, G] }, armN: [8, 4], armF: [8, 4] });
const sitPressStart = pose({ hip: SIT_HIP, torso: 0, legN: { to: [110, G] }, legF: { to: [110, G] }, armN: [160, 15], armF: [160, 15] });

/* ---------------- Gleichgewicht ---------------- */
const tandemA = pose({ hip: [101, SY + 1], torso: 0, legN: { to: [108, G] }, legF: { to: [95, G] }, armN: [150, 150], armF: [150, 150] });
const tandemB = pose({ hip: [102.5, SY + 1], torso: 1, legN: { to: [108, G] }, legF: { to: [95, G] }, armN: [145, 145], armF: [155, 155] });
const singleA = pose({ hip: [100, SY], torso: 0, legF: { to: [100, G] }, legN: [168, 255], armN: { to: SUPPORT_HAND } });
const singleB = pose({ hip: [101, SY + 0.5], torso: 1, legF: { to: [100, G] }, legN: [166, 253], armN: { to: SUPPORT_HAND } });
const shiftA = pose({ hip: [94, SY + 3], torso: 0, front: true, legN: { to: [110, G] }, legF: { to: [90, G] }, armN: [175, 175], armF: [-175, -175] });
const shiftB = pose({ hip: [106, SY + 3], torso: 0, front: true, legN: { to: [110, G] }, legF: { to: [90, G] }, armN: [175, 175], armF: [-175, -175] });
const rockA = pose({ hip: [97, SY], torso: -2, legN: { to: [100, G] }, legF: { to: [100, G] }, footN: 70, footF: 70, armN: [150, 150], armF: [150, 150] });
const rockB = pose({ hip: [103, SY - 4], torso: 2, legN: { to: [100, G - 5] }, legF: { to: [100, G - 5] }, footN: 140, footF: 140, armN: [150, 150], armF: [150, 150] });

/* ---------------- Mobilität & Dehnung ---------------- */
const hamA = pose({ hip: SIT_HIP, torso: 0, legN: { to: [146, G - 2], bend: -1 }, legF: [90, 180], footN: 10, armN: [160, 130], armF: [160, 130] });
const hamB = pose({ hip: SIT_HIP, torso: 24, legN: { to: [146, G - 2], bend: -1 }, legF: [90, 180], footN: 10, armN: [150, 140], armF: [150, 140] });
const hipFlexA = pose({ hip: [98, SY + 4], torso: 0, legN: { to: [122, G] }, legF: { to: [74, G] }, footF: 150, armN: [170, 30], armF: [170, 30] });
const hipFlexB = pose({ hip: [104, SY + 6], torso: -3, legN: { to: [122, G] }, legF: { to: [74, G] }, footF: 150, armN: [170, 30], armF: [170, 30] });
const calfA = pose({ hip: [108, SY + 3], torso: 14, legN: { to: [124, G] }, legF: { to: [84, G] }, armN: { to: [WALL_X - 1, 62] }, armF: { to: [WALL_X - 1, 62] } });
const calfB = pose({ hip: [112, SY + 4], torso: 18, legN: { to: [124, G] }, legF: { to: [84, G] }, armN: { to: [WALL_X - 1, 62] }, armF: { to: [WALL_X - 1, 62] } });
const chestA = pose({ hip: [100, SY], torso: 0, armN: [-88, -90], armF: [178, 178] });
const chestB = pose({ hip: [102, SY], torso: 3, armN: [-92, -92], armF: [178, 178] });
const glute4A = pose({ hip: SIT_HIP, torso: 0, legF: [90, 180], legN: { to: [110, 101], bend: -1 }, armN: [150, 100], armF: [150, 100] });
const glute4B = pose({ hip: SIT_HIP, torso: 18, legF: [90, 180], legN: { to: [110, 101], bend: -1 }, armN: [140, 110], armF: [140, 110] });
const thorA = pose({ hip: SIT_HIP, torso: 0, legN: [90, 180], legF: [90, 180], armN: { to: [80, 52], bend: -1 }, armF: { to: [80, 52], bend: -1 } });
const thorB = pose({ hip: SIT_HIP, torso: -10, head: -18, legN: [90, 180], legF: [90, 180], armN: { to: [74, 54], bend: -1 }, armF: { to: [74, 54], bend: -1 } });
const ankleFrames = [-10, 35, 70, 35].map((f) =>
  pose({ hip: SIT_HIP, torso: 0, legN: [80, 95], legF: [90, 180], footN: f, armN: [175, 120], armF: [175, 120] }),
);
const pendA = pose({ hip: [100, SY], torso: 0, legF: { to: [100, G] }, legN: [150, 165], armN: { to: SUPPORT_HAND } });
const pendB = pose({ hip: [100, SY], torso: 0, legF: { to: [100, G] }, legN: [210, 205], armN: { to: SUPPORT_HAND } });

export const ANIMATIONS = {
  // Bellicon
  belWippen: { frames: [belStand, belDip], mode: 'pingpong', props: { bellicon: true } },
  belArmSwing: { frames: [belStandSwing, belDipSwing], mode: 'pingpong', props: { bellicon: true } },
  belHeel: { frames: [belStand, belHeelUp], mode: 'pingpong', props: { bellicon: true } },
  belMarch: { frames: [belMarchA, belMarchB], mode: 'pingpong', props: { bellicon: true } },
  belBox: { frames: [belBoxA, belBoxB], mode: 'pingpong', props: { bellicon: true } },
  belArmsUp: { frames: [belArmsUpA, belArmsUpB], mode: 'pingpong', props: { bellicon: true } },
  belJog: { frames: [belJogA, belJogB], mode: 'pingpong', props: { bellicon: true } },
  belJack: { frames: [belJackA, belJackB], mode: 'pingpong', props: { bellicon: true } },
  belShift: { frames: [belShiftA, belShiftB], mode: 'pingpong', props: { bellicon: true } },
  belBalance: { frames: [belBalanceA, belBalanceB], mode: 'hold', props: { bellicon: true } },
  // Aufwärmen
  march: { frames: [marchA, marchB], mode: 'pingpong' },
  walk: { frames: [walkA, walkB], mode: 'pingpong' },
  stepTouch: { frames: [stepTouchA, stepTouchB], mode: 'pingpong' },
  armCircles: { frames: armCircle, mode: 'cycle' },
  hipCircles: { frames: hipCircle, mode: 'cycle' },
  // Beine & Gesäss
  miniSquat: { frames: [stand, miniSquat], mode: 'pingpong' },
  miniSquatChair: { frames: [standSupport, miniSquatChair], mode: 'pingpong', props: { chair: SUPPORT_CHAIR } },
  deepSquat: { frames: [standArmsFwd, deepSquat], mode: 'pingpong' },
  lunge: { frames: [lungeUp, lungeDown], mode: 'pingpong' },
  calfRaise: { frames: [standSupport, calfUp], mode: 'pingpong', props: { chair: SUPPORT_CHAIR } },
  sitToStand: { frames: [sitArmsCross, sitLean, standFromChair], mode: 'pingpong', props: { chair: SEAT_CHAIR } },
  kneeExt: { frames: [sit, sitKneeExt], mode: 'pingpong', props: { chair: SEAT_CHAIR } },
  quadSet: { frames: [longSit, longSitTense], mode: 'pingpong', props: { mat: true } },
  wallSit: { frames: [wallSit, wallSitB], mode: 'hold', props: { wall: 72 } },
  hipExt: { frames: [hipExtA, hipExtB], mode: 'pingpong', props: { chair: SUPPORT_CHAIR } },
  sideLeg: { frames: [sideLegA, sideLegB], mode: 'pingpong' },
  bandWalk: { frames: [bandWalkA, bandWalkB], mode: 'pingpong', props: { bandKnees: true } },
  goblet: { frames: [gobletA, gobletB], mode: 'pingpong', props: { weights: 'dumbbell' } },
  bridge: { frames: [supKnees, bridgeUp], mode: 'pingpong', props: { mat: true } },
  bridgeBand: { frames: [supKnees, bridgeUp], mode: 'pingpong', props: { mat: true, bandKnees: true } },
  bridgeMarch: { frames: [bridgeUp, bridgeMarch], mode: 'pingpong', props: { mat: true } },
  slr: { frames: [slrA, slrB], mode: 'pingpong', props: { mat: true } },
  heelSlide: { frames: [heelSlideA, heelSlideB], mode: 'pingpong', props: { mat: true } },
  sideLying: { frames: [sideLyingA, sideLyingB], mode: 'pingpong', props: { mat: true } },
  clam: { frames: [clamA, clamB], mode: 'pingpong', props: { mat: true } },
  donkey: { frames: [quad, donkeyB], mode: 'pingpong', props: { mat: true } },
  rdl: { frames: [hingeTop, hingeBottom], mode: 'pingpong', props: { weights: 'bottle' } },
  // Rumpf
  deadbug: { frames: [deadbugA, deadbugB], mode: 'pingpong', props: { mat: true } },
  heelTap: { frames: [heelTapA, heelTapB], mode: 'pingpong', props: { mat: true } },
  birdDog: { frames: [quad, birdDog], mode: 'pingpong', props: { mat: true } },
  kneePlank: { frames: [kneePlank, kneePlankB], mode: 'hold', props: { mat: true } },
  wallPlank: { frames: [wallPlank, wallPlankB], mode: 'hold', props: { wall: WALL_X } },
  sidePlank: { frames: [sidePlankDown, sidePlankUp], mode: 'pingpong', props: { mat: true } },
  breathing: { frames: [supBreath, supBreath], mode: 'hold', props: { mat: true } },
  pallof: { frames: [pallofA, pallofB], mode: 'pingpong', props: { band: [30, 66] } },
  kneeLift: { frames: [stand, marchA], mode: 'pingpong' },
  crunch: { frames: [supKnees, pose({ hip: [100, SUP], torso: -60, legN: { to: [128, G - 3] }, legF: { to: [128, G - 3] }, armN: [-20, 40], armF: [-20, 40] })], mode: 'pingpong', props: { mat: true } },
  twist: {
    frames: [
      pose({ hip: [96, 124], torso: -35, legN: [50, 120], legF: [50, 120], armN: [120, 70], armF: [120, 70] }),
      pose({ hip: [96, 124], torso: -30, legN: [50, 120], legF: [50, 120], armN: [160, 110], armF: [160, 110] }),
    ],
    mode: 'pingpong',
    props: { mat: true },
  },
  // Rücken
  backExt: { frames: [proneRest, proneExt], mode: 'pingpong', props: { mat: true } },
  swimmer: { frames: [swimA, swimB], mode: 'pingpong', props: { mat: true } },
  bandRow: { frames: [bandRowA, bandRowB], mode: 'pingpong', props: { band: [178, 66] } },
  wallAngel: { frames: [wallAngelA, wallAngelB], mode: 'pingpong' },
  bottleRow: { frames: [rowA, rowB], mode: 'pingpong', props: { weights: 'bottle', chair: { x: 124, back: 'right' } } },
  pullApart: { frames: [pullApartA, pullApartB], mode: 'pingpong', props: { band: 'hands' } },
  latPull: { frames: [latPullA, latPullB], mode: 'pingpong', props: { band: 'hands' } },
  // Arme & Schultern
  curl: { frames: [curlDown, curlUp], mode: 'pingpong', props: { weights: 'bottle' } },
  curlDb: { frames: [curlDown, curlUp], mode: 'pingpong', props: { weights: 'dumbbell' } },
  curlBand: { frames: [curlDown, curlUp], mode: 'pingpong', props: { band: 'feet' } },
  wallPush: { frames: [wallPushA, wallPushB], mode: 'pingpong', props: { wall: WALL_X } },
  kneePush: { frames: [kneePushUp, kneePushDown], mode: 'pingpong', props: { mat: true } },
  kickback: { frames: [kickA, kickB], mode: 'pingpong', props: { weights: 'bottle', chair: { x: 124, back: 'right' } } },
  ohTriceps: { frames: [ohTriDown, ohTriUp], mode: 'pingpong', props: { weights: 'bottle' } },
  seatPress: { frames: [seatPressA, seatPressB], mode: 'pingpong', props: { weights: 'bottle', chair: SEAT_CHAIR } },
  dbPress: { frames: [pressFrontA, pressFrontB], mode: 'pingpong', props: { weights: 'dumbbell' } },
  latRaise: { frames: [latRaiseDown, latRaiseUp], mode: 'pingpong', props: { weights: 'bottle' } },
  frontRaise: { frames: [curlDown, frontRaiseUp], mode: 'pingpong', props: { weights: 'bottle' } },
  // Ganzkörper
  sitStandPress: { frames: [sitPressStart, sitLean, sitStandPressB], mode: 'pingpong', props: { chair: SEAT_CHAIR, weights: 'bottle' } },
  burpee: { frames: [standArmsUp, deepSquat, kneePushUp], mode: 'pingpong' },
  // Gleichgewicht
  tandem: { frames: [tandemA, tandemB], mode: 'hold' },
  singleLeg: { frames: [singleA, singleB], mode: 'hold', props: { chair: SUPPORT_CHAIR } },
  heelToe: { frames: [walkA, walkB], mode: 'pingpong' },
  weightShift: { frames: [shiftA, shiftB], mode: 'pingpong' },
  rock: { frames: [rockA, rockB], mode: 'pingpong' },
  // Mobilität & Dehnung
  catCow: { frames: [cow, cat], mode: 'pingpong', props: { mat: true } },
  hamStretch: { frames: [hamA, hamB], mode: 'hold', props: { chair: SEAT_CHAIR } },
  hipFlexor: { frames: [hipFlexA, hipFlexB], mode: 'hold' },
  calfStretch: { frames: [calfA, calfB], mode: 'hold', props: { wall: WALL_X } },
  chestStretch: { frames: [chestA, chestB], mode: 'hold', props: { wall: 68 } },
  glute4: { frames: [glute4A, glute4B], mode: 'hold', props: { chair: SEAT_CHAIR } },
  thoracic: { frames: [thorA, thorB], mode: 'pingpong', props: { chair: SEAT_CHAIR } },
  ankleCircles: { frames: ankleFrames, mode: 'cycle', props: { chair: SEAT_CHAIR } },
  legPendulum: { frames: [pendA, pendB], mode: 'pingpong', props: { chair: SUPPORT_CHAIR } },
  stand: { frames: [stand, stand], mode: 'hold' },
} satisfies Record<string, AnimSpec>;

export type AnimKey = keyof typeof ANIMATIONS;
