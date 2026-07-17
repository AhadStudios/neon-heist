import NEON from "./neon.js";

var sessionRecent = [];

var TIER1 = [
  "Try harder, gang.",
  "Warm-up death. Surely.",
  "That one did not count.",
  "Security: 1. You: 0.",
  "Minor skill malfunction.",
  "We go again.",
  "Respectfully, lock in."
];

var TIER2 = [
  "Bro got folded by basic security.",
  "You had one job.",
  "Maybe stealth means not being seen.",
  "The alarm knows you personally.",
  "Character development incoming.",
  "Elite infiltration, apparently.",
  "Your plan was certainly creative."
];

var TIER3 = [
  "Same level. Same outcome. Cinema.",
  "At this point, the guards know your schedule.",
  "Security filed you as recurring entertainment.",
  "Please locate the stealth mechanic.",
  "Generational skill issue.",
  "Bro is speedrunning the death screen.",
  "The guards have stopped taking you seriously.",
  "SYBAU 😭",
  "You are making the surveillance footage hilarious."
];

var TIER4_STANDARD = [
  "Checkpoint privileges revoked.",
  "Back to the checkpoint, legend.",
  "Your run has been professionally terminated.",
  "Respawning with slightly less dignity.",
  "Checkpoint tax successfully collected."
];

var TIER4_RAGE = [
  "BACK TO LEVEL 1. HOLD THAT.",
  "The run is gone. The clip is forever.",
  "RAGE MODE REMEMBERS NOTHING.",
  "Three lives. Zero excuses.",
  "Level 1 missed you.",
  "SYBAU AND RUN IT BACK 😭",
  "Achievement unlocked: Full Emotional Reset.",
  "The guards sent you back to orientation."
];

var CAUSE_MESSAGES = {
  GUARD: [
    "The guard clocked in and handled business.",
    "Stealth level: fluorescent vest.",
    "You walked into that cone with confidence.",
    "The patrol route was literally visible."
  ],
  CAMERA: [
    "Smile. You are on security footage.",
    "Bro lost to a rotating rectangle.",
    "The CCTV compilation is going crazy.",
    "Security footage submitted for comedy review."
  ],
  LASER: [
    "The bright red line was apparently subtle.",
    "Forbidden spaghetti wins again.",
    "Maybe avoid the glowing danger line.",
    "The laser did not chase you."
  ],
  BULLET: [
    "Cover was available, by the way.",
    "That aiming laser was a written warning.",
    "You watched the entire telegraph.",
    "Dodging has left the chat."
  ],
  TURRET: [
    "Lost an argument with office furniture.",
    "The stationary enemy outplayed you.",
    "It literally could not move.",
    "EMP button found unemployed."
  ],
  DRONE: [
    "The flying toaster won.",
    "Drone delivery: one defeat.",
    "Bro got audited by a quadcopter.",
    "The drone uploaded the clip."
  ],
  HACKING: [
    "Four symbols defeated you.",
    "Cybersecurity remains secure.",
    "Triangle. Circle. Square. It was right there.",
    "Hacking career postponed indefinitely."
  ],
  TIMEOUT: [
    "The timer did its job.",
    "Speed was not part of the strategy.",
    "The mission expired before the plan started.",
    "Bro treated the countdown as decoration."
  ],
  LOCKDOWN: [
    "Full lockdown. Full L.",
    "The alarm finished what you started.",
    "Security called backup on your whole career."
  ]
};

var CAUSE_TITLES = {
  GUARD: "GUARD CAPTURED YOU",
  CAMERA: "CAMERA SPOTTED YOU",
  LASER: "LASER TAGGED YOU",
  BULLET: "SHOT DOWN",
  TURRET: "TURRET ELIMINATED YOU",
  DRONE: "DRONE DOWNED YOU",
  HACKING: "HACK FAILED",
  TIMEOUT: "TIME EXPIRED",
  LOCKDOWN: "LOCKDOWN CAUGHT YOU"
};

var CAUSE_BADGES = {
  GUARD: "GUARD CAPTURE",
  CAMERA: "CAMERA SPOT",
  LASER: "LASER TRIP",
  BULLET: "HOSTILE FIRE",
  TURRET: "TURRET FIRE",
  DRONE: "DRONE STRIKE",
  HACKING: "HACK FAILURE",
  TIMEOUT: "TIME EXPIRED",
  LOCKDOWN: "LOCKDOWN"
};

var SPICY_BLOCKLIST = ["SYBAU", "SYBAU AND RUN IT BACK"];

