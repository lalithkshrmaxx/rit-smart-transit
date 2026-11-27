import { useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const TOTAL_FRAMES = 132;
// Crop 6px off the top and bottom to eliminate the video compression black lines (at y=0..3 and y=1076..1079)
const CROP_TOP = 6;
const CROP_BOTTOM = 6;

const roles = [
  {
    key: 'student',
    tag: 'STUDENT ACCESS',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    title: 'Student Portal',
    desc: 'Live GPS bus tracking, estimated arrival times, smart alternate bus suggestions, and 1-tap in-charge dial.',
    icon: (
      <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
      </svg>
    ),
  },
  {
    key: 'driver',
    tag: 'CREW TELEMETRY',
    badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
    title: 'Driver / Bus In-Charge',
    desc: 'Live digital speedometer, stream satellite telemetry every 4s, broadcast breakdown alerts, and share bus status.',
    icon: (
      <svg className="w-8 h-8 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    ),
  },
  {
    key: 'admin',
    tag: 'DISPATCH HUB',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: 'Transport Admin Dashboard',
    desc: 'Command-level fleet overview, live speed monitor & overspeed alerts, telemetry health, and lost & found desk.',
    icon: (
      <svg className="w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

export default function RoleSelector() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const imagesRef = useRef([]);
  const currentFrameRef = useRef(1);
  const animFrameId = useRef(null);

  const getFrameUrl = (index) => {
    const padded = String(index).padStart(3, '0');
    return `${import.meta.env.BASE_URL}frames/ezgif-frame-${padded}.png`;
  };

  // High-DPI proportional canvas rendering with black line removal
  const renderFrame = useCallback((frameIndex) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const img = imagesRef.current[frameIndex] || imagesRef.current[1];
    if (img && img.complete && img.naturalWidth > 0) {
      // Crop out the top and bottom letterbox artifact lines
      const sourceY = CROP_TOP;
      const sourceWidth = img.naturalWidth;
      const sourceHeight = Math.max(1, img.naturalHeight - (CROP_TOP + CROP_BOTTOM));

      const imgAspect = sourceWidth / sourceHeight;
      const canvasAspect = rect.width / rect.height;

      let drawW, drawH, drawX, drawY;
      if (canvasAspect > imgAspect) {
        // Canvas is wider than cropped frame: fit by height
        drawH = rect.height;
        drawW = rect.height * imgAspect;
        drawX = (rect.width - drawW) / 2;
        drawY = 0;
      } else {
        // Canvas is taller than cropped frame: fit by width
        drawW = rect.width;
        drawH = rect.width / imgAspect;
        drawX = 0;
        drawY = (rect.height - drawH) / 2;
      }

      // 9-parameter drawImage: crops source image at sourceY to skip the black line
      ctx.drawImage(
        img,
        0,
        sourceY,
        sourceWidth,
        sourceHeight,
        drawX,
        drawY,
        drawW,
        drawH
      );
    }
    ctx.restore();
  }, []);

  const requestRender = useCallback((frameIndex) => {
    if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    animFrameId.current = requestAnimationFrame(() => {
      renderFrame(frameIndex);
    });
  }, [renderFrame]);

  useEffect(() => {
    // 1. Preload frame 1 immediately and draw
    const firstImg = new Image();
    firstImg.src = getFrameUrl(1);
    firstImg.onload = () => {
      imagesRef.current[1] = firstImg;
      requestRender(1);
    };

    // 2. Silently preload all remaining sequential PNG frames in the background
    for (let i = 2; i <= TOTAL_FRAMES; i++) {
      const img = new Image();
      img.src = getFrameUrl(i);
      img.onload = () => {
        imagesRef.current[i] = img;
        if (i === currentFrameRef.current) {
          requestRender(i);
        }
      };
    }

    // 3. GSAP ScrollTrigger setup
    // Increased scroll distance (+=420%) and mapped frames to 0%..85% of progress,
    // so the bus fully departs and the animation completely concludes BEFORE
    // the portals section scrolls into view!
    const stage = stageRef.current;
    if (!stage) return;

    const trigger = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: '+=420%',
      pin: true,
      pinSpacing: true,
      scrub: 0.6,
      anticipatePin: 1,
      onUpdate: (self) => {
        // Map 0%..85% of scroll progress to frames 1..132
        // The remaining 15% holds the final frame (bus departed) before unpinning
        const animProgress = Math.min(1, self.progress / 0.85);
        const targetFrame = Math.min(
          TOTAL_FRAMES,
          Math.max(1, Math.round(1 + animProgress * (TOTAL_FRAMES - 1)))
        );
        if (targetFrame !== currentFrameRef.current) {
          currentFrameRef.current = targetFrame;
          requestRender(targetFrame);
        }
      },
    });

    const handleResize = () => {
      requestRender(currentFrameRef.current);
      ScrollTrigger.refresh();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
      trigger.kill();
    };
  }, [requestRender]);

  return (
    <div className="min-h-screen bg-white text-[#0F172A] selection:bg-[#0284C7] selection:text-white flex flex-col">
      {/* 1. Hero Header Section - Cleanly positioned above the animation stage */}
      <section className="pt-14 pb-8 px-4 md:px-8 text-center flex flex-col items-center bg-gradient-to-b from-[#EFF6FF] via-[#F8FAFC] to-white relative z-10">
        {/* Header Pill Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-[#BAE6FD] mb-6 shadow-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7] animate-ping"></span>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0369A1] font-display">
            Rajalakshmi Institute of Technology
          </span>
        </div>

        {/* Brand Headline */}
        <h1 className="text-4xl md:text-6xl font-black text-[#0F172A] tracking-tight font-display mb-4 leading-tight">
          Next-Gen Campus <br />
          <span className="bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#38BDF8] bg-clip-text text-transparent">
            Smart Transit Network
          </span>
        </h1>

        <p className="text-[#475569] text-sm md:text-base max-w-xl mb-6 font-medium leading-relaxed">
          Real-time GPS bus radar, automated arrival notifications, live speedometers, and fleet management for all official RIT transit corridors.
        </p>

        {/* Subtle Scroll Guide Pill */}
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0369A1] bg-white border border-[#BAE6FD] px-4 py-2 rounded-full shadow-xs">
          <span className="animate-bounce">↓</span>
          <span>Scroll down to experience the journey</span>
        </div>
      </section>

      {/* 2. Clean GSAP ScrollTrigger Stage (Pinned canvas with seamless white integration) */}
      <section
        ref={stageRef}
        className="w-full h-screen bg-white flex flex-col items-center justify-center relative overflow-hidden"
      >
        <div className="w-full h-full max-w-6xl mx-auto flex items-center justify-center p-2 md:p-6">
          <canvas
            ref={canvasRef}
            className="w-full h-full block object-contain"
            style={{ maxWidth: '100%', maxHeight: '100%' }}
          />
        </div>
      </section>

      {/* 3. Portals Section (Arrives ONLY after the animation has completely concluded) */}
      <section className="py-24 px-4 md:px-8 bg-gradient-to-b from-white via-[#F8FAFC] to-[#EFF6FF] border-t border-[#E2E8F0] relative z-20">
        <div className="max-w-5xl mx-auto flex flex-col items-center">
          <div className="text-center mb-12">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#0369A1] bg-sky-50 px-3.5 py-1.5 rounded-full border border-[#BAE6FD]">
              Direct Access Portals
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-[#0F172A] font-display mt-4">
              Select Your Transit Portal
            </h2>
            <p className="text-sm text-[#475569] mt-2 max-w-lg">
              Live GPS tracking for commuters, real-time telemetry streaming for drivers, and fleet supervision for administrators.
            </p>
          </div>

          {/* 3-Column Role Cards Grid */}
          <div className="grid md:grid-cols-3 gap-6 w-full text-left">
            {roles.map((r) => (
              <Link
                key={r.key}
                to={`/${r.key}`}
                className="group relative p-7 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#38BDF8] transition-all duration-300 flex flex-col justify-between hover:-translate-y-1 shadow-sm hover:shadow-xl hover:shadow-[#0284C7]/10 active:scale-[0.98]"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center group-hover:scale-105 group-hover:bg-blue-50 transition-all">
                      {r.icon}
                    </div>
                    <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full border ${r.badgeColor}`}>
                      {r.tag}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-[#0F172A] mb-2 font-display group-hover:text-[#0284C7] transition-colors">
                    {r.title}
                  </h3>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {r.desc}
                  </p>
                </div>

                <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 group-hover:text-[#0284C7] transition-colors">
                  <span>Enter Portal</span>
                  <span className="text-base group-hover:translate-x-1.5 transition-transform">→</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Official RIT Campus Footer */}
          <div className="mt-16 text-center text-xs text-[#475569] border-t border-[#E2E8F0] pt-8 w-full max-w-2xl">
            <p className="font-bold text-[#0F172A]">Rajalakshmi Institute of Technology</p>
            <p className="mt-1">Chennai - Bangalore Highway, Kuthambakkam, Poonamallee, Chennai - 600 124</p>
          </div>
        </div>
      </section>
    </div>
  );
}
