import { writeFile } from "node:fs/promises"
import { chromium } from "playwright-core"

const port = Number(process.argv[2] ?? 8000)
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : "chrome",
})

try {
  const page = await browser.newPage({
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1344, height: 660 },
    deviceScaleFactor: 1.5,
    reducedMotion: "reduce",
  })
  page.setDefaultTimeout(10000)
  const images = new Map()
  for (const name of ["Library", "Laboratory"]) {
    const path = name.toLowerCase()
    await page.goto("/" + path)
    const navigation = page.getByRole("navigation", { name: name + " sections" })
    await navigation.getByRole("link").first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    images.set(path, await page.screenshot({ fullPage: true, animations: "disabled" }))
  }

  // Capture both pages before replacing either image.
  for (const [path, image] of images) {
    await writeFile(new URL(path + ".png", import.meta.url), image)
  }
} finally {
  await browser.close()
}
