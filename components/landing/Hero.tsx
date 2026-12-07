"use client";

import { Button } from "@/components/ui/button";
import { motion, useInView } from "motion/react";
import { ArrowRight, Shield } from "lucide-react";
import dynamic from "next/dynamic";
import UserTypeDialog from "./UserTypeDialog";
import Link from "next/link";
import { useLandingLanguage, useLandingT } from "./LandingLanguage";
import Waves from "../icons/Waves";
import { useEffect, useRef, useState } from "react";
import { useReducedEffects } from "@/hooks/useReducedEffects";

// Nền tĩnh hiển thị trong lúc tải hiệu ứng 3D, để khung hình đầu trên desktop không bị trống.
const HeroStaticBackdrop = () => (
  <>
    <div className="absolute top-16 left-20 h-96 w-96 rounded-full bg-primary/40 opacity-40 blur-2xl" />
    <div className="absolute top-1/4 right-20 h-80 w-80 rounded-full bg-accent/40 opacity-40 blur-2xl" />
  </>
);

const DesktopLeafHero = dynamic(() => import("./LeafHero3D"), {
  ssr: false,
  loading: () => <HeroStaticBackdrop />,
});

const Hero = () => {
  const [showUserTypeDialog, setShowUserTypeDialog] = useState(false);
  const [isDesktopHero, setIsDesktopHero] = useState(false);
  const heroRef = useRef<HTMLElement | null>(null);
  const { language } = useLandingLanguage();
  const t = useLandingT("hero");
  const reducedEffects = useReducedEffects();
  const isHeroInView = useInView(heroRef, { amount: 0.15 });
  const trustText = t("trust");

  useEffect(() => {
    const syncViewport = () => {
      setIsDesktopHero(window.innerWidth >= 1024);
    };

    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  return (
    <section
      ref={heroRef}
      lang={language}
      className="relative flex w-full items-start justify-center overflow-x-clip overflow-y-hidden bg-gradient-hero pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-10 sm:pt-[calc(env(safe-area-inset-top)+6.5rem)] sm:pb-14 lg:min-h-[100svh] lg:items-center lg:pt-40 lg:pb-20"
    >
      {/* Background decorations */}
      <div className="absolute inset-0 bg-linear-to-b from-primary-foreground to-secondary overflow-hidden pointer-events-none">
        {isDesktopHero ? (
          <DesktopLeafHero />
        ) : (
          <>
            <div className="absolute top-24 right-[-18%] h-[24rem] w-[24rem] rounded-full bg-primary/20 blur-2xl sm:right-[-8%] sm:h-[28rem] sm:w-[28rem]" />
            <div className="absolute bottom-[-8%] right-[-10%] h-[20rem] w-[20rem] rounded-full border border-primary/10 bg-[radial-gradient(circle_at_30%_30%,rgba(45,69,29,0.16),rgba(45,69,29,0.06),transparent_72%)] blur-2xl sm:h-[24rem] sm:w-[24rem]" />
          </>
        )}

        {isDesktopHero ? (
          reducedEffects ? (
            // Low-power desktop: static, lighter blobs — no looping paint, no
            // giant blur-3xl layer. Keeps the composition without the GPU cost.
            <>
              <div className="absolute top-16 left-20 w-96 h-96 bg-primary/40 rounded-full blur-2xl opacity-40" />
              <div className="absolute top-1/4 right-20 w-80 h-80 bg-accent/40 rounded-full blur-2xl opacity-40" />
            </>
          ) : (
            <>
              <motion.div
                className="absolute top-16 left-20 w-96 h-96 bg-primary/50 rounded-full blur-3xl will-change-transform"
                initial={{ scale: 0.8, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 0.5 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
              <motion.div
                className="absolute top-1/4 right-20 w-80 h-80 bg-accent/50 rounded-full blur-3xl will-change-transform"
                initial={{ scale: 0.8, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 0.5 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
              />
              <motion.div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-200 h-200 bg-primary/3 rounded-full blur-3xl will-change-transform"
                initial={{ scale: 0.8, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 0.3 }}
                viewport={{ once: true }}
                transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
              />
            </>
          )
        ) : (
          <>
            <div className="absolute top-12 left-[-18%] h-52 w-52 rounded-full bg-primary/25 blur-2xl sm:left-[-10%] sm:h-64 sm:w-64" />
            <div className="absolute top-1/3 right-[-10%] h-44 w-44 rounded-full bg-accent/20 blur-2xl sm:h-56 sm:w-56" />
            <div className="absolute bottom-10 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-primary/8 blur-2xl sm:h-80 sm:w-80" />
          </>
        )}
      </div>

      <div className="container relative z-10 w-full max-w-full px-2 sm:px-6">
        <div className="mx-auto w-full max-w-[min(100%,40rem)] rounded-[28px] border border-white/60 bg-white/65 px-3 py-3 text-center shadow-[0_24px_60px_-32px_rgba(31,47,20,0.55)] backdrop-blur-md sm:max-w-[min(100%,44rem)] sm:p-6 md:max-w-4xl md:p-8 lg:mx-0 lg:rounded-none lg:border-0 lg:bg-transparent lg:py-0 lg:pr-0 lg:pl-10 lg:text-left lg:shadow-none lg:backdrop-blur-none xl:pl-14">
          {/* Badge */}
          <motion.div
            initial={false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="mb-6 inline-flex w-fit max-w-full items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-primary sm:mb-8"
          >
            <Shield className="w-4 h-4" />
            <span className="text-xs font-medium sm:text-sm">{t("badge")}</span>
          </motion.div>

          {/* Main heading */}
          <motion.h1
            initial={false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.05 }}
            className="mb-5 text-3xl font-bold leading-[1.05] tracking-tight text-foreground sm:mb-6 sm:text-4xl md:text-5xl lg:max-w-[56vw] lg:text-6xl xl:text-7xl"
          >
            {t("titleLead")}
            <span className="text-gradient-forest">{t("titleHighlight")}</span>
            {t("titleTail")}
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
            className="mb-8 text-base leading-7 text-muted-foreground sm:mb-10 sm:text-lg md:text-xl lg:max-w-2xl"
          >
            {t("subtitle")}
          </motion.p>


          {/* CTA Buttons */}
          <motion.div
            initial={false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.15 }}
            className="mb-7 flex flex-col items-stretch gap-3 sm:mb-10 sm:flex-row sm:items-center sm:gap-4 md:mb-16"
          >
            <Button
              variant="hero"
              size="xl"
              className="h-12 w-full px-6 text-base sm:h-14 sm:w-auto sm:px-10 sm:text-lg"
              onClick={() => {
                setShowUserTypeDialog(true);
              }}
            >
              {t("cta.start")}
              <ArrowRight className="w-5 h-5" />
            </Button>
            <Link
              href="/calculator"
              className="w-full sm:w-auto">
              <Button
                variant="heroOutline"
                size="xl"
                className="h-12 w-full px-6 text-base sm:h-14 sm:w-auto sm:px-10 sm:text-lg"
              >
                {t("cta.calculate")}
              </Button>
            </Link>
          </motion.div>

          {/* Trust badge */}
          <motion.p
            initial={false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.6, ease: "easeOut", delay: 0.25 }}
            className="max-w-xl text-center text-sm leading-6 text-muted-foreground md:text-left"
          >
            {trustText}
          </motion.p>
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="pointer-events-none absolute inset-x-0 top-14 z-0 flex justify-center sm:top-16 lg:top-0">
        <Waves
          animated={isDesktopHero && isHeroInView && !reducedEffects}
          className={
            isDesktopHero ?
              "block h-[20rem] w-full opacity-80 lg:h-auto lg:opacity-100" :
              "block h-[20rem] w-[155%] max-w-none opacity-100 sm:h-[22rem] sm:w-[145%] md:w-full"
          }
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-b from-transparent via-secondary/65 to-secondary md:hidden" />
      <div className="pointer-events-none absolute bottom-[-1rem] left-1/2 h-10 w-[145%] -translate-x-1/2 rounded-full bg-secondary/90 blur-3xl md:hidden" />

      {/* User Type Selection Dialog */}
      <UserTypeDialog
        open={showUserTypeDialog}
        onOpenChange={setShowUserTypeDialog}
      />
    </section>
  );
};

export default Hero;
