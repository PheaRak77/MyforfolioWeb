import { memo, useEffect, useRef, useState } from "react";
import PortfolioImage from "./PortfolioImage";
import { startViewportRafLoop } from "../utils/viewportRaf";

/**
 * Interactive 3D Swinging Lanyard Photo Badge (inspired by ReactBits Lanyard).
 * - Uses a pure GPU-composited elastic woven HTML strap anchored to the chrome
 *   clamp at the card's hinge point so the strap and clasp never detach at any angle.
 * - Spring-pendulum physics with drag, throw velocity, and click-to-flip 3D pass.
 */
const HeroLanyardCard = memo(function HeroLanyardCard({
  user,
  loading = false,
  profileImgError = false,
  onImageError,
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef(null);
  const strapRef = useRef(null);
  const cardPivotRef = useRef(null);
  const cardFlipRef = useRef(null);
  const glareRef = useRef(null);

  const physicsRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotZ: 0,
    rotX: 0,
    rotY: 0,
    flipAngle: 0,
    targetFlip: 0,
    dragging: false,
    startPointerX: 0,
    startPointerY: 0,
    startCardX: 0,
    startCardY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastTime: 0,
    movedDistance: 0,
  });

  useEffect(() => {
    physicsRef.current.targetFlip = isFlipped ? 180 : 0;
  }, [isFlipped]);

  useEffect(() => {
    // Strap starts 20px above the stage top (tucked behind navbar) and meets
    // the card's chrome clamp hinge at y = 104px inside the stage.
    const STRAP_TOP_Y = -20;
    const BASE_HINGE_Y = 104;
    const BASE_STRAP_HEIGHT = BASE_HINGE_Y - STRAP_TOP_Y;

    return startViewportRafLoop(stageRef.current, (now, dt) => {
      const p = physicsRef.current;

      if (!p.dragging) {
        // Gentle pendulum breeze sway + damped spring return
        const idleWindX =
          Math.sin(now * 0.00145) * 9 + Math.cos(now * 0.0009) * 3.5;
        const idleBobY = Math.sin(now * 0.0021) * 2.5;

        const stiffness = 0.085;
        const damping = 0.885;

        const ax = (idleWindX - p.x) * stiffness;
        const ay = (idleBobY - p.y) * (stiffness * 1.25);

        p.vx = (p.vx + ax * dt) * Math.pow(damping, dt);
        p.vy = (p.vy + ay * dt) * Math.pow(damping, dt);

        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      const targetRotZ = Math.max(-24, Math.min(24, -p.x * 0.14 - p.vx * 0.55));
      const targetRotY = Math.max(-24, Math.min(24, p.x * 0.12 + p.vx * 0.65));
      const targetRotX = Math.max(-18, Math.min(18, -p.y * 0.11 - p.vy * 0.45));

      p.rotZ += (targetRotZ - p.rotZ) * Math.min(1, 0.22 * dt);
      p.rotY += (targetRotY - p.rotY) * Math.min(1, 0.2 * dt);
      p.rotX += (targetRotX - p.rotX) * Math.min(1, 0.2 * dt);
      p.flipAngle += (p.targetFlip - p.flipAngle) * Math.min(1, 0.16 * dt);

      // Update woven strap transform so its bottom always stays seated in the clamp
      if (strapRef.current) {
        const dx = p.x;
        const dy = Math.max(40, BASE_HINGE_Y + p.y - STRAP_TOP_Y);
        const strapLen = Math.hypot(dx, dy);
        // Positive CSS rotate moves bottom-center left (-x), so negate atan2(dx, dy)
        const angleDeg = (-Math.atan2(dx, dy) * 180) / Math.PI;
        const scaleY = strapLen / BASE_STRAP_HEIGHT;
        strapRef.current.style.transform = `rotate(${angleDeg.toFixed(2)}deg) scaleY(${scaleY.toFixed(4)})`;
      }

      if (cardPivotRef.current) {
        cardPivotRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotateZ(${p.rotZ.toFixed(2)}deg) rotateX(${p.rotX.toFixed(2)}deg) rotateY(${p.rotY.toFixed(2)}deg)`;
      }

      if (cardFlipRef.current) {
        cardFlipRef.current.style.transform = `rotateY(${p.flipAngle.toFixed(2)}deg)`;
      }

      if (glareRef.current) {
        const tx = Math.max(-35, Math.min(35, p.x * 0.22 + p.rotY * 1.0));
        const ty = Math.max(-35, Math.min(35, -p.y * 0.22 - p.rotX * 1.0));
        glareRef.current.style.transform = `translate3d(${tx.toFixed(1)}%, ${ty.toFixed(1)}%, 0)`;
      }
    });
  }, []);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const p = physicsRef.current;
    p.dragging = true;
    p.startPointerX = e.clientX;
    p.startPointerY = e.clientY;
    p.startCardX = p.x;
    p.startCardY = p.y;
    p.lastPointerX = e.clientX;
    p.lastPointerY = e.clientY;
    p.lastTime = performance.now();
    p.movedDistance = 0;
    p.vx = 0;
    p.vy = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const p = physicsRef.current;
    if (!p.dragging) return;

    const now = performance.now();
    const dt = Math.max(4, now - p.lastTime);
    const dx = e.clientX - p.startPointerX;
    const dy = e.clientY - p.startPointerY;

    p.movedDistance = Math.hypot(dx, dy);

    const rawX = p.startCardX + dx;
    const rawY = p.startCardY + dy;
    const clampedX = Math.max(-145, Math.min(145, rawX));
    const clampedY = Math.max(-44, Math.min(115, rawY));

    const stepX = e.clientX - p.lastPointerX;
    const stepY = e.clientY - p.lastPointerY;
    p.vx = Math.max(-28, Math.min(28, (stepX / dt) * 16));
    p.vy = Math.max(-24, Math.min(24, (stepY / dt) * 16));

    p.x = clampedX;
    p.y = clampedY;
    p.lastPointerX = e.clientX;
    p.lastPointerY = e.clientY;
    p.lastTime = now;
  };

  const handlePointerUp = (e) => {
    const p = physicsRef.current;
    if (!p.dragging) return;
    p.dragging = false;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    if (p.movedDistance < 8) {
      setIsFlipped((prev) => !prev);
      p.vy += 2.2;
    }
  };

  const displayName = user?.name || "Yorn Pheareak";

  return (
    <div
      ref={stageRef}
      className="relative flex flex-col items-center select-none w-full max-w-[300px] sm:max-w-[380px] mx-auto pt-[110px]"
    >
      {/* Subtle ambient glow behind badge */}
      <div
        aria-hidden="true"
        className="absolute top-28 inset-x-4 h-80 rounded-full bg-gradient-to-tr from-sky-400/20 via-indigo-500/15 to-amber-400/20 blur-3xl pointer-events-none"
      />

      {/* Stretchy Woven Lanyard Band (pinned at y = -20px, seated straight into chrome clamp) */}
      <div
        ref={strapRef}
        aria-hidden="true"
        style={{
          top: "-20px",
          height: "124px",
          transformOrigin: "50% 0%",
          willChange: "transform",
          backgroundImage:
            "repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 6px), linear-gradient(90deg, #0b1120 0%, #1e293b 24%, #334155 50%, #1e293b 76%, #0b1120 100%)",
        }}
        className="pointer-events-none absolute left-1/2 -ml-[14px] w-[28px] z-20 rounded-b-sm shadow-[0_8px_18px_rgba(15,23,42,0.45)] border-x border-white/10"
      >
        <div className="w-full h-full flex items-center justify-center">
          <span className="w-2.5 h-2.5 rounded-full border border-white/60 flex items-center justify-center">
            <span className="w-1 h-1 rounded-full bg-sky-400" />
          </span>
        </div>
      </div>

      {/* Large 3D Interactive Photo Badge Card + Physically Attached Chrome Clasp */}
      <div className="lanyard-perspective relative z-10">
        <div
          ref={cardPivotRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="button"
          tabIndex={0}
          aria-label="Interactive 3D photo badge. Drag to swing or click to flip."
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setIsFlipped((prev) => !prev);
            }
          }}
          style={{ transformOrigin: "50% -6px", touchAction: "pan-y" }}
          className={`lanyard-pivot relative w-[min(265px,82vw)] sm:w-[335px] lg:w-[360px] h-[360px] sm:h-[455px] lg:h-[490px] ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          } focus:outline-none`}
        >
          {/* Chrome Lanyard Clamp & Swivel Ring mounted right at Card's Top Slot */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-[18px] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center"
          >
            <div className="w-9 h-4 rounded-md bg-gradient-to-b from-slate-100 via-slate-400 to-slate-600 border border-slate-700/80 shadow-md flex items-center justify-center">
              <div className="w-6 h-1 rounded-full bg-white/60" />
            </div>
            <div className="w-2.5 h-2 rounded-sm bg-slate-300 border border-slate-600/60 -mt-0.5" />
            <div className="w-4 h-4 rounded-full border-[3px] border-slate-300 shadow-sm -mt-1" />
          </div>

          <div
            ref={cardFlipRef}
            className="lanyard-card-3d relative w-full h-full"
          >
            {/* FRONT FACE — Pure Large Edge-to-Edge Portrait */}
            <div className="lanyard-face lanyard-front absolute inset-0 rounded-[28px] overflow-hidden border border-black/15 dark:border-white/25 bg-slate-100 dark:bg-slate-900 shadow-[0_28px_70px_-15px_rgba(15,23,42,0.5)] dark:shadow-[0_30px_80px_-15px_rgba(0,0,0,0.88)]">
              {/* Dynamic Specular Sheen (GPU translate3d only — zero per-frame repaints) */}
              <div
                ref={glareRef}
                aria-hidden="true"
                style={{
                  background:
                    "radial-gradient(circle at 50% 42%, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.06) 36%, transparent 68%)",
                  willChange: "transform",
                }}
                className="absolute -inset-1/3 pointer-events-none z-20 rounded-[28px]"
              />

              {/* Punched Lanyard Slot at Top Center */}
              <div
                aria-hidden="true"
                className="absolute top-3.5 left-1/2 -translate-x-1/2 z-30 w-16 h-4 rounded-full bg-slate-200/90 dark:bg-slate-950/90 border border-black/20 dark:border-white/25 shadow-inner backdrop-blur-sm"
              />

              {/* Full-Bleed Profile Photo */}
              {user?.profile_image && !profileImgError ? (
                <PortfolioImage
                  src={user.profile_image}
                  alt={displayName}
                  variant="profile"
                  priority={true}
                  sizes="(max-width: 640px) 300px, 380px"
                  onError={onImageError}
                  draggable={false}
                  className="w-full h-full object-cover object-center pointer-events-none select-none"
                  fallback={
                    <img
                      src="/profile-framed.png"
                      alt={displayName}
                      draggable={false}
                      className="w-full h-full object-cover object-center pointer-events-none"
                    />
                  }
                />
              ) : loading && !profileImgError ? (
                <div
                  aria-hidden="true"
                  className="w-full h-full bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 animate-pulse"
                />
              ) : (
                <img
                  src="/profile-framed.png"
                  alt={displayName}
                  draggable={false}
                  className="w-full h-full object-cover object-center pointer-events-none select-none"
                />
              )}
            </div>

            {/* BACK FACE (Clean Minimal Frosted Glass Back on Flip) */}
            <div className="lanyard-face lanyard-back absolute inset-0 rounded-[28px] overflow-hidden border border-black/15 dark:border-white/25 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 shadow-[0_28px_70px_-15px_rgba(15,23,42,0.55)] flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute top-3.5 left-1/2 -translate-x-1/2 z-30 w-16 h-4 rounded-full bg-slate-800 border border-white/25 shadow-inner"
              />
              <div className="relative w-24 h-24 rounded-3xl bg-white/10 border border-white/15 backdrop-blur-md flex items-center justify-center shadow-2xl">
                <span className="text-3xl font-black tracking-tighter bg-gradient-to-tr from-sky-400 via-indigo-400 to-amber-300 bg-clip-text text-transparent">
                  YP
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default HeroLanyardCard;
