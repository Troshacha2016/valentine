import { useEffect, useMemo, useRef, useState } from "react";

type Stage = "ASK" | "YES";

/**
 * PHONE "NO" MODE:
 * - "friendly"    -> на телефон: мести се, но не е невъзможно
 * - "impossible"  -> на телефон: бяга от пръста (по-зло)
 */
const PHONE_NO_MODE: "friendly" | "impossible" = "friendly";

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}
function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}
function chance(p: number) {
  return Math.random() < p;
}
function reverseText(s: string) {
  return s.split("").reverse().join("");
}

export default function App() {
  const [stage, setStage] = useState<Stage>("ASK");
  const [noCount, setNoCount] = useState(0);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const noBtnRef = useRef<HTMLButtonElement | null>(null);

  // Videos in /public:
  // public/ask.mp4
  // public/yes.mp4
  const askVideo = "/ask.mp4";
  const yesVideo = "/yes.mp4";

  const isTouch = useMemo(() => {
    return window.matchMedia?.("(pointer: coarse)").matches ?? false;
  }, []);

  const noMessages = [
    "Послушай сърцето си",
    "Сигурна ли си? 🥺",
    "Помисли пак... 😭",
    "Айде деее... 😔",
    "Моля тeeeee 😅",
    "Ще ме разплачеш 😢",
    "Защо трябва така да правиш?",
    "Не те ли трогвам?",
    "Коте?🐱",
    "💗🐱Котенцеее🐱💗",
    "Отказвам се🫠",
  ];

  // “Не” визуални вариации
  const [noLabel, setNoLabel] = useState("Не");
  const [noScale, setNoScale] = useState(1);
  const [noScaleX, setNoScaleX] = useState(1); // ✅ тънък (scaleX)
  const [noRotate, setNoRotate] = useState(0);
  const [noHidden, setNoHidden] = useState(false);
  const [noShake, setNoShake] = useState(false); // ✅ трепери
  const [cardPulse, setCardPulse] = useState<false | "soft" | "strong">(false);



  // Start position of "Не" (right side, stable)
  useEffect(() => {
    const placeNo = () => {
      const arena = arenaRef.current;
      const noBtn = noBtnRef.current;
      if (!arena || !noBtn) return;

      const a = arena.getBoundingClientRect();
      const b = noBtn.getBoundingClientRect();

      const leftMin = a.width * 0.58;
      const leftMax = Math.max(leftMin, a.width - b.width);

      const left = clamp(leftMax - 8, leftMin, leftMax);
      const top = 0;

      noBtn.style.left = `${left}px`;
      noBtn.style.top = `${top}px`;
    };

    placeNo();
    window.addEventListener("resize", placeNo);
    return () => window.removeEventListener("resize", placeNo);
  }, []);

  // ✅ По-агресивно бягане:
  // - по-голям dodge radius (по-често бяга на desktop)
  // - при teleport избягваме “малки” размествания (да е по-далеч)
  const teleportNo = (gentle: boolean) => {
    const arena = arenaRef.current;
    const noBtn = noBtnRef.current;
    if (!arena || !noBtn) return;

    const a = arena.getBoundingClientRect();
    const b = noBtn.getBoundingClientRect();

    const yesWidth = 96;     // приблизително min-width на бутона
    const gap = 18;          // въздушна дистанция
    const safeLeftMin = Math.max(a.width * 0.46, yesWidth + gap);
    const leftMin = safeLeftMin;
    const leftMax = Math.max(leftMin, a.width - b.width);

    const topMin = 0;
    const topMax = Math.max(0, a.height - b.height);

    // текуща позиция (за да не правим tiny move)
    const curLeft = b.left - a.left;
    const curTop = b.top - a.top;

    // gentle (на телефон) — да не лепи по краищата
    const padX = gentle ? (leftMax - leftMin) * 0.12 : 0;
    const padY = gentle ? topMax * 0.12 : 0;

    const minX = leftMin + padX;
    const maxX = leftMax - padX;
    const minY = topMin + padY;
    const maxY = topMax - padY;

    // искаме “една степен по-агресивно” -> по-далечен скок
    const minJump = gentle ? 40 : 85;

    let x = minX + Math.random() * Math.max(0, maxX - minX);
    let y = minY + Math.random() * Math.max(0, maxY - minY);

    // преролваме няколко пъти, ако е твърде близо до текущото
    for (let i = 0; i < 6; i++) {
      const dist = Math.hypot(x - curLeft, y - curTop);
      if (dist >= minJump) break;
      x = minX + Math.random() * Math.max(0, maxX - minX);
      y = minY + Math.random() * Math.max(0, maxY - minY);
    }

    noBtn.style.left = `${clamp(x, leftMin, leftMax)}px`;
    noBtn.style.top = `${clamp(y, topMin, topMax)}px`;
  };

  const applyNoTricks = (nextCount: number) => {
    // defaults
    setNoLabel("Не");
    setNoRotate(0);
    setNoScale(1);
    setNoScaleX(1);
    setNoShake(false);

    // 1) случайно лек rotate
    if (chance(0.28)) setNoRotate(rand(-14, 14));

    // 2) случайно scale
    if (chance(0.25)) setNoScale(rand(0.75, 1.15));

    // 3) ✅ тънък (scaleX)
    if (chance(0.18)) setNoScaleX(rand(0.25, 0.45));

    // 4) случайно reverse label (еН)
    if (chance(0.14)) setNoLabel(reverseText("Не"));

    // 5) ✅ “gaslight”: става “Да” за 0.5s
    if (chance(0.16)) {
      setNoLabel("Да");
      window.setTimeout(() => setNoLabel("Не"), 500);
    }

    // 6) ✅ трепери (shake) за кратко
    if (chance(0.20)) {
      setNoShake(true);
      window.setTimeout(() => setNoShake(false), 520);
    }

    // 7) Драматично изчезване на “Коте?” (индекс 8 => след 8 клика)
    if (nextCount === 8) {
      setNoHidden(true);
      window.setTimeout(() => setNoHidden(false), 1200);
      return;
    }

    // 8) случайно мигване
    if (chance(0.16)) {
      setNoHidden(true);
      window.setTimeout(() => setNoHidden(false), 650);
    }
  };

  const handleNoClick = () => {
    const nextCount = Math.min(noCount + 1, noMessages.length - 1);
    setNoCount(nextCount);

    teleportNo(isTouch);
    applyNoTricks(nextCount);

    // 💗 HEARTBEAT
if (noMessages[nextCount] === "Коте?🐱") {
  setCardPulse("soft");
  setTimeout(() => setCardPulse(false), 700);
}

if (noMessages[nextCount] === "💗🐱Котенцеее🐱💗") {
  setCardPulse("strong");
  setTimeout(() => setCardPulse(false), 900);
}


  };

  const handleYes = () => {
    setStage("YES");
    burstHearts(28);
    const t = window.setInterval(() => burstHearts(10), 450);
    window.setTimeout(() => window.clearInterval(t), 3500);
  };

  // Desktop: dodge on mouse move (по-агресивно = по-голям радиус)
  useEffect(() => {
    if (isTouch) return;

    const arena = arenaRef.current;
    if (!arena) return;

    const dodgeRadius = 170; // ✅ по-агресивно от преди (120)

    const onMove = (e: MouseEvent) => {
      const a = arena.getBoundingClientRect();
      const noBtn = noBtnRef.current;
      if (!noBtn) return;

      const b = noBtn.getBoundingClientRect();
      const mx = e.clientX - a.left;
      const my = e.clientY - a.top;

      const bx = (b.left - a.left) + b.width / 2;
      const by = (b.top - a.top) + b.height / 2;

      const dist = Math.hypot(mx - bx, my - by);
      if (dist < dodgeRadius) teleportNo(false);
    };

    arena.addEventListener("mousemove", onMove);
    return () => arena.removeEventListener("mousemove", onMove);
  }, [isTouch]);

  // Phone: optional impossible mode – run away from touch
  useEffect(() => {
    if (!isTouch) return;
    if (PHONE_NO_MODE !== "impossible") return;

    const arena = arenaRef.current;
    if (!arena) return;

    const onTouchStart = () => teleportNo(false);
    arena.addEventListener("touchstart", onTouchStart, { passive: true });
    return () => arena.removeEventListener("touchstart", onTouchStart);
  }, [isTouch]);

  const burstHearts = (n: number) => {
    const hearts = ["💖", "💘", "💝", "💕", "💞", "❤️"];
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      el.className = "heart";
      el.textContent = hearts[Math.floor(Math.random() * hearts.length)];

      const x = Math.random() * window.innerWidth;
      const y = window.innerHeight + 20 + Math.random() * 40;

      const dx = (Math.random() * 2 - 1) * 140;
      const rot = (Math.random() * 2 - 1) * 180;
      const dur = 2.2 + Math.random() * 1.4;

      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.setProperty("--dx", `${dx}px`);
      el.style.setProperty("--rot", `${rot}deg`);
      el.style.animationDuration = `${dur}s`;

      document.body.appendChild(el);
      setTimeout(() => el.remove(), dur * 1000);
    }
  };

  return (
    <div className="page">
      <div
        className={`card ${cardPulse === "strong" ? "pulse" : ""} ${
          cardPulse === "soft" ? "pulse-soft" : ""
        }`}
>
        <div className="mediaWrap">
          <video
            key={stage}
            className="media"
            src={stage === "ASK" ? askVideo : yesVideo}
            autoPlay
            muted
            playsInline
            preload="auto"
            loop={stage === "YES"}
            onEnded={(e) => {
              if (stage === "ASK") {
                const v = e.currentTarget;
                v.pause();
                v.currentTime = v.duration;
              }
            }}
          />
        </div>

        {stage === "ASK" ? (
          <>
            <div className="question">Ще бъдеш ли моята валентинка? 💘</div>

            <div className="arena" ref={arenaRef}>
              <button className="btn yes" onClick={handleYes}>
                Да
              </button>

              <button
                className={`btn no ${noShake ? "shake" : ""}`}
                ref={noBtnRef}
                onClick={handleNoClick}
                style={{
                  transform: `scale(${noScale}) scaleX(${noScaleX}) rotate(${noRotate}deg)`,
                  opacity: noHidden ? 0 : 1,
                  pointerEvents: noHidden ? "none" : "auto",
                }}
                aria-label="Не"
              >
                {noLabel}
              </button>
            </div>

            <div key={noCount} className="hint">
              <span className="hintEmoji">💬</span>
              <span className="hintText">{noMessages[noCount]}</span>
            </div>

          </>
        ) : (
          <>
            <div className="yesText">Да, ще бъда твоята валентинка 💖✨</div>
            <div className="sub">Вече няма връщане назад!</div>


            <div className="miniCard">
              <div className="row">
                <span className="label">План:</span>🫶 
                <span className="value">аз и ти, другото е без значение</span>
              </div>

              <div className="row">
                <span className="label">Кога:</span>📅
                <span className="value">
                  14.02.2026 (а ако искаш – и всеки друг ден 😄)
                </span>
              </div>

              <div className="row">
                <span className="label">Условие:</span>😌
                <span className="value">Бъди красива</span>

              </div>
            </div>
          </>
        )}
      </div>

      <style>{css}</style>
    </div>
  );
}

