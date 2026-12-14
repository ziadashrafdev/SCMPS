import { defineShader, transformColor, wgsl } from "shaders/std";

export const ParkingZone = defineShader({
  name: "Parking Zone",
  description:
    "A top-down parking lot with pulsing free spaces, fading cars, moving lane dashes, and a sweeping scan line.",
  animatedTime: { speed: "speed" },
  props: {
    backgroundColor: {
      default: "#f9fafb",
      transform: transformColor,
      ui: { type: "color", label: "Lot background", group: "Theme colors" },
    },
    surfaceColor: {
      default: "#ffffff",
      transform: transformColor,
      ui: { type: "color", label: "Slot surface", group: "Theme colors" },
    },
    laneColor: {
      default: "#f3f4f6",
      transform: transformColor,
      ui: { type: "color", label: "Drive lane", group: "Theme colors" },
    },
    lineColor: {
      default: "#6b7280",
      transform: transformColor,
      ui: { type: "color", label: "Markings", group: "Theme colors" },
    },
    accentColor: {
      default: "#3b82f6",
      transform: transformColor,
      ui: { type: "color", label: "Accent", group: "Theme colors" },
    },
    carColor: {
      default: "#333333",
      transform: transformColor,
      ui: { type: "color", label: "Cars", group: "Theme colors" },
    },
    speed: {
      default: 0.7,
      ui: {
        type: "range",
        min: 0,
        max: 2,
        step: 0.05,
        label: "Animation speed",
        group: "Motion",
      },
    },
    scanPeriod: {
      default: 6,
      ui: {
        type: "range",
        min: 3,
        max: 12,
        step: 0.5,
        label: "Scan interval",
        group: "Motion",
      },
    },
  },
  helpers: wgsl`
    fn roundedBox(p: vec2f, halfSize: vec2f, radius: f32) -> f32 {
      let q = abs(p) - halfSize + vec2f(radius);
      return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - radius;
    }

    fn lineAt(distance: f32, width: f32, feather: f32) -> f32 {
      return 1.0 - smoothstep(width - feather, width + feather, abs(distance));
    }
  `,
  paint: wgsl`
    let aa = 1.25 / viewport.y;
    let aaX = aa / aspect;
    let lotDistance = roundedBox(uv - vec2f(0.5), vec2f(0.445, 0.39), 0.025);
    let lotAlpha = 1.0 - smoothstep(-aa, aa, lotDistance);

    if (lotAlpha < 0.001) {
      return vec4f(0.0);
    }

    var color = mix(surfaceColor.rgb, backgroundColor.rgb, 0.25);
    let rim = lineAt(lotDistance, 0.0025, aa);
    color = mix(color, lineColor.rgb, rim * 0.9);

    let inLane = 1.0 - smoothstep(0.057 - aa, 0.057 + aa, abs(uv.y - 0.5));
    color = mix(color, laneColor.rgb, inLane * 0.9);

    let dashPhase = fract((uv.x - 0.075) * 11.0 - time * 0.16);
    let movingDash = 1.0 - smoothstep(0.23, 0.28, dashPhase);
    let laneCenter = lineAt(uv.y - 0.5, 0.0015, aa);
    color = mix(color, lineColor.rgb, inLane * laneCenter * movingDash * 0.9);

    let slotWidth = 0.105;
    let slotX = (uv.x - 0.08) / slotWidth;
    let column = floor(slotX);
    let localX = fract(slotX);
    let topRow = uv.y >= 0.14 && uv.y <= 0.41;
    let bottomRow = uv.y >= 0.59 && uv.y <= 0.86;
    let inSlots = column >= 0.0 && column < 8.0 && (topRow || bottomRow);

    if (inSlots) {
      let localY = select((uv.y - 0.59) / 0.27, (uv.y - 0.14) / 0.27, topRow);
      let slotNumber = column + select(8.0, 0.0, topRow);
      let leftEdge = lineAt(localX, 0.012, aaX / slotWidth);
      let rightEdge = lineAt(localX - 1.0, 0.012, aaX / slotWidth);
      let topEdge = lineAt(localY, 0.014, aa / 0.27);
      let bottomEdge = lineAt(localY - 1.0, 0.014, aa / 0.27);
      let slotLines = max(max(leftEdge, rightEdge), max(topEdge, bottomEdge));

      let isTaken =
        slotNumber == 1.0 ||
        slotNumber == 4.0 ||
        slotNumber == 6.0 ||
        slotNumber == 9.0 ||
        slotNumber == 12.0 ||
        slotNumber == 15.0;
      let pulse = 0.5 + 0.5 * sin(time * 1.15 + slotNumber * 1.7);
      let freeGlow = select(0.035 + pulse * 0.055, 0.0, isTaken);
      color = mix(color, accentColor.rgb, freeGlow);
      color = mix(color, lineColor.rgb, slotLines * 0.9);

      let carPoint = vec2f(localX - 0.5, localY - 0.5);
      let carDistance = roundedBox(carPoint, vec2f(0.25, 0.34), 0.065);
      let carShape = 1.0 - smoothstep(-aa / slotWidth, aa / slotWidth, carDistance);
      let carPhase = 0.5 + 0.5 * sin(time * 0.72 + slotNumber * 1.31);
      let carFade = smoothstep(0.06, 0.94, carPhase);
      let carAlpha = select(0.0, carShape * carFade, isTaken);
      color = mix(color, carColor.rgb, carAlpha);

      let frontWindow = roundedBox(
        carPoint - vec2f(0.0, -0.115),
        vec2f(0.16, 0.105),
        0.035
      );
      let rearWindow = roundedBox(
        carPoint - vec2f(0.0, 0.115),
        vec2f(0.16, 0.075),
        0.03
      );
      let windows =
        max(
          1.0 - smoothstep(-aa / slotWidth, aa / slotWidth, frontWindow),
          1.0 - smoothstep(-aa / slotWidth, aa / slotWidth, rearWindow)
        ) * carAlpha;
      color = mix(color, accentColor.rgb, windows * 0.82);
    }

    let scanPhase = fract(time / scanPeriod);
    let scanX = mix(0.075, 0.925, scanPhase);
    let scanGlow = exp(-abs(uv.x - scanX) / 0.006) * 0.42;
    color = mix(color, accentColor.rgb, scanGlow * lotAlpha);

    return vec4f(color, lotAlpha);
  `,
});
