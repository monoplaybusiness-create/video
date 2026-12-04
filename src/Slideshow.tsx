import React from "react";
import {
  AbsoluteFill,
  Easing,
  Html5Audio,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CAPTIONS } from "./captions";
import { TIMELINE, TOTAL_FRAMES } from "./timeline";

export type Variant = "calm" | "energetic" | "storybook";

export type SlideshowProps = {
  variant: Variant;
  showCaptions: boolean;
};

type Tr =
  | "fade"
  | "blur"
  | "zoomFade"
  | "dipWhite"
  | "pushLeft"
  | "pushRight"
  | "pushUp"
  | "zoomPunch"
  | "whip"
  | "cardSwap"
  | "cardFlip"
  | "cardDrop";

const CONFIG: Record<
  Variant,
  { maxT: number; transitions: Tr[]; ease: (t: number) => number }
> = {
  calm: {
    maxT: 18,
    transitions: ["fade", "blur", "zoomFade", "fade", "dipWhite", "blur"],
    ease: Easing.inOut(Easing.sin),
  },
  energetic: {
    maxT: 10,
    transitions: ["pushLeft", "zoomPunch", "pushUp", "whip", "pushRight", "zoomPunch"],
    ease: Easing.bezier(0.7, 0, 0.3, 1),
  },
  storybook: {
    maxT: 20,
    transitions: ["cardSwap", "cardFlip", "cardDrop"],
    ease: Easing.inOut(Easing.cubic),
  },
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Styles applied to the incoming (p = enter progress) and outgoing (q = exit progress) shot. */
const enterStyle = (tr: Tr, p: number): React.CSSProperties => {
  if (p >= 1) return {};
  const inv = 1 - p;
  switch (tr) {
    case "fade":
      return { opacity: p };
    case "blur":
      return { opacity: p, filter: `blur(${inv * 16}px)` };
    case "zoomFade":
      return { opacity: p, transform: `scale(${1.12 - 0.12 * p})` };
    case "dipWhite":
      return { opacity: p < 0.5 ? 0 : (p - 0.5) * 2 };
    case "pushLeft":
      return { transform: `translateX(${inv * 100}%)` };
    case "pushRight":
      return { transform: `translateX(${-inv * 100}%)` };
    case "pushUp":
      return { transform: `translateY(${inv * 100}%)` };
    case "zoomPunch":
      return { opacity: p, transform: `scale(${1.35 - 0.35 * p})` };
    case "whip":
      return {
        transform: `translateX(${inv * 100}%)`,
        filter: `blur(${Math.sin(p * Math.PI) * 18}px)`,
      };
    case "cardSwap":
      return { transform: `translateX(${inv * 120}%) rotate(${inv * 10}deg)` };
    case "cardFlip":
      return p < 0.5
        ? { opacity: 0 }
        : { transform: `perspective(1800px) rotateY(${-(1 - (p - 0.5) * 2) * 90}deg)` };
    case "cardDrop":
      return { transform: `translateY(${-inv * 120}%) rotate(${-inv * 6}deg)` };
  }
};

const exitStyle = (tr: Tr, q: number): React.CSSProperties => {
  if (q <= 0) return {};
  switch (tr) {
    case "zoomFade":
      return { transform: `scale(${1 + 0.08 * q})` };
    case "dipWhite":
      return {};
    case "pushLeft":
    case "whip":
      return {
        transform: `translateX(${-q * 100}%)`,
        filter: tr === "whip" ? `blur(${Math.sin(q * Math.PI) * 18}px)` : undefined,
      };
    case "pushRight":
      return { transform: `translateX(${q * 100}%)` };
    case "pushUp":
      return { transform: `translateY(${-q * 100}%)` };
    case "zoomPunch":
      return { transform: `scale(${1 - 0.2 * q})`, opacity: 1 - q };
    case "cardSwap":
      return { transform: `translateX(${-q * 120}%) rotate(${-q * 10}deg)` };
    case "cardFlip":
      return q < 0.5
        ? { transform: `perspective(1800px) rotateY(${q * 2 * 90}deg)` }
        : { opacity: 0 };
    case "cardDrop":
      return { transform: `translateY(${q * 15}%) scale(${1 - 0.1 * q})`, opacity: 1 - q };
    default:
      return {};
  }
};

const KEN_BURNS: Record<Variant, { s0: number; s1: number; x0: number; x1: number }[]> = {
  calm: [
    { s0: 1.0, s1: 1.06, x0: 0, x1: 0 },
    { s0: 1.06, s1: 1.0, x0: 0, x1: 0 },
    { s0: 1.05, s1: 1.05, x0: -1.5, x1: 1.5 },
    { s0: 1.05, s1: 1.05, x0: 1.5, x1: -1.5 },
  ],
  energetic: [
    { s0: 1.0, s1: 1.12, x0: 0, x1: 0 },
    { s0: 1.12, s1: 1.02, x0: 0, x1: 0 },
    { s0: 1.08, s1: 1.08, x0: -3, x1: 3 },
  ],
  storybook: [
    { s0: 1.0, s1: 1.04, x0: 0, x1: 0 },
    { s0: 1.04, s1: 1.0, x0: 0, x1: 0 },
  ],
};

const Picture: React.FC<{ img: number; variant: Variant; index: number; t: number }> = ({
  img,
  variant,
  index,
  t,
}) => {
  const kb = KEN_BURNS[variant][index % KEN_BURNS[variant].length];
  const scale = kb.s0 + (kb.s1 - kb.s0) * t;
  const x = kb.x0 + (kb.x1 - kb.x0) * t;
  return (
    <Img
      src={staticFile(`images/${img}.jpg`)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        transform: `scale(${scale}) translateX(${x}%)`,
      }}
    />
  );
};

