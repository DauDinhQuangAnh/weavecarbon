import { describe, expect, it } from "vitest";
import { inferHubCountry, type AddressData } from "./TransportClient";

const addr = (country: string, lat: string, lng: string): AddressData => ({
  streetAddress: "",
  aptSuite: "",
  city: "",
  state: "",
  zipPostcode: "",
  country,
  lat,
  lng
});

describe("inferHubCountry", () => {
  const origin = addr("Vietnam", "10.8334", "106.7173");
  const destination = addr("Netherlands", "51.8732", "4.5631");

  it("gives a port near the origin the origin country", () => {
    expect(inferHubCountry(addr("", "10.7696", "106.7605"), origin, destination)).toBe("Vietnam");
  });

  it("gives a port near the destination the destination country", () => {
    expect(inferHubCountry(addr("", "51.95", "4.14"), origin, destination)).toBe("Netherlands");
  });

  it("leaves a far transit hub blank instead of guessing", () => {
    expect(inferHubCountry(addr("", "14.912", "96.564"), origin, destination)).toBe("");
  });

  it("leaves the country blank without coordinates", () => {
    expect(inferHubCountry(addr("", "", ""), origin, destination)).toBe("");
  });
});
