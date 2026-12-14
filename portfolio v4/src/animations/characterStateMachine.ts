export type CharacterAnimState =
  | 'idle'
  | 'walking'
  | 'running'
  | 'sprinting'
  | 'jumping'
  | 'falling'
  | 'landing'
  | 'stopping'
  | 'waving'
  | 'pointing'
  | 'celebrating'
  | 'discovering'
  | 'interacting'
  | 'farewell';

export type CharacterExpression =
  | 'neutral'
  | 'happy'
  | 'curious'
  | 'surprised'
  | 'thinking'
  | 'excited'
  | 'focused';

export interface CharacterMachineState {
  current: CharacterAnimState;
  previous: CharacterAnimState;
  blend: number; // 0 -> 1 crossfade progress
  blendSpeed: number;
  stateTime: number;
  totalTime: number;
  blinkTimer: number;
  blinkAmount: number; // 0 open, 1 closed
  speed: number; // current world speed in units/sec
  prevSpeed: number;
  oneShotDuration: number; // >0 for timed reactions
  grounded: boolean;
  airY: number;
  velY: number;
  squashVel: number;
  squashOffset: number;
  scarfChain: [number, number, number, number];
  // Expression blending
  expression: CharacterExpression;
  expressionOverride: CharacterExpression | null;
  expressionOverrideTimer: number;
  browHeight: number;
  browTilt: number;
  browAsym: number;
  eyeWide: number;
  mouthSmile: number;
  mouthOpen: number;
  mouthOffsetX: number;
  cheekWarmth: number;
  // Idle personality glance cycle
  idleLookTimer: number;
  idleLookTargetYaw: number;
  idleLookCurrentYaw: number;
}

export interface CharacterPose {
  bodyBobY: number;
  bodyTiltX: number;
  bodyTiltZ: number;
  headYaw: number;
  headPitch: number;
  headRoll: number;
  leftArmX: number;
  leftArmZ: number;
  leftForearmX: number;
  rightArmX: number;
  rightArmZ: number;
  rightForearmX: number;
  leftLegX: number;
  leftKneeX: number;
  rightLegX: number;
  rightKneeX: number;
  scarfWave: number;
  scarfAngles: [number, number, number, number];
  packBounceY: number;
  packPitch: number;
  airY: number;
  squashScaleX: number;
  squashScaleY: number;
  breathScale: number;
  eyeScaleY: number;
  // Facial expression targets (smoothly blended)
  expression: CharacterExpression;
  browHeight: number;
  browTilt: number;
  browAsym: number;
  eyeWide: number;
  mouthSmile: number;
  mouthOpen: number;
  mouthOffsetX: number;
  cheekWarmth: number;
}

interface ExpressionTargets {
  browHeight: number;
  browTilt: number;
  browAsym: number;
  eyeWide: number;
  mouthSmile: number;
  mouthOpen: number;
  mouthOffsetX: number;
  cheekWarmth: number;
}

const EXPRESSION_PRESETS: Record<CharacterExpression, ExpressionTargets> = {
  neutral: {
    browHeight: 0.0,
    browTilt: 0.04,
    browAsym: 0.0,
    eyeWide: 1.0,
    mouthSmile: 0.35,
    mouthOpen: 0.0,
    mouthOffsetX: 0.0,
    cheekWarmth: 0.95,
  },
  happy: {
    browHeight: 0.012,
    browTilt: 0.14,
    browAsym: 0.0,
    eyeWide: 0.92,
    mouthSmile: 0.82,
    mouthOpen: 0.12,
    mouthOffsetX: 0.0,
    cheekWarmth: 1.18,
  },
  curious: {
    browHeight: 0.016,
    browTilt: 0.1,
    browAsym: 0.014,
    eyeWide: 1.08,
    mouthSmile: 0.28,
    mouthOpen: 0.24,
    mouthOffsetX: 0.004,
    cheekWarmth: 1.0,
  },
  surprised: {
    browHeight: 0.026,
    browTilt: 0.16,
    browAsym: 0.0,
    eyeWide: 1.16,
    mouthSmile: 0.05,
    mouthOpen: 0.82,
    mouthOffsetX: 0.0,
    cheekWarmth: 1.1,
  },
  thinking: {
    browHeight: -0.004,
    browTilt: -0.06,
    browAsym: -0.016,
    eyeWide: 0.94,
    mouthSmile: 0.14,
    mouthOpen: 0.0,
    mouthOffsetX: 0.014,
    cheekWarmth: 0.9,
  },
  excited: {
    browHeight: 0.02,
    browTilt: 0.18,
    browAsym: 0.0,
    eyeWide: 1.06,
    mouthSmile: 1.0,
    mouthOpen: 0.56,
    mouthOffsetX: 0.0,
    cheekWarmth: 1.32,
  },
  focused: {
    browHeight: -0.012,
    browTilt: -0.2,
    browAsym: 0.0,
    eyeWide: 0.9,
    mouthSmile: 0.08,
    mouthOpen: 0.0,
    mouthOffsetX: 0.0,
    cheekWarmth: 0.95,
  },
};