const Shot: React.FC<{
  img: number;
  index: number;
  variant: Variant;
  duration: number;
  enterT: number;
  exitT: number;
  enterTr: Tr;
  exitTr: Tr;
}> = ({ img, index, variant, duration, enterT, exitT, enterTr, exitTr }) => {
  const frame = useCurrentFrame();
  const cfg = CONFIG[variant];
  const t = interpolate(frame, [0, duration], [0, 1], clamp);
  const p = enterT > 0 ? cfg.ease(interpolate(frame, [0, enterT], [0, 1], clamp)) : 1;
  const q = exitT > 0 ? cfg.ease(interpolate(frame, [duration - exitT, duration], [0, 1], clamp)) : 0;

  const enter = enterStyle(enterTr, p);
  const exit = exitStyle(exitTr, q);
  const combined: React.CSSProperties = {
    ...exit,
    ...enter,
    transform: [exit.transform, enter.transform].filter(Boolean).join(" ") || undefined,
    filter: [exit.filter, enter.filter].filter(Boolean).join(" ") || undefined,
    opacity: Number(enter.opacity ?? 1) * Number(exit.opacity ?? 1),
  };

  if (variant === "storybook") {
    const float = Math.sin((frame + index * 20) / 35) * 6;
    const tilt = index % 2 === 0 ? -0.8 : 0.8;
    return (
      <AbsoluteFill style={{ ...combined }}>
        <div
          style={{
            position: "absolute",
            left: 220,
            top: 50 + float,
            width: 1480,
            height: 832,
            transform: `rotate(${tilt}deg)`,
            borderRadius: 32,
            border: "14px solid #ffffff",
            boxShadow: "0 30px 60px rgba(90, 60, 30, 0.35)",
            overflow: "hidden",
            backgroundColor: "#fff",
          }}
        >
          <Picture img={img} variant={variant} index={index} t={t} />
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ overflow: "hidden", ...combined }}>
      <Picture img={img} variant={variant} index={index} t={t} />
    </AbsoluteFill>
  );
};

/** Bright flash / white dip that sits above the shots during certain transitions. */
const TransitionOverlay: React.FC<{ variant: Variant }> = ({ variant }) => {
  const frame = useCurrentFrame();
  const cfg = CONFIG[variant];
  let opacity = 0;
  TIMELINE.forEach((item, i) => {
    if (i === 0) return;
    const tr = cfg.transitions[i % cfg.transitions.length];
    if (tr !== "dipWhite" && tr !== "zoomPunch") return;
    const T = transitionLength(variant, i);
    const peak = tr === "dipWhite" ? 1 : 0.55;
    const o = interpolate(frame, [item.from - T, item.from - T / 2, item.from], [0, peak, 0], clamp);
    opacity = Math.max(opacity, o);
  });
  if (opacity <= 0) return null;
  return <AbsoluteFill style={{ backgroundColor: "white", opacity }} />;
};

const transitionLength = (variant: Variant, i: number) => {
  const prev = TIMELINE[i - 1];
  const item = TIMELINE[i];
  if (!prev || !item) return 0;
  return Math.min(
    CONFIG[variant].maxT,
    Math.floor((prev.to - prev.from) / 3),
    Math.floor((item.to - item.from) / 3),
  );
};

