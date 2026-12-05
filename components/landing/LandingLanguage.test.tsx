// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LandingLanguageProvider, useLandingLanguage } from "@/components/landing/LandingLanguage";

function Probe() {
  const { language, setLanguage } = useLandingLanguage();
  return (
    <>
      <span data-testid="lang">{language}</span>
      <button onClick={() => setLanguage("en")}>EN</button>
      <button onClick={() => setLanguage("vi")}>VI</button>
    </>
  );
}

const mount = () =>
  render(
    <LandingLanguageProvider>
      <Probe />
    </LandingLanguageProvider>
  );

describe("LandingLanguageProvider", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("defaults to Vietnamese", () => {
    mount();
    expect(screen.getByTestId("lang").textContent).toBe("vi");
    expect(document.documentElement.lang).toBe("vi");
  });

  it("uses the language saved by a previous visit", () => {
    localStorage.setItem("weavecarbon_language", "en");
    mount();
    expect(screen.getByTestId("lang").textContent).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });

  it("switching language updates the page and persists the choice", () => {
    mount();
    fireEvent.click(screen.getByText("EN"));
    expect(screen.getByTestId("lang").textContent).toBe("en");
    expect(localStorage.getItem("weavecarbon_language")).toBe("en");
    fireEvent.click(screen.getByText("VI"));
    expect(screen.getByTestId("lang").textContent).toBe("vi");
  });
});