function pickRandom(list, avoid) {
  if (!list || !list.length) return "";
  var pool = list.slice();
  if (avoid && avoid.length) {
    pool = pool.filter(function (msg) {
      for (var i = 0; i < avoid.length; i++) {
        if (avoid[i] === msg) return false;
      }
      return true;
    });
  }
  if (!pool.length) pool = list.slice();
  return pool[Math.floor(Math.random() * pool.length)];
}

function filterSpicy(list, streamerSafe) {
  if (!streamerSafe) return list;
  return list.filter(function (msg) {
    for (var i = 0; i < SPICY_BLOCKLIST.length; i++) {
      if (msg.indexOf(SPICY_BLOCKLIST[i]) !== -1) return false;
    }
    return true;
  });
}

function getTier(consecutiveDeaths, deathsOnLevel, isRunEnd) {
  if (isRunEnd) return 4;
  if (consecutiveDeaths >= 4 || deathsOnLevel >= 5) return 3;
  if (consecutiveDeaths >= 2 || deathsOnLevel >= 3) return 2;
  return 1;
}

NEON.getDeathTaunt = function (opts) {
  opts = opts || {};
  var cause = opts.cause || "GUARD";
  var consecutiveDeaths = opts.consecutiveDeaths || 0;
  var deathsOnLevel = opts.deathsOnLevel || 0;
  var gameMode = opts.gameMode || "standard";
  var streamerSafe = opts.streamerSafe !== false;
  var isRunEnd = !!opts.isRunEnd;

  var tier = getTier(consecutiveDeaths, deathsOnLevel, isRunEnd);
  var causePool = CAUSE_MESSAGES[cause] || CAUSE_MESSAGES.GUARD;
  var tierPool;

  if (tier === 4) {
    tierPool = gameMode === "rage" ? TIER4_RAGE : TIER4_STANDARD;
  } else if (tier === 3) {
    tierPool = TIER3;
  } else if (tier === 2) {
    tierPool = TIER2;
  } else {
    tierPool = TIER1;
  }

  tierPool = filterSpicy(tierPool, streamerSafe);
  causePool = filterSpicy(causePool, streamerSafe);

  var useCause = Math.random() < 0.45 && causePool.length;
  var message = useCause
    ? pickRandom(causePool, sessionRecent)
    : pickRandom(tierPool, sessionRecent);

  sessionRecent.push(message);
  if (sessionRecent.length > 5) sessionRecent.shift();

  return {
    title: CAUSE_TITLES[cause] || "AGENT DOWN",
    message: message,
    category: cause,
    intensity: tier
  };
};

NEON.getCheckpointLevel = function (currentLevel) {
  var lv = Math.max(1, currentLevel || 1);
  return Math.floor((lv - 1) / 5) * 5 + 1;
};

NEON.formatLevelNum = function (level) {
  var n = Math.max(1, level || 1);
  return n < 10 ? "0" + n : String(n);
};

NEON.getDeathOverlayCopy = function (opts) {
  opts = opts || {};
  var cause = opts.cause || "GUARD";
  var isRunEnd = !!opts.isRunEnd;
  var gameMode = opts.gameMode || "standard";
  var checkpointLevel = opts.checkpointLevel || 1;

  var causeBadge;
  var context;
  var buttonLabel;
  var hintDesktop;
  var hintMobile;

  if (isRunEnd) {
    if (gameMode === "rage") {
      causeBadge = "FULL RUN RESET";
      context = "RUN TERMINATED";
      buttonLabel = "RETURN TO LEVEL 1";
    } else {
      causeBadge = "CHECKPOINT LOST";
      context = "CHECKPOINT LOST";
      buttonLabel = "RETURN TO LEVEL " + NEON.formatLevelNum(checkpointLevel);
    }
    hintDesktop = "PRESS TO CONTINUE";
    hintMobile = "TAP TO CONTINUE";
  } else {
    causeBadge = CAUSE_BADGES[cause] || "AGENT DOWN";
    context = "YOU GOT CAUGHT";
    buttonLabel = "RESPAWN";
    hintDesktop = "PRESS CONTINUE TO RESPAWN";
    hintMobile = "TAP CONTINUE TO RESPAWN";
  }

  return {
    causeBadge: causeBadge,
    context: context,
    buttonLabel: buttonLabel,
    hintDesktop: hintDesktop,
    hintMobile: hintMobile,
    modeLabel: gameMode === "rage" ? "RAGE RUN ×2.5" : "STANDARD RUN"
  };
};

export { NEON };
export default NEON;
