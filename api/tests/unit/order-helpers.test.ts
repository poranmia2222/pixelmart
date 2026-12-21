import { describe, expect, it } from "vitest";

import {
  calculateOrderAmounts,
  extensionForFileType,
} from "../../src/modules/orders/order.service.js";

describe("calculateOrderAmounts", () => {
  it("splits exact multiples of 10 cleanly as 10% platform fee and 90% seller earning", () => {
    expect(calculateOrderAmounts(1000)).toEqual({
      platformFee: 100,
      sellerEarning: 900,
    });
    expect(calculateOrderAmounts(10000)).toEqual({
      platformFee: 1000,
      sellerEarning: 9000,
    });
    expect(calculateOrderAmounts(0)).toEqual({
      platformFee: 0,
      sellerEarning: 0,
    });
  });

  it("rounds half-up in integer minor units while preserving platformFee + sellerEarning === totalAmount", () => {
    const cases = [
      { total: 1, fee: 0, earning: 1 },
      { total: 4, fee: 0, earning: 4 },
      { total: 5, fee: 1, earning: 4 },
      { total: 99, fee: 10, earning: 89 },
      { total: 104, fee: 10, earning: 94 },
      { total: 105, fee: 11, earning: 94 },
      { total: 999, fee: 100, earning: 899 },
      { total: 1999, fee: 200, earning: 1799 },
      { total: 2555, fee: 256, earning: 2299 },
    ];

    for (const c of cases) {
      const result = calculateOrderAmounts(c.total);
      expect(result).toEqual({
        platformFee: c.fee,
        sellerEarning: c.earning,
      });
      expect(Number.isInteger(result.platformFee)).toBe(true);
      expect(Number.isInteger(result.sellerEarning)).toBe(true);
      expect(result.platformFee + result.sellerEarning).toBe(c.total);
    }
  });

  it("rejects negative and non-integer amounts", () => {
    expect(() => calculateOrderAmounts(-100)).toThrow();
    expect(() => calculateOrderAmounts(19.99)).toThrow();
    expect(() => calculateOrderAmounts(Number.NaN)).toThrow();
  });
});

describe("extensionForFileType", () => {
  it("maps common MIME types to clean file extensions", () => {
    expect(extensionForFileType("application/zip")).toBe("zip");
    expect(extensionForFileType("application/x-zip-compressed")).toBe("zip");
    expect(extensionForFileType("application/pdf")).toBe("pdf");
    expect(extensionForFileType("application/pdf; charset=utf-8")).toBe("pdf");
    expect(extensionForFileType("application/json")).toBe("json");
    expect(extensionForFileType("image/jpeg")).toBe("jpg");
    expect(extensionForFileType("image/svg+xml")).toBe("svg");
    expect(extensionForFileType("text/plain")).toBe("txt");
    expect(
      extensionForFileType(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      )
    ).toBe("docx");
  });

  it("handles bare extensions, unknown MIME types, and empty values", () => {
    expect(extensionForFileType("zip")).toBe("zip");
    expect(extensionForFileType(".fig")).toBe("fig");
    expect(extensionForFileType("application/x-blender")).toBe("blender");
    expect(extensionForFileType("")).toBe("file");
  });
});
