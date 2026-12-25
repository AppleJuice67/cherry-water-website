import { describe, expect, it } from "vitest"

import { isInAppBrowser, isIos } from "./install"

const iphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"
const mac =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15"
const android =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36"

describe("install help", () => {
  it("knows an iPhone and an iPad, but not a Mac or Android", () => {
    expect(isIos(iphone, 5)).toBe(true)
    expect(isIos(mac, 5)).toBe(true)
    expect(isIos(mac, 0)).toBe(false)
    expect(isIos(android, 5)).toBe(false)
  })

  it("knows the browsers inside Messenger and Facebook", () => {
    expect(isInAppBrowser(`${iphone} [FBAN/MessengerForiOS;FBAV/500.0]`)).toBe(true)
    expect(
      isInAppBrowser(
        "Mozilla/5.0 (Linux; Android 14; SM-A155F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/500.0]",
      ),
    ).toBe(true)
    expect(isInAppBrowser(iphone)).toBe(false)
    expect(isInAppBrowser(android)).toBe(false)
  })
})
