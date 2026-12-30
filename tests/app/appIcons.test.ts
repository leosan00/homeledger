import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const publicDir = path.join(__dirname, "../../public");

type ManifestIcon = { src: string; sizes: string; type: string; purpose?: string };

function readManifest(): { icons: ManifestIcon[] } {
  return JSON.parse(readFileSync(path.join(publicDir, "manifest.json"), "utf8"));
}

/** Width and height from a PNG's IHDR chunk. */
function pngSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe("app icons", () => {
  const { icons } = readManifest();

  it("points every manifest icon at a file that exists with the declared size", () => {
    for (const icon of icons) {
      const file = path.join(publicDir, icon.src);
      expect(existsSync(file)).toBe(true);
      if (icon.type === "image/png") {
        const [w, h] = icon.sizes.split("x").map(Number);
        expect(pngSize(file)).toEqual({ width: w, height: h });
      }
    }
  });

  it("ships a 512px maskable icon and keeps every png small", () => {
    expect(icons).toContainEqual(
      expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
    );
    for (const icon of icons.filter((i) => i.type === "image/png")) {
      expect(readFileSync(path.join(publicDir, icon.src)).length).toBeLessThan(160_000);
    }
  });

  it("has the svg source, the apple touch icon and the favicon", () => {
    expect(existsSync(path.join(publicDir, "icons/icon.svg"))).toBe(true);
    expect(pngSize(path.join(publicDir, "icons/apple-touch-icon.png"))).toEqual({
      width: 180,
      height: 180,
    });
    expect(existsSync(path.join(__dirname, "../../src/app/favicon.ico"))).toBe(true);
  });
});