const Captions: React.FC<{ variant: Variant }> = ({ variant }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cap = CAPTIONS.find((c) => frame >= c.from && frame < c.to);
  if (!cap) return null;
  const local = frame - cap.from;

  if (variant === "energetic") {
    const pop = spring({ frame: local, fps, config: { damping: 12, stiffness: 180 } });
    return (
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 90 }}>
        <div
          style={{
            transform: `scale(${0.6 + 0.4 * pop})`,
            opacity: pop,
            maxWidth: 1500,
            textAlign: "center",
            fontFamily: "'Arial Black', 'Segoe UI', sans-serif",
            fontWeight: 900,
            fontSize: 62,
            lineHeight: 1.2,
            color: "white",
            WebkitTextStroke: "3px black",
            paintOrder: "stroke fill",
            textShadow: "0 6px 0 rgba(0,0,0,0.6)",
            textTransform: "uppercase",
          }}
        >
          {cap.text.split(" ").map((w, i) => {
            const wordIn = interpolate(local, [i * 3, i * 3 + 4], [0, 1], clamp);
            return (
              <span
                key={i}
                style={{
                  opacity: 0.35 + 0.65 * wordIn,
                  color: wordIn >= 1 && i === Math.floor(local / 3) ? "#FFD84D" : "white",
                }}
              >
                {w}{" "}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  if (variant === "storybook") {
    const fade = interpolate(local, [0, 8], [0, 1], clamp);
    return (
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 38 }}>
        <div
          style={{
            opacity: fade,
            transform: `translateY(${(1 - fade) * 12}px)`,
            fontFamily: "'Comic Sans MS', 'Trebuchet MS', sans-serif",
            fontSize: 50,
            color: "#5a3e2b",
            textAlign: "center",
            maxWidth: 1600,
          }}
        >
          {cap.text}
        </div>
      </AbsoluteFill>
    );
  }

  // calm
  // Fade lengths shrink for very short lines so the input range stays increasing.
  const len = cap.to - cap.from;
  const fadeIn = Math.max(1, Math.min(10, Math.floor(len / 3)));
  const fadeOut = Math.max(1, Math.min(6, Math.floor(len / 3)));
  const fade =
    len >= 3
      ? interpolate(local, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], clamp)
      : 1;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 70 }}>
      <div
        style={{
          opacity: fade,
          padding: "14px 34px",
          borderRadius: 18,
          backgroundColor: "rgba(20, 24, 40, 0.55)",
          fontFamily: "'Segoe UI', 'Helvetica Neue', sans-serif",
          fontSize: 48,
          color: "white",
          textAlign: "center",
          maxWidth: 1500,
        }}
      >
        {cap.text}
      </div>
    </AbsoluteFill>
  );
};

const Background: React.FC<{ variant: Variant }> = ({ variant }) => {
  if (variant === "storybook") {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: "#f6efe2",
          backgroundImage: "radial-gradient(rgba(150, 110, 70, 0.18) 2px, transparent 2px)",
          backgroundSize: "36px 36px",
        }}
      />
    );
  }
  return <AbsoluteFill style={{ backgroundColor: "black" }} />;
};

export const Slideshow: React.FC<SlideshowProps> = ({ variant, showCaptions }) => {
  const cfg = CONFIG[variant];
  return (
    <AbsoluteFill>
      <Background variant={variant} />
      {TIMELINE.map((item, i) => {
        const enterT = transitionLength(variant, i);
        const exitT = transitionLength(variant, i + 1);
        const from = item.from - enterT;
        const end = Math.min(item.to, TOTAL_FRAMES);
        const duration = end - from;
        if (duration <= 0) return null;
        return (
          <Sequence key={`${i}-${item.img}`} from={from} durationInFrames={duration} premountFor={30}>
            <Shot
              img={item.img}
              index={i}
              variant={variant}
              duration={duration}
              enterT={enterT}
              exitT={exitT}
              enterTr={cfg.transitions[i % cfg.transitions.length]}
              exitTr={cfg.transitions[(i + 1) % cfg.transitions.length]}
            />
          </Sequence>
        );
      })}
      <TransitionOverlay variant={variant} />
      {variant === "calm" ? (
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.35) 100%)",
          }}
        />
      ) : null}
      {showCaptions ? <Captions variant={variant} /> : null}
      <Html5Audio src={staticFile("voiceover.wav")} />
    </AbsoluteFill>
  );
};