const css = `
  :root{
    --bg1:#ffd7e1;
    --bg2:#ff7aa8;
    --card:#ffffffcc;
    --text:#222;
    --accent:#ff3b7a;
  }

  *{ box-sizing:border-box; }
  body{ margin:0; font-family: ui-rounded, system-ui, -apple-system, Segoe UI, Roboto, Arial; }

  .page{
    min-height:100svh;
    display:grid;
    place-items:center;
    background: linear-gradient(135deg, var(--bg1), var(--bg2));
    padding: 18px 12px;
    overflow:hidden;
  }

  .card{
    width: min(520px, 94vw);
    background: var(--card);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255,255,255,.6);
    border-radius: 22px;
    box-shadow: 0 18px 60px rgba(0,0,0,.18);
    padding: 18px;
    text-align:center;
  }

  .mediaWrap{
    width: min(380px, 86vw);
    margin: 0 auto 12px;
    border-radius: 16px;
    overflow:hidden;
    box-shadow: 0 12px 24px rgba(0,0,0,.18);
    background:#000;
  }

  .media{
    width:100%;
    height:auto;
    display:block;
  }

  .question{
    font-size: clamp(20px, 3.2vw, 28px);
    font-weight: 1000;
    color: var(--text);
    margin: 10px 0 16px;
    animation: dramaticPop 0.9s cubic-bezier(.2,.9,.2,1);
  }



  .arena{
    position: relative;
    height: 120px;
    margin-top: 10px;
  }

  .btn{
    border:0;
    border-radius: 999px;
    padding: 14px 22px;
    min-width: 96px;
    font-weight: 1000;
    font-size: 16px;
    cursor:pointer;
    user-select:none;
    transition: transform .12s ease, box-shadow .12s ease, opacity .15s ease;
  }

  .yes{
    position:absolute;
    left:0;
    top:0;
    background: var(--accent);
    color: white;
    box-shadow: 0 14px 26px rgba(255,59,122,.35);
  }
  .yes:active{ transform: scale(.98); }

  .no{
    position:absolute;
    top:0;
    background: white;
    color:#333;
    border: 2px solid rgba(0,0,0,.08);
    box-shadow: 0 10px 18px rgba(0,0,0,.12);
    will-change: transform, opacity;
  }
  .no:active{ transform: scale(.98); }

  /* ✅ Shake animation */
  .shake{
    animation: shake .22s linear infinite;
  }
  @keyframes shake{
    0%{ transform: translateX(0); }
    25%{ transform: translateX(-2px); }
    50%{ transform: translateX(2px); }
    75%{ transform: translateX(-2px); }
    100%{ transform: translateX(0); }
  }

  .hint{
    margin-top: 18px;
    display: inline-flex;
    align-items: center;
    gap: 8px;

    font-size: 17px;
    font-weight: 1000;
    color: #6b1b3b;
    opacity: 1;

    padding: 10px 14px;
    border-radius: 14px;
    background: rgba(255,255,255,.65);
    border: 1px solid rgba(0,0,0,.06);
    box-shadow: 0 12px 24px rgba(0,0,0,.08);

    animation: hintCinematic 1.05s cubic-bezier(.2,.9,.2,1);
  }

  .hintEmoji{
    font-size: 18px;
    filter: drop-shadow(0 8px 12px rgba(0,0,0,.15));
    animation: emojiPop 1.05s cubic-bezier(.2,.9,.2,1);
  }

  /* Typewriter ефект */
  .hintText{
    display: inline-block;
    white-space: nowrap;
    overflow: hidden;

    /* ширина "на анимация", за да се вижда писането */
    max-width: 0ch;
    animation: typeIn 1.1s steps(26, end) forwards;
  }





  .modeNote{
    margin-top: 8px;
    font-size: 12px;
    color: #6b1b3b;
    opacity: .75;
  }

  .yesText{
    margin-top: 10px;
    font-size: clamp(20px, 3.8vw, 30px);
    font-weight: 1000;
    color: var(--accent);
    animation: loveDrop 1s cubic-bezier(.2,.9,.3,1);
  }


  .sub{
    margin-top: 14px;
    font-size: 20px;
    font-weight: 1000;
    color: #6b1b3b;
    opacity: 1;
    animation: decisiveFade 1.2s ease-out;
  }




  .miniCard{
    margin: 14px auto 0;
    width: min(420px, 100%);
    background:#fff;
    border-radius: 16px;
    padding: 14px;
    border: 1px solid rgba(0,0,0,.08);
    text-align:left;
  }

  .miniCard .row{
  margin-bottom: 10px;
  line-height: 1.4;
  animation: slowSlideUp 0.9s ease-out both;
}

.miniCard .row:nth-child(1){ animation-delay: .2s; }
.miniCard .row:nth-child(2){ animation-delay: .45s; }
.miniCard .row:nth-child(3){ animation-delay: .7s; }



  .miniCard .label{
    font-weight: 800;
    color: var(--accent);
    margin-right: 6px;
  }

  .miniCard .value{
    color: #4a1d2f;
    font-weight: 600;
  }

  .heart{
    position: fixed;
    left: 0;
    top: 0;
    font-size: 18px;
    pointer-events:none;
    filter: drop-shadow(0 10px 16px rgba(0,0,0,.20));
    animation: floatUp linear forwards;
  }

  .pulse {
    animation: heartbeat 0.9s ease-in-out;
  }

  .pulse-soft {
    animation: heartbeatSoft 0.7s ease-in-out;
  }

  @keyframes floatUp{
    to{
      transform: translate(var(--dx), -120vh) rotate(var(--rot));
      opacity:0;
    }
  }

   @keyframes dramaticPop{
  0%{ transform: scale(.85); opacity:0; }
  60%{ transform: scale(1.05); opacity:1; }
  100%{ transform: scale(1); }
}

@keyframes hintReveal{
  0%{ transform: translateY(8px); }
  100%{ transform: translateY(0); }
}

@keyframes loveDrop{
  0%{
    transform: translateY(-12px) scale(.9);
    opacity:0;
  }
  70%{
    transform: translateY(2px) scale(1.05);
    opacity:1;
  }
  100%{
    transform: translateY(0) scale(1);
  }
}

@keyframes decisiveFade{
  0%{
    transform: scale(.95);
    opacity:0;
  }
  100%{
    transform: scale(1);
    opacity:1;
  }
}

@keyframes slowSlideUp{
  0%{
    transform: translateY(14px);
    opacity:0;
  }
  100%{
    transform: translateY(0);
    opacity:1;
  }
}

@keyframes hintCinematic{
  0%{
    transform: translateY(14px) scale(.92);
    opacity: 0;
  }
  60%{
    transform: translateY(-2px) scale(1.02);
    opacity: 1;
  }
  100%{
    transform: translateY(0) scale(1);
  }
}

@keyframes emojiPop{
  0%{ transform: scale(.7) rotate(-8deg); opacity:0; }
  60%{ transform: scale(1.15) rotate(8deg); opacity:1; }
  100%{ transform: scale(1) rotate(0); }
}

/* Typewriter: увеличава max-width от 0 до достатъчно за текста */
@keyframes typeIn{
  from { max-width: 0ch; }
  to   { max-width: 60ch; }
}

@keyframes heartbeat {
  0%   { transform: scale(1); }
  20%  { transform: scale(1.035); }
  40%  { transform: scale(1); }
  60%  { transform: scale(1.045); }
  100% { transform: scale(1); }
}

@keyframes heartbeatSoft {
  0%   { transform: scale(1); }
  25%  { transform: scale(1.02); }
  50%  { transform: scale(1); }
  75%  { transform: scale(1.025); }
  100% { transform: scale(1); }
}
`;
