import { describe, expect, it } from "vitest";
import { marketOfCountry } from "./marketOfCountry";

describe("marketOfCountry", () => {
  it("maps destination countries to the logistics market filter", () => {
    expect(marketOfCountry("Japan")).toBe("jp");
    expect(marketOfCountry("Netherlands")).toBe("eu");
    expect(marketOfCountry("Hà Lan")).toBe("eu");
    expect(marketOfCountry("United States")).toBe("us");
    expect(marketOfCountry("South Korea")).toBe("kr");
    expect(marketOfCountry("Việt Nam")).toBe("viet");
    expect(marketOfCountry("Vietnam")).toBe("viet");
    expect(marketOfCountry("Australia")).toBeNull();
    expect(marketOfCountry(null)).toBeNull();
  });
});