const ONE_SHOT_DURATIONS: Partial<Record<CharacterAnimState, number>> = {
  waving: 1.85,
  celebrating: 1.45,
  farewell: 2.15,
  pointing: 2.2,
  discovering: 1.35,
  interacting: 0.95,
  landing: 0.22,
  stopping: 0.24,
};

export function createCharacterMachine(): CharacterMachineState {
  const base = EXPRESSION_PRESETS.neutral;
  return {
    current: 'idle',
    previous: 'idle',
    blend: 1,
    blendSpeed: 6.5,
    stateTime: 0,
    totalTime: 0,
    blinkTimer: 2.4,
    blinkAmount: 0,
    speed: 0,
    prevSpeed: 0,
    oneShotDuration: 0,
    grounded: true,
    airY: 0,
    velY: 0,
    squashVel: 0,
    squashOffset: 0,
    scarfChain: [0, 0, 0, 0],
    expression: 'neutral',
    expressionOverride: null,
    expressionOverrideTimer: 0,
    browHeight: base.browHeight,
    browTilt: base.browTilt,
    browAsym: base.browAsym,
    eyeWide: base.eyeWide,
    mouthSmile: base.mouthSmile,
    mouthOpen: base.mouthOpen,
    mouthOffsetX: base.mouthOffsetX,
    cheekWarmth: base.cheekWarmth,
    idleLookTimer: 4.5,
    idleLookTargetYaw: 0,
    idleLookCurrentYaw: 0,
  };
}

export function transitionCharacterState(
  machine: CharacterMachineState,
  next: CharacterAnimState,
  forceRestart = false
): void {
  if (machine.current === next && !forceRestart) {
    return;
  }
  machine.previous = machine.current;
  machine.current = next;
  machine.blend = 0;
  machine.stateTime = 0;
  machine.oneShotDuration = ONE_SHOT_DURATIONS[next] ?? 0;

  // Snappier blend for jumps/landings, silkier blend for idle & gestures
  if (next === 'jumping' || next === 'landing' || next === 'falling') {
    machine.blendSpeed = 10.5;
  } else if (next === 'stopping' || next === 'interacting') {
    machine.blendSpeed = 8.2;
  } else {
    machine.blendSpeed = 6.2;
  }
}

export function setCharacterExpressionOverride(
  machine: CharacterMachineState,
  expression: CharacterExpression,
  durationSec = 1.6
): void {
  machine.expressionOverride = expression;
  machine.expressionOverrideTimer = Math.max(0.2, durationSec);
}

export function triggerCharacterJump(
  machine: CharacterMachineState,
  impulse = 8.4
): boolean {
  if (!machine.grounded) return false;
  machine.grounded = false;
  machine.velY = impulse;
  machine.squashOffset = 0.14; // subtle energetic launch stretch
  machine.squashVel = 0.45;
  transitionCharacterState(machine, 'jumping', true);
  return true;
}

function resolveAutoExpression(
  machine: CharacterMachineState,
  nearInteractable: boolean
): CharacterExpression {
  if (machine.expressionOverride && machine.expressionOverrideTimer > 0) {
    return machine.expressionOverride;
  }

  switch (machine.current) {
    case 'celebrating':
      return 'excited';
    case 'waving':
    case 'farewell':
      return 'happy';
    case 'discovering':
      return 'surprised';
    case 'interacting':
    case 'pointing':
      return 'curious';
    case 'sprinting':
      return 'focused';
    case 'jumping':
      return 'excited';
    case 'falling':
      return 'surprised';
    case 'landing':
      return 'focused';
    case 'running':
      return 'happy';
    case 'idle':
      if (nearInteractable) return 'curious';
      if (Math.abs(machine.idleLookTargetYaw) > 0.14) return 'thinking';
      return 'neutral';
    default:
      return nearInteractable ? 'curious' : 'neutral';
  }
}

