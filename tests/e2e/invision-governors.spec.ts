import { expect, test } from "@playwright/test";

for (const { active, openingRoster, width, activeEstimate } of [
  { active: 1, openingRoster: 6, width: 1440 },
  { active: 0, openingRoster: null, width: 390 },
  { active: 7, openingRoster: 6, width: 375, activeEstimate: "snapshot" },
  { active: 7, openingRoster: null, width: 1280, activeEstimate: "bootstrap" },
]) {
  test(`Invision distinguishes Active Governors and the opening roster at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/api/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/api/me") {
        return route.fulfill({ json: { authenticated: false } });
      }
      if (path === "/api/invision") {
        return route.fulfill({
          json: {
            governanceState: {
              label: "Thin Mandate Republic",
              governors: {
                era: 9,
                active,
                total: 7,
                openingRoster,
                activeEstimate,
              },
              metrics: [
                { label: "Legitimacy", value: "100%" },
                { label: "Stability", value: "45%" },
                { label: "Decentralization", value: "63%" },
                { label: "Governor coverage", value: `${active} / 7` },
              ],
            },
            economicIndicators: [],
            riskSignals: [],
          },
        });
      }
      return route.fulfill({ json: { items: [] } });
    });

    await page.goto("/app/invision");
    for (const [label, value] of [
      ["Governor coverage", `${active} / 7`],
      ["Total Governors", "7"],
      [
        activeEstimate ? "Estimated Active Governors" : "Active Governors",
        String(active),
      ],
      ["Era 9 opening roster", String(openingRoster ?? "Unavailable")],
    ]) {
      const tile = page.locator(".glassy-compact-metric").filter({
        has: page.getByText(label, { exact: true }),
      });
      await expect(tile.getByText(value, { exact: true })).toBeVisible();
    }
    if (activeEstimate) {
      await expect(
        page.getByText(
          activeEstimate === "snapshot"
            ? /saved era count/
            : /assumes all current Governors/,
        ),
      ).toBeVisible();
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}
