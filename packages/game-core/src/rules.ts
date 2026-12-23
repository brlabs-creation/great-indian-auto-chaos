/**
 * Every tuning number that affects a score or an outcome lives here.
 * Bump `version` whenever one of them changes: scores from different versions are not comparable.
 */
export const RULES = {
  version: "slice-2",
  mapId: "highway-fields",

  tickRate: 30,
  maxDurationS: 90,
  courseLength: 1240,

  road: { halfWidth: 4.6, laneOffset: 2.9, edgeLimit: 4.0 },

  auto: {
    halfWidth: 0.62,
    halfLength: 1.3,
    startSpeed: 14.5,
    endSpeed: 19,
    brakeFactor: 0.45,
    accel: 7,
    brakeDecel: 17,
    maxLateral: 8.5,
    grip: 10,
    wetGrip: 2.6,
    curvePush: 0.55,
    majorHitSpeedFactor: 0.4,
    minorHitSpeedFactor: 0.8,
  },

  jelly: {
    max: 100,
    intactAt: 40,
    regenPerS: 1.8,
    regenBelowLean: 0.35,
    drainAboveLean: 0.6,
    drainPerS: 8,
    bounceAirS: 0.65,
    bounceCooldownS: 1.1,
    lateralInertia: 0.055,
    curveInertia: 0.1,
    topple: 2.2,
    balancePower: 5.6,
    damping: 2.4,
  },

  hits: {
    majorStability: 24,
    minorStability: 11,
    waterStability: 3,
    /** Share of the damage left when the Navigator called the hazard out, because the crew holds on. */
    bracedFactor: 0.6,
    cooldownS: 0.8,
    waterSlipS: 0.9,
    breakerSafeSpeed: 9.5,
    nearMissGap: 1.0,
  },

  navigator: {
    decisionDistance: 100,
    pingRange: 90,
    pingCooldownS: 3,
    fallback: "safe" as const,
  },

  abilities: {
    shield: { durationS: 6, cooldownS: 12, charges: 3 },
    turbo: { durationS: 3.5, cooldownS: 11, charges: 3, speedFactor: 1.4 },
    magnet: { durationS: 6, cooldownS: 13, charges: 3, radius: 6.5 },
  },

  score: {
    survivePerSecond: 10,
    drop: 25,
    riskyShortcut: 150,
    avoidMajor: 50,
    perfectBounce: 50,
    objective: 200,
    finishIntact: 500,
    minorHit: -50,
    majorHit: -150,
    ejection: -250,
  },
} as const;

export const DT = 1 / RULES.tickRate;