export function stepCharacterMachine(
  machine: CharacterMachineState,
  dt: number,
  speed: number,
  reducedMotion = false,
  turnRate = 0,
  nearInteractable = false
): CharacterPose {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  machine.totalTime += safeDt;
  machine.stateTime += safeDt;
  machine.prevSpeed = machine.speed;
  machine.speed = speed;

  if (machine.expressionOverrideTimer > 0) {
    machine.expressionOverrideTimer = Math.max(0, machine.expressionOverrideTimer - safeDt);
    if (machine.expressionOverrideTimer <= 0) {
      machine.expressionOverride = null;
    }
  }

  // Vertical jump, fall, and critically damped landing simulation (no unrealistic bouncing)
  if (!machine.grounded) {
    machine.velY -= 22.8 * safeDt;
    machine.airY += machine.velY * safeDt;

    if (machine.velY < -1.2 && machine.current === 'jumping') {
      transitionCharacterState(machine, 'falling');
    }

    if (machine.airY <= 0) {
      machine.airY = 0;
      machine.velY = 0;
      machine.grounded = true;
      // Controlled landing compression without rubbery multi-bounce
      machine.squashOffset = -0.17;
      machine.squashVel = -0.35;
      if (speed > 7.8) {
        transitionCharacterState(machine, 'sprinting');
      } else if (speed > 4.6) {
        transitionCharacterState(machine, 'running');
      } else if (speed > 0.35) {
        transitionCharacterState(machine, 'walking');
      } else {
        transitionCharacterState(machine, 'landing', true);
      }
    }
  }

  // Critically damped harmonic spring for crisp squash-and-stretch recovery (zero rubbery oscillation)
  const springK = 150;
  const springDamp = 24.5;
  const accel = -springK * machine.squashOffset - springDamp * machine.squashVel;
  machine.squashVel += accel * safeDt;
  machine.squashOffset += machine.squashVel * safeDt;

  // Automatic locomotion transitions when grounded
  const isLocomotion =
    machine.current === 'idle' ||
    machine.current === 'walking' ||
    machine.current === 'running' ||
    machine.current === 'sprinting' ||
    machine.current === 'stopping' ||
    machine.current === 'landing';

  if (machine.grounded) {
    if (speed > 7.8) {
      if (machine.current !== 'sprinting') {
        transitionCharacterState(machine, 'sprinting');
      }
    } else if (speed > 4.6) {
      if (machine.current !== 'running') {
        transitionCharacterState(machine, 'running');
      }
    } else if (speed > 0.35) {
      if (machine.current !== 'walking') {
        transitionCharacterState(machine, 'walking');
      }
    } else if (
      (machine.current === 'running' || machine.current === 'sprinting') &&
      machine.prevSpeed > 4.2
    ) {
      transitionCharacterState(machine, 'stopping', true);
    } else if (
      (machine.current === 'stopping' || machine.current === 'landing') &&
      machine.stateTime >= machine.oneShotDuration
    ) {
      transitionCharacterState(machine, 'idle');
    } else if (
      isLocomotion &&
      machine.current !== 'idle' &&
      machine.current !== 'stopping' &&
      machine.current !== 'landing'
    ) {
      transitionCharacterState(machine, 'idle');
    } else if (
      !isLocomotion &&
      machine.oneShotDuration > 0 &&
      machine.stateTime >= machine.oneShotDuration
    ) {
      transitionCharacterState(machine, 'idle');
    }
  }

  // Smooth state crossfade
  if (machine.blend < 1) {
    machine.blend = Math.min(1, machine.blend + safeDt * machine.blendSpeed);
  }

  // Subtle idle personality: occasional curious look-around when standing still
  if (machine.current === 'idle' && !nearInteractable) {
    machine.idleLookTimer -= safeDt;
    if (machine.idleLookTimer <= 0) {
      if (Math.abs(machine.idleLookTargetYaw) > 0.05) {
        machine.idleLookTargetYaw = 0;
        machine.idleLookTimer = 4.2 + (Math.sin(machine.totalTime * 1.9) * 0.5 + 0.5) * 3.2;
      } else {
        const dir = Math.sin(machine.totalTime * 2.7) >= 0 ? 1 : -1;
        machine.idleLookTargetYaw = dir * (0.28 + (Math.cos(machine.totalTime * 1.3) * 0.5 + 0.5) * 0.14);
        machine.idleLookTimer = 1.9 + (Math.sin(machine.totalTime * 3.1) * 0.5 + 0.5) * 1.2;
      }
    }
  } else {
    machine.idleLookTargetYaw = 0;
  }
  const idleLookFollow = 1 - Math.exp(-4.5 * safeDt);
  machine.idleLookCurrentYaw = lerp(machine.idleLookCurrentYaw, machine.idleLookTargetYaw, idleLookFollow);

  // Natural eye blink cycle
  machine.blinkTimer -= safeDt;
  if (machine.blinkTimer <= 0) {
    machine.blinkTimer = 3.0 + (Math.sin(machine.totalTime * 1.7) * 0.5 + 0.5) * 2.6;
  }
  if (machine.blinkTimer < 0.14) {
    const p = machine.blinkTimer / 0.14;
    machine.blinkAmount = Math.sin(p * Math.PI);
  } else {
    machine.blinkAmount = 0;
  }

  // Smooth expression blending across all 7 natural expressions
  const targetExpr = resolveAutoExpression(machine, nearInteractable);
  machine.expression = targetExpr;
  const preset = EXPRESSION_PRESETS[targetExpr];
  const exprAlpha = 1 - Math.exp(-8.5 * safeDt);
  machine.browHeight = lerp(machine.browHeight, preset.browHeight, exprAlpha);
  machine.browTilt = lerp(machine.browTilt, preset.browTilt, exprAlpha);
  machine.browAsym = lerp(machine.browAsym, preset.browAsym, exprAlpha);
  machine.eyeWide = lerp(machine.eyeWide, preset.eyeWide, exprAlpha);
  machine.mouthSmile = lerp(machine.mouthSmile, preset.mouthSmile, exprAlpha);
  machine.mouthOpen = lerp(machine.mouthOpen, preset.mouthOpen, exprAlpha);
  machine.mouthOffsetX = lerp(machine.mouthOffsetX, preset.mouthOffsetX, exprAlpha);
  machine.cheekWarmth = lerp(machine.cheekWarmth, preset.cheekWarmth, exprAlpha);

  // Multi-segment trailing scarf physics
  const windLift = Math.min(0.75, speed * 0.088) + (machine.grounded ? 0 : 0.28);
  const target0 = windLift + Math.sin(machine.totalTime * (4.2 + speed * 0.85)) * 0.15;
  const follow = 1 - Math.exp(-12 * safeDt);
  machine.scarfChain[0] = lerp(machine.scarfChain[0], target0, follow);
  for (let i = 1; i < 4; i++) {
    const lag = Math.sin(machine.totalTime * (5.2 + speed) - i * 0.85) * 0.13;
    machine.scarfChain[i] = lerp(
      machine.scarfChain[i],
      machine.scarfChain[i - 1] * 0.92 + lag,
      follow * 0.88
    );
  }

  if (reducedMotion) {
    return {
      bodyBobY: 0,
      bodyTiltX: 0,
      bodyTiltZ: 0,
      headYaw: 0,
      headPitch: 0,
      headRoll: 0,
      leftArmX: 0,
      leftArmZ: 0.18,
      leftForearmX: 0,
      rightArmX: machine.current === 'waving' || machine.current === 'farewell' ? -1.4 : 0,
      rightArmZ: -0.18,
      rightForearmX: 0,
      leftLegX: 0,
      leftKneeX: 0,
      rightLegX: 0,
      rightKneeX: 0,
      scarfWave: 0,
      scarfAngles: [0, 0, 0, 0],
      packBounceY: 0,
      packPitch: 0,
      airY: machine.airY,
      squashScaleX: 1,
      squashScaleY: 1,
      breathScale: 1,
      eyeScaleY: 1,
      expression: machine.expression,
      browHeight: machine.browHeight,
      browTilt: machine.browTilt,
      browAsym: machine.browAsym,
      eyeWide: machine.eyeWide,
      mouthSmile: machine.mouthSmile,
      mouthOpen: machine.mouthOpen,
      mouthOffsetX: machine.mouthOffsetX,
      cheekWarmth: machine.cheekWarmth,
    };
  }

  const prevPose = evaluateStatePose(
    machine.previous,
    machine.totalTime,
    machine.stateTime,
    speed,
    machine.velY,
    machine.idleLookCurrentYaw
  );
  const currPose = evaluateStatePose(
    machine.current,
    machine.totalTime,
    machine.stateTime,
    speed,
    machine.velY,
    machine.idleLookCurrentYaw
  );
  const t = smoothstep01(machine.blend);
  const bankTilt = Math.max(-0.22, Math.min(0.22, -turnRate * 0.11));

  const squashY = Math.max(0.8, Math.min(1.18, 1 + machine.squashOffset));
  const squashX = 1 / Math.sqrt(squashY);

  return {
    bodyBobY: lerp(prevPose.bodyBobY, currPose.bodyBobY, t),
    bodyTiltX: lerp(prevPose.bodyTiltX, currPose.bodyTiltX, t),
    bodyTiltZ: lerp(prevPose.bodyTiltZ, currPose.bodyTiltZ, t) + bankTilt,
    headYaw: lerp(prevPose.headYaw, currPose.headYaw, t),
    headPitch: lerp(prevPose.headPitch, currPose.headPitch, t),
    headRoll: lerp(prevPose.headRoll, currPose.headRoll, t) + bankTilt * 0.42,
    leftArmX: lerp(prevPose.leftArmX, currPose.leftArmX, t),
    leftArmZ: lerp(prevPose.leftArmZ, currPose.leftArmZ, t),
    leftForearmX: lerp(prevPose.leftForearmX, currPose.leftForearmX, t),
    rightArmX: lerp(prevPose.rightArmX, currPose.rightArmX, t),
    rightArmZ: lerp(prevPose.rightArmZ, currPose.rightArmZ, t),
    rightForearmX: lerp(prevPose.rightForearmX, currPose.rightForearmX, t),
    leftLegX: lerp(prevPose.leftLegX, currPose.leftLegX, t),
    leftKneeX: lerp(prevPose.leftKneeX, currPose.leftKneeX, t),
    rightLegX: lerp(prevPose.rightLegX, currPose.rightLegX, t),
    rightKneeX: lerp(prevPose.rightKneeX, currPose.rightKneeX, t),
    scarfWave: lerp(prevPose.scarfWave, currPose.scarfWave, t),
    scarfAngles: [
      machine.scarfChain[0],
      machine.scarfChain[1],
      machine.scarfChain[2],
      machine.scarfChain[3],
    ],
    packBounceY: lerp(prevPose.packBounceY, currPose.packBounceY, t),
    packPitch: lerp(prevPose.packPitch, currPose.packPitch, t),
    airY: machine.airY,
    squashScaleX: squashX,
    squashScaleY: squashY,
    breathScale: lerp(prevPose.breathScale, currPose.breathScale, t),
    eyeScaleY: Math.max(0.06, (1 - machine.blinkAmount * 0.94) * machine.eyeWide),
    expression: machine.expression,
    browHeight: machine.browHeight,
    browTilt: machine.browTilt,
    browAsym: machine.browAsym,
    eyeWide: machine.eyeWide,
    mouthSmile: machine.mouthSmile,
    mouthOpen: machine.mouthOpen,
    mouthOffsetX: machine.mouthOffsetX,
    cheekWarmth: machine.cheekWarmth,
  };
}

