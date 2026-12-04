"use client";

import React from "react";
import DemoModeBanner from "@/components/demo/DemoModeBanner";
import { useDemo } from "@/components/demo/DemoProvider";

export default function B2BDemoBannerSlot() {
  const { resetDemo } = useDemo();
  return <DemoModeBanner mode="b2b" variant="inline" onReset={resetDemo} />;
}
