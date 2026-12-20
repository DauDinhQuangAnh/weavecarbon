"use client";

import React from "react";
import DemoModeBanner from "@/components/demo/DemoModeBanner";
import { useDemo } from "@/components/demo/DemoProvider";
import { useOptionalDemoAutoPlay } from "@/components/demo/autoPlay/DemoAutoPlayContext";

export default function B2BDemoBannerSlot() {
  const { resetDemo } = useDemo();
  const autoPlay = useOptionalDemoAutoPlay();

  return (
    <DemoModeBanner
      mode="b2b"
      variant="inline"
      onReset={resetDemo}
      onStartAutoPlay={autoPlay?.startAutoPlay}
      autoPlayActive={autoPlay?.isPlaying ?? false}
    />
  );
}
