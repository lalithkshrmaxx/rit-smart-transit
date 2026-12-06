import { useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const TOTAL_FRAMES = 132;
// Desktop crops 10px top/bottom to eliminate letterbox black lines and subpixel bleed
const CROP_TOP = 10;
const CROP_BOTTOM = 10;

// Mobile action-crop removes only empty left sidewalk/fence (boy minX across all frames is 500)
// and empty white top sky, zooming characters & bus +32% bigger on narrow portrait screens
const MOBILE_CROP = {
  sx: 460,
  sy: 210,
  sw: 1460, // 1920 - 460 (keeps 100% of boy & 100% of bus)
  sh: 855,  // 1065 - 210 (keeps streetlights, characters, and road curb)
};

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
  const pageWrapperRef = useRef(null);
  const stageRef = useRef(null);
  const portalsRef = useRef(null);
  const canvasRef = useRef(null);
  const imagesRef = useRef([]);
  const currentFrameRef = useRef(1);
  const animFrameId = useRef(null);
  const mobileTriggerRef = useRef(null);
  const lastWidthRef = useRef(typeof window !== 'undefined' ? window.innerWidth : 0);

  const getFrameUrl = (index) => {
    const padded = String(index).padStart(3, '0');
    return `${import.meta.env.BASE_URL}frames/ezgif-frame-${padded}.png`;
  };

  // High-DPI proportional canvas rendering with mobile action framing & nearest-frame fallback
  const renderFrame = useCallback((frameIndex) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    let img = imagesRef.current[frameIndex];
    if (!img || !img.complete || img.naturalWidth === 0) {
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const prev = imagesRef.current[frameIndex - offset];
        if (prev && prev.complete && prev.naturalWidth > 0) {
          img = prev;
          break;
        }
        const next = imagesRef.current[frameIndex + offset];
        if (next && next.complete && next.naturalWidth > 0) {
          img = next;
          break;
        }
      }
    }

    if (img && img.complete && img.naturalWidth > 0) {
      const isMobile = window.innerWidth < 768;

      const sourceX = isMobile ? MOBILE_CROP.sx : 0;
      const sourceY = isMobile ? MOBILE_CROP.sy : CROP_TOP;
      const sourceWidth = isMobile ? MOBILE_CROP.sw : img.naturalWidth;
      const sourceHeight = isMobile
        ? MOBILE_CROP.sh
        : Math.max(1, img.naturalHeight - (CROP_TOP + CROP_BOTTOM));

      const imgAspect = sourceWidth / sourceHeight;
      const canvasAspect = rect.width / rect.height;

      let drawW, drawH, drawX, drawY;
      if (canvasAspect > imgAspect) {
        drawH = rect.height;
        drawW = rect.height * imgAspect;
        drawX = (rect.width - drawW) / 2;
        drawY = 0;
      } else {
        drawW = rect.width;
        drawH = rect.width / imgAspect;
        drawX = 0;
        drawY = (rect.height - drawH) / 2;
      }

      ctx.drawImage(
        img,
        sourceX,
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
    let isCancelled = false;

    // 1. Preload frame 1 immediately and draw
    const firstImg = new Image();
    firstImg.decoding = 'async';
    firstImg.src = getFrameUrl(1);
    firstImg.onload = () => {
      if (isCancelled) return;
      imagesRef.current[1] = firstImg;
      requestRender(1);
    };

    // 2. Two-pass priority queue: load every 4th keyframe first so full timeline is responsive
    // quickly on mobile connections, then backfill all intermediate frames for 60fps smoothness
    const frameQueue = [];
    for (let i = 5; i <= TOTAL_FRAMES; i += 4) frameQueue.push(i);
    if (!frameQueue.includes(TOTAL_FRAMES)) frameQueue.push(TOTAL_FRAMES);
    for (let i = 2; i <= TOTAL_FRAMES; i++) {
      if ((i - 1) % 4 !== 0 && i !== TOTAL_FRAMES) frameQueue.push(i);
    }

    let queuePos = 0;
    const CONCURRENCY = 6;
    const loadNext = () => {
      if (isCancelled || queuePos >= frameQueue.length) return;
      const index = frameQueue[queuePos++];
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (isCancelled) return;
        imagesRef.current[index] = img;
        if (Math.abs(index - currentFrameRef.current) <= 2) {
          requestRender(currentFrameRef.current);
        }
        loadNext();
      };
      img.onerror = () => loadNext();
      img.src = getFrameUrl(index);
    };

    for (let c = 0; c < CONCURRENCY; c++) {
      loadNext();
    }

    // 3. Responsive GSAP ScrollTrigger setup via matchMedia
    // - Desktop (>=768px): full-screen stage pin below Hero Header
    // - Mobile (<768px): pins the unified page wrapper starting flush at top=0 so there is ZERO
    //   empty space at the top of the page and ZERO blank void above Direct Access Portals
    const mm = gsap.matchMedia();

    const setupTrigger = (triggerEl, endDistance, scrubAmount, completionThreshold) => {
      if (!triggerEl) return null;
      return ScrollTrigger.create({
        trigger: triggerEl,
        start: 'top top',
        end: endDistance,
        pin: true,
        pinSpacing: true,
        scrub: scrubAmount,
        anticipatePin: 1,
        onUpdate: (self) => {
          const animProgress = Math.min(1, self.progress / completionThreshold);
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
    };

    mm.add('(min-width: 768px)', () => {
      mobileTriggerRef.current = null;
      setupTrigger(stageRef.current, '+=380%', 0.5, 0.86);
    });

    mm.add('(max-width: 767px)', () => {
      mobileTriggerRef.current = setupTrigger(pageWrapperRef.current, '+=115%', 0.35, 0.88);
    });

    const handleResize = () => {
      requestRender(currentFrameRef.current);
      if (window.innerWidth !== lastWidthRef.current) {
        lastWidthRef.current = window.innerWidth;
        ScrollTrigger.refresh();
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      isCancelled = true;
      window.removeEventListener('resize', handleResize);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
      mobileTriggerRef.current = null;
      mm.revert();
    };
  }, [requestRender]);

  const scrollToPortals = () => {
    if (window.innerWidth < 768 && mobileTriggerRef.current && portalsRef.current) {
      const targetY = mobileTriggerRef.current.end + portalsRef.current.offsetTop - 12;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    } else {
      portalsRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      ref={pageWrapperRef}
      className="relative min-h-screen bg-white text-[#0F172A] selection:bg-[#0284C7] selection:text-white flex flex-col"
    >
      {/* 1. Hero Header Section - Starts flush at top on both mobile and desktop */}
      <section className="pt-5 pb-2 px-4 md:pt-14 md:pb-8 md:px-8 text-center flex flex-col items-center bg-gradient-to-b from-[#EFF6FF] via-[#F8FAFC] to-white relative z-10">
        {/* Header Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 md:px-4 md:py-1.5 rounded-full bg-blue-50 border border-[#BAE6FD] mb-3 md:mb-6 shadow-xs">
          <span className="w-2 h-2 md:w-2.5 md:h-2.5 rounded-full bg-[#0284C7] animate-ping"></span>
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-[#0369A1] font-display">
            Rajalakshmi Institute of Technology
          </span>
        </div>

        {/* Brand Headline */}
        <h1 className="text-[1.85rem] leading-[1.12] sm:text-4xl md:text-6xl font-black text-[#0F172A] tracking-tight font-display mb-2.5 md:mb-4">
          Next-Gen Campus <br />
          <span className="bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#38BDF8] bg-clip-text text-transparent">
            Smart Transit Network
          </span>
        </h1>

        <p className="text-[#475569] text-xs sm:text-sm md:text-base max-w-xl mb-1 md:mb-6 font-medium leading-relaxed">
          Real-time GPS bus radar, automated arrival notifications, live speedometers, and fleet management for all official RIT transit corridors.
        </p>

        {/* Desktop Scroll Guide Pill */}
        <div className="hidden md:inline-flex items-center gap-2 text-xs font-bold text-[#0369A1] bg-white border border-[#BAE6FD] px-4 py-2 rounded-full shadow-xs">
          <span className="animate-bounce">↓</span>
          <span>Scroll down to experience the journey</span>
        </div>
      </section>

      {/* 2. Clean GSAP ScrollTrigger Canvas Stage */}
      <section
        ref={stageRef}
        className="w-full md:h-screen bg-white flex flex-col items-center justify-center relative overflow-hidden pt-1 pb-2 md:py-0"
      >
        <div className="w-full aspect-[1460/855] md:aspect-auto md:h-full md:max-w-6xl mx-auto flex items-center justify-center px-0 md:p-6">
          <canvas
            ref={canvasRef}
            className="w-full h-full block touch-pan-y"
            style={{ maxWidth: '100%', maxHeight: '100%' }}
          />
        </div>
      </section>

      {/* Mobile Compact Scroll Cue */}
      <div className="md:hidden px-5 pt-2 pb-4 bg-white flex items-center justify-center gap-3 text-center">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0369A1] bg-[#F8FAFC] border border-[#BAE6FD] px-3.5 py-1.5 rounded-full shadow-xs">
          <span className="animate-bounce">↓</span>
          <span>Scroll to watch chase</span>
        </div>
        <button
          type="button"
          onClick={scrollToPortals}
          className="text-xs font-bold text-[#475569] hover:text-[#0284C7] underline underline-offset-4 transition-colors"
        >
          Jump to Portals
        </button>
      </div>

      {/* 3. Portals Section - Flows immediately after mobile cue with zero blank gap */}
      <section
        ref={portalsRef}
        id="portals-section"
        className="pt-4 pb-14 md:py-24 px-4 md:px-8 bg-gradient-to-b from-white via-[#F8FAFC] to-[#EFF6FF] relative z-20"
      >
        <div className="max-w-5xl mx-auto flex flex-col items-center">
          <div className="text-center mb-8 md:mb-12">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#0369A1] bg-sky-50 px-3.5 py-1.5 rounded-full border border-[#BAE6FD]">
              Direct Access Portals
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#0F172A] font-display mt-3 md:mt-4">
              Select Your Transit Portal
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-2 max-w-lg mx-auto">
              Live GPS tracking for commuters, real-time telemetry streaming for drivers, and fleet supervision for administrators.
            </p>
          </div>

          {/* 3-Column Role Cards Grid */}
          <div className="grid md:grid-cols-3 gap-4 md:gap-6 w-full text-left">
            {roles.map((r) => (
              <Link
                key={r.key}
                to={`/${r.key}`}
                className="group relative p-6 md:p-7 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#38BDF8] transition-all duration-300 flex flex-col justify-between hover:-translate-y-1 shadow-sm hover:shadow-xl hover:shadow-[#0284C7]/10 active:scale-[0.98]"
              >
                <div>
                  <div className="flex items-center justify-between mb-5 md:mb-6">
                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center group-hover:scale-105 group-hover:bg-blue-50 transition-all">
                      {r.icon}
                    </div>
                    <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full border ${r.badgeColor}`}>
                      {r.tag}
                    </span>
                  </div>

                  <h3 className="text-lg md:text-xl font-bold text-[#0F172A] mb-2 font-display group-hover:text-[#0284C7] transition-colors">
                    {r.title}
                  </h3>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {r.desc}
                  </p>
                </div>

                <div className="mt-6 md:mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 group-hover:text-[#0284C7] transition-colors">
                  <span>Enter Portal</span>
                  <span className="text-base group-hover:translate-x-1.5 transition-transform">→</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Official RIT Campus Footer */}
          <div className="mt-12 md:mt-16 text-center text-xs text-[#475569] border-t border-[#E2E8F0] pt-8 w-full max-w-2xl">
            <p className="font-bold text-[#0F172A]">Rajalakshmi Institute of Technology</p>
            <p className="mt-1">Chennai - Bangalore Highway, Kuthambakkam, Poonamallee, Chennai - 600 124</p>
          </div>
        </div>
      </section>
    </div>
  );
}