interface RawPose {
  bodyBobY: number;
  bodyTiltX: number;
  bodyTiltZ: number;
  headYaw: number;
  headPitch: number;
  headRoll: number;
  leftArmX: number;
  leftArmZ: number;
  leftForearmX: number;
  rightArmX: number;
  rightArmZ: number;
  rightForearmX: number;
  leftLegX: number;
  leftKneeX: number;
  rightLegX: number;
  rightKneeX: number;
  scarfWave: number;
  packBounceY: number;
  packPitch: number;
  breathScale: number;
}

function evaluateStatePose(
  state: CharacterAnimState,
  totalTime: number,
  stateTime: number,
  speed: number,
  velY: number,
  idleLookYaw: number
): RawPose {
  const breath = Math.sin(totalTime * 2.2);

  switch (state) {
    case 'jumping': {
      return {
        bodyBobY: 0,
        bodyTiltX: -0.09,
        bodyTiltZ: 0,
        headYaw: 0,
        headPitch: -0.14,
        headRoll: 0,
        leftArmX: -1.78,
        leftArmZ: 0.44,
        leftForearmX: -0.42,
        rightArmX: -1.62,
        rightArmZ: -0.44,
        rightForearmX: -0.42,
        leftLegX: -0.5,
        leftKneeX: 0.92,
        rightLegX: 0.36,
        rightKneeX: 0.44,
        scarfWave: 0.65,
        packBounceY: -0.045,
        packPitch: -0.2,
        breathScale: 1.02,
      };
    }

    case 'falling': {
      const sway = Math.sin(totalTime * 7.5) * 0.08;
      return {
        bodyBobY: 0,
        bodyTiltX: 0.12,
        bodyTiltZ: sway * 0.4,
        headYaw: 0,
        headPitch: 0.14,
        headRoll: 0,
        leftArmX: -1.12,
        leftArmZ: 0.58 + sway,
        leftForearmX: -0.35,
        rightArmX: -1.04,
        rightArmZ: -0.58 - sway,
        rightForearmX: -0.35,
        leftLegX: 0.22,
        leftKneeX: 0.34,
        rightLegX: -0.24,
        rightKneeX: 0.68,
        scarfWave: 0.72 + Math.min(0.2, Math.abs(velY) * 0.02),
        packBounceY: 0.075,
        packPitch: 0.24,
        breathScale: 1,
      };
    }

    case 'landing': {
      const p = Math.min(1, stateTime / 0.22);
      const dip = Math.sin((1 - p) * Math.PI * 0.5);
      return {
        bodyBobY: -0.09 * dip,
        bodyTiltX: 0.14 * dip,
        bodyTiltZ: 0,
        headYaw: 0,
        headPitch: 0.08 * dip,
        headRoll: 0,
        leftArmX: 0.28 * dip,
        leftArmZ: 0.28 + 0.18 * dip,
        leftForearmX: -0.32 * dip - 0.12,
        rightArmX: 0.28 * dip,
        rightArmZ: -0.28 - 0.18 * dip,
        rightForearmX: -0.32 * dip - 0.12,
        leftLegX: -0.32 * dip,
        leftKneeX: 0.62 * dip,
        rightLegX: -0.28 * dip,
        rightKneeX: 0.58 * dip,
        scarfWave: 0.2 * dip,
        packBounceY: -0.04 * dip,
        packPitch: 0.14 * dip,
        breathScale: 1.02,
      };
    }

    case 'stopping': {
      const p = Math.min(1, stateTime / 0.24);
      const brace = Math.sin((1 - p) * Math.PI * 0.5);
      return {
        bodyBobY: -0.04 * brace,
        bodyTiltX: -0.08 * brace,
        bodyTiltZ: 0.04 * brace,
        headYaw: 0,
        headPitch: 0.04 * brace,
        headRoll: -0.03 * brace,
        leftArmX: 0.42 * brace,
        leftArmZ: 0.24 + 0.14 * brace,
        leftForearmX: -0.45 * brace - 0.14,
        rightArmX: -0.35 * brace,
        rightArmZ: -0.24 - 0.14 * brace,
        rightForearmX: -0.45 * brace - 0.14,
        leftLegX: -0.32 * brace,
        leftKneeX: 0.26 * brace,
        rightLegX: 0.28 * brace,
        rightKneeX: 0.34 * brace,
        scarfWave: 0.32 * brace,
        packBounceY: 0.035 * brace,
        packPitch: -0.14 * brace,
        breathScale: 1.015,
      };
    }

    case 'walking': {
      const stride = Math.min(1, Math.max(0.42, speed / 3.5));
      const freq = 6.8 + stride * 1.4;
      const phase = totalTime * freq;
      const sinP = Math.sin(phase);
      const cosP = Math.cos(phase);
      return {
        bodyBobY: Math.abs(sinP) * 0.085 * stride,
        bodyTiltX: 0.085 * stride,
        bodyTiltZ: sinP * 0.04 * stride,
        headYaw: Math.sin(phase * 0.5) * 0.055,
        headPitch: -0.03,
        headRoll: -sinP * 0.03,
        leftArmX: -sinP * 0.66 * stride,
        leftArmZ: 0.19,
        leftForearmX: Math.max(0, -cosP) * -0.44 * stride - 0.14,
        rightArmX: sinP * 0.66 * stride,
        rightArmZ: -0.19,
        rightForearmX: Math.max(0, cosP) * -0.44 * stride - 0.14,
        leftLegX: sinP * 0.72 * stride,
        leftKneeX: Math.max(0, -cosP) * 0.7 * stride,
        rightLegX: -sinP * 0.72 * stride,
        rightKneeX: Math.max(0, cosP) * 0.7 * stride,
        scarfWave: Math.sin(totalTime * 8.5) * 0.25 + 0.22,
        packBounceY: Math.abs(Math.sin(phase - 0.55)) * 0.065 * stride,
        packPitch: Math.sin(phase - 0.55) * 0.11 * stride,
        breathScale: 1 + breath * 0.015,
      };
    }

    case 'running': {
      const freq = 11.2;
      const phase = totalTime * freq;
      const sinP = Math.sin(phase);
      const cosP = Math.cos(phase);
      return {
        bodyBobY: Math.abs(sinP) * 0.14,
        bodyTiltX: 0.2,
        bodyTiltZ: sinP * 0.058,
        headYaw: 0,
        headPitch: -0.1,
        headRoll: -sinP * 0.04,
        leftArmX: -sinP * 1.06,
        leftArmZ: 0.24,
        leftForearmX: -0.76 - Math.max(0, -sinP) * 0.34,
        rightArmX: sinP * 1.06,
        rightArmZ: -0.24,
        rightForearmX: -0.76 - Math.max(0, sinP) * 0.34,
        leftLegX: sinP * 1.02,
        leftKneeX: Math.max(0, -cosP) * 1.08,
        rightLegX: -sinP * 1.02,
        rightKneeX: Math.max(0, cosP) * 1.08,
        scarfWave: Math.sin(totalTime * 13) * 0.34 + 0.48,
        packBounceY: Math.abs(Math.sin(phase - 0.65)) * 0.11,
        packPitch: Math.sin(phase - 0.65) * 0.18,
        breathScale: 1 + breath * 0.02,
      };
    }

    case 'sprinting': {
      const freq = 13.6;
      const phase = totalTime * freq;
      const sinP = Math.sin(phase);
      const cosP = Math.cos(phase);
      return {
        bodyBobY: Math.abs(sinP) * 0.165,
        bodyTiltX: 0.29,
        bodyTiltZ: sinP * 0.068,
        headYaw: 0,
        headPitch: -0.18,
        headRoll: -sinP * 0.045,
        leftArmX: -sinP * 1.24,
        leftArmZ: 0.28,
        leftForearmX: -0.96 - Math.max(0, -sinP) * 0.35,
        rightArmX: sinP * 1.24,
        rightArmZ: -0.28,
        rightForearmX: -0.96 - Math.max(0, sinP) * 0.35,
        leftLegX: sinP * 1.18,
        leftKneeX: Math.max(0, -cosP) * 1.25,
        rightLegX: -sinP * 1.18,
        rightKneeX: Math.max(0, cosP) * 1.25,
        scarfWave: Math.sin(totalTime * 16) * 0.38 + 0.65,
        packBounceY: Math.abs(Math.sin(phase - 0.6)) * 0.13,
        packPitch: Math.sin(phase - 0.6) * 0.24,
        breathScale: 1 + breath * 0.024,
      };
    }

    case 'discovering': {
      const p = Math.min(1, stateTime / 1.35);
      const arc = Math.sin(p * Math.PI);
      return {
        bodyBobY: arc * 0.055,
        bodyTiltX: 0.1 * arc,
        bodyTiltZ: -0.05 * arc,
        headYaw: Math.sin(stateTime * 2.8) * 0.14,
        headPitch: -0.12 * arc,
        headRoll: 0.13 * arc,
        leftArmX: -0.52 * arc,
        leftArmZ: 0.28 + 0.18 * arc,
        leftForearmX: -0.55 * arc - 0.16,
        rightArmX: -0.82 * arc,
        rightArmZ: -0.32 - 0.16 * arc,
        rightForearmX: -0.48 * arc - 0.14,
        leftLegX: 0.08 * arc,
        leftKneeX: 0.1 * arc,
        rightLegX: -0.08 * arc,
        rightKneeX: 0.05 * arc,
        scarfWave: 0.22 + arc * 0.18,
        packBounceY: arc * 0.025,
        packPitch: -0.06 * arc,
        breathScale: 1.025,
      };
    }

    case 'interacting': {
      const p = Math.min(1, stateTime / 0.95);
      const reach = Math.sin(p * Math.PI);
      return {
        bodyBobY: -0.02 * reach,
        bodyTiltX: 0.12 * reach,
        bodyTiltZ: -0.05 * reach,
        headYaw: -0.08 * reach,
        headPitch: 0.06 * reach,
        headRoll: 0.06 * reach,
        leftArmX: 0.14 * reach,
        leftArmZ: 0.22,
        leftForearmX: -0.28,
        rightArmX: -1.28 * reach,
        rightArmZ: -0.22,
        rightForearmX: -0.32 * reach - 0.15,
        leftLegX: 0.08 * reach,
        leftKneeX: 0.12 * reach,
        rightLegX: -0.08 * reach,
        rightKneeX: 0.06 * reach,
        scarfWave: 0.12 + reach * 0.1,
        packBounceY: 0,
        packPitch: 0.05 * reach,
        breathScale: 1.015,
      };
    }

    case 'waving':
    case 'farewell': {
      const waveFreq = state === 'farewell' ? 7.2 : 9.8;
      const waveSwing = Math.sin(stateTime * waveFreq) * 0.34;
      return {
        bodyBobY: Math.abs(Math.sin(stateTime * 3.8)) * 0.042,
        bodyTiltX: -0.03,
        bodyTiltZ: -0.06,
        headYaw: Math.sin(stateTime * 2.2) * 0.12,
        headPitch: -0.06,
        headRoll: 0.12,
        leftArmX: 0.08,
        leftArmZ: 0.22,
        leftForearmX: -0.2,
        rightArmX: -2.42,
        rightArmZ: -0.38 + waveSwing,
        rightForearmX: -0.35 + waveSwing * 0.42,
        leftLegX: 0,
        leftKneeX: 0,
        rightLegX: 0,
        rightKneeX: 0,
        scarfWave: Math.sin(totalTime * 4) * 0.14,
        packBounceY: 0,
        packPitch: 0,
        breathScale: 1 + breath * 0.02,
      };
    }

    case 'pointing': {
      return {
        bodyBobY: breath * 0.015,
        bodyTiltX: 0.05,
        bodyTiltZ: -0.04,
        headYaw: -0.22,
        headPitch: -0.04,
        headRoll: 0.04,
        leftArmX: 0.12,
        leftArmZ: 0.2,
        leftForearmX: -0.25,
        rightArmX: -1.45,
        rightArmZ: -0.24,
        rightForearmX: -0.1,
        leftLegX: 0.06,
        leftKneeX: 0.05,
        rightLegX: -0.06,
        rightKneeX: 0,
        scarfWave: Math.sin(totalTime * 3.2) * 0.1,
        packBounceY: 0,
        packPitch: 0,
        breathScale: 1 + breath * 0.015,
      };
    }

    case 'celebrating': {
      const hopPhase = Math.min(1, stateTime / 0.72);
      const hop = Math.sin(hopPhase * Math.PI) * 0.34;
      const cheer = Math.sin(stateTime * 11) * 0.2;
      return {
        bodyBobY: Math.max(0, hop),
        bodyTiltX: -0.06,
        bodyTiltZ: Math.sin(stateTime * 7) * 0.07,
        headYaw: 0,
        headPitch: -0.14,
        headRoll: Math.sin(stateTime * 7) * 0.08,
        leftArmX: -2.52,
        leftArmZ: 0.42 + cheer,
        leftForearmX: -0.28,
        rightArmX: -2.52,
        rightArmZ: -0.42 - cheer,
        rightForearmX: -0.28,
        leftLegX: hop > 0.05 ? 0.24 : 0,
        leftKneeX: hop > 0.05 ? 0.52 : 0,
        rightLegX: hop > 0.05 ? -0.2 : 0,
        rightKneeX: hop > 0.05 ? 0.44 : 0,
        scarfWave: 0.35 + Math.sin(stateTime * 12) * 0.2,
        packBounceY: Math.max(0, hop * 0.22),
        packPitch: -0.15,
        breathScale: 1.03,
      };
    }

    case 'idle':
    default: {
      const subtleWeight = Math.sin(totalTime * 0.85);
      return {
        bodyBobY: breath * 0.016,
        bodyTiltX: 0,
        bodyTiltZ: subtleWeight * 0.014,
        headYaw: idleLookYaw,
        headPitch: Math.sin(totalTime * 1.1) * 0.035,
        headRoll: idleLookYaw * 0.22,
        leftArmX: breath * 0.035,
        leftArmZ: 0.19,
        leftForearmX: -0.18,
        rightArmX: -breath * 0.035,
        rightArmZ: -0.19,
        rightForearmX: -0.18,
        leftLegX: 0,
        leftKneeX: 0,
        rightLegX: 0,
        rightKneeX: 0,
        scarfWave: Math.sin(totalTime * 2.6) * 0.12 + 0.06,
        packBounceY: breath * 0.008,
        packPitch: 0,
        breathScale: 1 + breath * 0.018,
      };
    }
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep01(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}
