import { test, expect } from "@playwright/test";
const bookingId = "68da59f4d25bd600191644f9";
const widgetId = "68d95b23f9921f00197af679";
for (const width of [320, 390, 768, 1440, 1920]) {
  test(`landing at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width === 1920 ? 1440 : 900 });
    await page.route("https://script.marquiz.ru/v2.js", (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `window.quizCalls=[];window.Marquiz={init:o=>quizCalls.push(["init",o]),add:o=>quizCalls.push(o),showModal:id=>quizCalls.push(["open",id])};`,
      }),
    );
    await page.goto("/");
    await expect
      .poll(() => page.evaluate(() => window.quizCalls?.length))
      .toBe(3);
    const calls = await page.evaluate(() => window.quizCalls);
    const messengers = page.locator('a[href*="t.me/"], a[href*="wa.me/"]');
    await expect(messengers).toHaveCount(4);
    for (const link of await messengers.all()) {
      expect((await link.textContent()).trim()).toMatch(
        /^(Telegram|WhatsApp)$/,
      );
      expect(
        await link.evaluate((a) => !!a.closest("header nav, #contacts")),
      ).toBe(true);
    }
    expect(calls[0][1]).toMatchObject({
      id: bookingId,
      autoOpen: 40,
      openOnExit: true,
    });
    expect(calls[1]).toEqual([
      "Inline",
      {
        id: bookingId,
        buttonText: "«Старт»",
        bgColor: "#ffb13b",
        textColor: "#1d2529",
        rounded: false,
        shadow: false,
        blicked: false,
        fixed: false,
        buttonOnMobile: false,
        disableOnMobile: false,
        symbolIconId: "native",
        symbolMode: "icon",
        emojiPack: "standard",
        fullWidth: false,
      },
    ]);
    expect(calls[2][1]).toMatchObject({
      id: widgetId,
      position: "left",
      delay: 10,
      autoOpen: 15,
    });
    await page.evaluate(() => document.fonts.ready);
    const brandSize = await page
      .locator("header .brand")
      .evaluate((el) => getComputedStyle(el).fontSize);
    await expect(page.locator("header nav a").first()).toHaveCSS(
      "font-size",
      brandSize,
    );
    await expect(
      page.locator(
        "#symptoms .symptom-art svg[fill='none'][stroke-width='1.65']",
      ),
    ).toHaveCount(6);
    await expect(page.locator("#warranty .warranty-list li")).toHaveCount(4);
    await expect(page.locator("#brands-title")).toHaveText(
      "Ремонт коробок передач всех марок",
    );
    await expect(page.locator("#benefits article.workshop-card")).toHaveCount(
      8,
    );
    await expect(
      page.locator("#benefits a, #benefits [data-quiz]"),
    ).toHaveCount(0);
    const gaps = await page
      .locator(".service-list")
      .evaluate((el) => [
        getComputedStyle(el).rowGap,
        getComputedStyle(el).columnGap,
      ]);
    expect(gaps[0]).toBe(gaps[1]);
    await expect(page.locator("#reviews")).toHaveCSS(
      "background-color",
      "rgb(242, 244, 244)",
    );
    if (width >= 971) {
      const rail = await page.locator(".cards li").nth(2).boundingBox();
      for (const selector of [
        ".service-list li:nth-child(3)",
        ".symptoms .section-head p",
      ]) {
        const box = await page.locator(selector).boundingBox();
        expect(Math.abs(box.x - rail.x)).toBeLessThan(1);
      }
      const fields = await page.locator(".check-fields").boundingBox();
      const steps = await page.locator("#process .steps").boundingBox();
      expect(Math.abs(fields.x - steps.x)).toBeLessThan(1);
      const contract = await page.locator("#warranty li").nth(2).boundingBox();
      const towing = await page.locator("#benefits li").nth(1).boundingBox();
      const stock = await page.locator("#benefits li").last().boundingBox();
      for (const reference of [contract, towing, stock])
        expect(Math.abs(steps.x - reference.x)).toBeLessThan(1);
      const left = await page.locator("#check-title").boundingBox();
      for (const selector of ["#workshop .section-intro", ".check-result"]) {
        const box = await page.locator(selector).boundingBox();
        expect(Math.abs(left.x - box.x)).toBeLessThan(1);
      }
      const lines = await page
        .locator("#workshop .section-intro")
        .evaluate(
          (el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
        );
      expect(lines).toBeLessThan(3.1);
    }
    const timerBox = await page.locator(".countdown").boundingBox();
    const artBox = await page.locator(".offer-art").boundingBox();
    expect(timerBox.x + timerBox.width).toBeLessThanOrEqual(artBox.x);
    for (const title of await page.locator("#symptoms .cards h3").all()) {
      const lines = await title.evaluate(
        (el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
      );
      expect(lines).toBeLessThan(1.05);
    }
    const headings = await page
      .locator("main section h2")
      .evaluateAll((nodes) =>
        nodes.map((node) => ({
          size: getComputedStyle(node).fontSize,
          height: node.getBoundingClientRect().height,
          line: parseFloat(getComputedStyle(node).lineHeight),
        })),
      );
    expect(new Set(headings.map((h) => h.size)).size).toBe(1);
    if (width >= 768)
      expect(headings[2].height).toBeLessThan(headings[2].line + 1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.screenshot({
      path: testInfo.outputPath("landing.jpg"),
      type: "jpeg",
      fullPage: true,
    });
    const toggle = page.getByRole("button", { name: "Меню", exact: true });
    const nav = page.locator("#header-nav");
    const openMenu = async () => {
      if (width <= 1000 && !(await nav.isVisible())) await toggle.click();
    };
    if (width <= 1000) {
      await expect(nav).toBeHidden();
      await openMenu();
      const boxes = [];
      for (const name of ["Telegram", "WhatsApp"]) {
        const messenger = nav.getByRole("link", { name });
        const contact = page.locator("#contacts").getByRole("link", { name });
        await expect(messenger).toBeVisible();
        await expect(messenger).toHaveAttribute(
          "href",
          await contact.getAttribute("href"),
        );
        await expect(messenger).toHaveCSS(
          "border",
          await contact.evaluate((el) => getComputedStyle(el).border),
        );
        boxes.push(await messenger.boundingBox());
      }
      expect(boxes[0].y).toBe(boxes[1].y);
      expect(Math.abs(boxes[0].width - boxes[1].width)).toBeLessThan(1);
      expect(boxes[0].x + boxes[0].width).toBeLessThan(boxes[1].x);

      await page.keyboard.press("Escape");
      await expect(toggle).toBeFocused();
      await expect(nav).toBeHidden();
    }
    const heroBox = await page.locator(".hero").boundingBox();
    const photoBox = await page.locator(".hero-photo").boundingBox();
    expect(photoBox.x).toBeGreaterThanOrEqual(0);
    expect(photoBox.x + photoBox.width).toBeLessThanOrEqual(width + 1);
    if (width <= 760)
      expect(
        Math.abs(photoBox.x + photoBox.width / 2 - width / 2),
      ).toBeLessThan(1);
    if (width === 1920)
      expect(heroBox.y + heroBox.height).toBeLessThanOrEqual(1440);
    await openMenu();
    await page.locator("header [data-quiz]").click();
    for (const name of [
      "Записаться на диагностику",
      "Описать проблему",
      "Записаться — Диагностика коробки",
      "Записаться — Ремонт АКПП",
    ]) {
      await page.getByRole("link", { name, exact: true }).click();
    }
    expect(await page.evaluate(() => window.quizCalls.slice(3))).toEqual(
      Array(5).fill(["open", bookingId]),
    );
    if (width === 1440) {
      for (const action of await page
        .locator("a.primary, a[data-quiz]")
        .all()) {
        await expect(action).toHaveAttribute(
          "href",
          "https://quiz.marquiz.ru/" + bookingId,
        );
        const before = await page.evaluate(() => window.quizCalls.length);
        await action.click();
        expect(await page.evaluate(() => window.quizCalls.slice(-1))).toEqual([
          ["open", bookingId],
        ]);
        expect(await page.evaluate(() => window.quizCalls.length)).toBe(
          before + 1,
        );
      }
    }
    await page.getByRole("link", { name: "Посмотреть симптомы" }).click();
    await expect(page).toHaveURL(/#symptoms$/);
    const pinnedHeader = await page.locator("header").boundingBox();
    expect(pinnedHeader.y).toBe(0);
    const symptomsBox = await page.locator("#symptoms").boundingBox();
    expect(symptomsBox.y).toBeGreaterThanOrEqual(pinnedHeader.height);
    await expect(page.locator("#symptoms li")).toHaveCount(6);
    await openMenu();
    await page.getByRole("link", { name: "Услуги", exact: true }).click();
    if (width <= 1000) await expect(nav).toBeHidden();
    await expect(page.locator("#services li")).toHaveCount(6);
    const card = page.locator(".service-list a").first();
    const picture = card.locator("img");
    await card.scrollIntoViewIfNeeded();
    await expect
      .poll(() => picture.evaluate((img) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(
      page.locator("#services.teeth + .quiz-wrap + #symptoms"),
    ).toHaveCount(1);
    const isRevealed = (img) =>
      Math.abs(
        new DOMMatrix(getComputedStyle(img).transform).m41 /
          img.getBoundingClientRect().width -
          0.03,
      ) < 0.005;
    for (const service of await page.locator(".workshop-card").all()) {
      await service.hover();
      await expect(service.locator("p")).toHaveCSS("color", "rgb(21, 27, 31)");
      await expect
        .poll(() => service.locator("img").evaluate(isRevealed))
        .toBe(true);
      expect(
        await service.evaluate(
          (el) =>
            el.querySelector("p").getBoundingClientRect().bottom <=
            el.querySelector("img").getBoundingClientRect().top,
        ),
      ).toBe(true);
    }
    await page.mouse.move(0, 0);
    await card.focus();
    await page.keyboard.press("Tab");
    await expect
      .poll(() =>
        page
          .locator(".service-list a")
          .nth(1)
          .locator("img")
          .evaluate(isRevealed),
      )
      .toBe(true);
    await expect(page.locator("#quiz")).toHaveCSS(
      "background-color",
      "rgb(255, 255, 255)",
    );
    await expect(page.locator(".hero + .stats-band dd")).toHaveCount(4);
    await expect(page.locator("#symptoms + #team + #warranty")).toHaveCount(1);
    const titleSizes = await page
      .locator(
        ".cards h3,.service-list h3,.steps h3,.price-group h3,#benefits h3",
      )
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).font));
    expect(new Set(titleSizes).size).toBe(1);
    const groups = await page
      .locator(".price-group")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect(groups[0] === groups[1]).toBe(width >= 768);
    await expect(page.locator("header")).not.toContainText("Выхино");
    await expect(page.locator("#quiz .quiz-end-art")).toBeVisible();
    if (width > 760) {
      const hero = await page.locator(".hero").boundingBox();
      const photo = await page.locator(".hero-photo").boundingBox();
      const intro = await page.locator(".hero .intro").boundingBox();
      expect(photo.y - hero.y).toBeGreaterThan(24);
      expect(photo.x - intro.x - intro.width).toBeGreaterThan(16);
      expect(photo.y + photo.height).toBeLessThanOrEqual(
        hero.y + hero.height + 1,
      );
    }
    const art = await page.locator(".quiz-boundary-art").boundingBox();
    expect(Math.abs(art.x)).toBeLessThan(1);
    for (const [selector, limit] of [
      ["#hero-title", 2],
      [".intro p", 3],
      [".client-paths article:first-child p", 3],
      [".client-paths article:last-child p", 3],
    ]) {
      const lines = await page
        .locator(selector)
        .evaluate((el) =>
          Math.round(
            el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
          ),
        );
      expect(lines, selector).toBeLessThanOrEqual(limit);
    }
    const servicesBox = await page.locator(".service-list").boundingBox();
    expect(art.y).toBeLessThan(servicesBox.y + servicesBox.height);
    await expect(page.locator("#symptoms.teeth")).toHaveCount(1);
    const prices = await page.locator(".price-group").nth(1).boundingBox();
    const client = await page
      .locator(".client-paths article")
      .nth(1)
      .boundingBox();
    expect(Math.abs(client.x - prices.x)).toBeLessThan(1);
    if (width > 760) {
      const steps = await page.locator("#process .steps").boundingBox();
      expect(Math.abs(prices.x - steps.x)).toBeLessThan(1);
    } else {
      await openMenu();
      const shell = await page.locator("header .shell").boundingBox();
      for (const button of await page
        .locator(
          "a.primary,a.secondary:not(.menu-contacts a),.diagnostic .secondary",
        )
        .all()) {
        const box = await button.boundingBox();
        expect(Math.abs(box.x - shell.x)).toBeLessThan(1);
        expect(Math.abs(box.width - shell.width)).toBeLessThan(1);
      }
    }
    expect(Math.abs(client.width - prices.width)).toBeLessThan(1);
    await expect(
      page.locator("#process.teeth, #corporate.teeth, #offer.teeth"),
    ).toHaveCount(0);
    for (const text of await page
      .locator("#review-slides blockquote")
      .allTextContents()) {
      expect(text).toMatch(/^«[^«].*[^»]»$/s);
    }
    const headerAction = page.locator("header [data-quiz]");
    await openMenu();
    await headerAction.hover();
    await expect(headerAction).toHaveCSS(
      "background-color",
      "rgb(255, 189, 0)",
    );
    const arrow = page.getByRole("button", { name: "Следующий отзыв" });
    await expect(arrow).toHaveCSS("background-color", "rgb(255, 177, 59)");
    await arrow.hover();
    await expect(arrow).toHaveCSS("background-color", "rgb(255, 189, 0)");
    const circle = await arrow.boundingBox();
    const glyph = await arrow.locator("svg").boundingBox();
    for (const [axis, dimension] of [
      ["x", "width"],
      ["y", "height"],
    ]) {
      expect(
        Math.abs(
          circle[axis] +
            circle[dimension] / 2 -
            glyph[axis] -
            glyph[dimension] / 2,
        ),
      ).toBeLessThan(1);
    }
    const reviewHeight = await page
      .locator("#reviews")
      .evaluate((el) => el.clientHeight);
    await page.getByRole("button", { name: "Предыдущий отзыв" }).click();
    await expect(
      page.locator("#reviews figure:visible figcaption"),
    ).toContainText("Вера");
    await page.getByRole("button", { name: "Следующий отзыв" }).click();
    await expect(
      page.locator("#reviews figure:visible figcaption"),
    ).toContainText("Светлана");
    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", { name: "Следующий отзыв" }).click();
      expect(
        await page.locator("#reviews").evaluate((el) => el.clientHeight),
      ).toBe(reviewHeight);
    }
    await expect(page.locator("#reviews figcaption img")).toHaveCount(8);
    await expect(page.locator("#offer [role=timer] b")).toHaveCount(3);
    await expect(page.locator("#offer [role=timer]")).toBeVisible();
    await expect(page.locator("#reviews .sample-note")).toHaveCount(0);
    await expect(page.locator(".client-paths article")).toHaveCount(2);
    await expect(
      page.locator(".marque-track ul:first-child li img"),
    ).toHaveCount(36);
    await expect(page.locator(".benefit-list .service-part")).toHaveCount(8);
    if (width >= 971) {
      const field = await page.locator("#check-make").boundingBox();
      const card = await page.locator(".service-list li").first().boundingBox();
      expect(Math.abs(field.width - card.width)).toBeLessThan(1);
    }
    await page.locator("#check-make").click();
    await expect(page.locator("#check-make")).toHaveCSS(
      "appearance",
      "base-select",
    );
    await page.keyboard.press("Escape");
    await page.locator("#check-make").selectOption("acura");
    await page.locator("#check-model").selectOption("ILX");
    await page.locator("#check-symptom").selectOption("0");
    await page.locator("#check-detail").selectOption("0");
    await expect(page.locator(".check-summary")).toContainText("ILX");
    await expect(page.locator(".check-advice")).toContainText("двигателя");
    await page.locator("#check-make").selectOption("ford");
    await expect(page.locator("#check-detail")).toBeDisabled();
    await expect(page.locator(".check-price")).toBeHidden();
    await expect(page.locator("#process li")).toHaveCount(5);
    await expect(page.locator("#faq details")).toHaveCount(5);
    const faqItem = page.locator("#faq details").nth(1);
    await faqItem.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(faqItem.locator("p").first()).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(faqItem.locator("p").first()).toBeHidden();
    await expect(
      page
        .locator("#contacts")
        .getByRole("link", { name: "WhatsApp", exact: true }),
    ).toHaveAttribute("href", "https://wa.me/79253097204");
  });
}
test("provider unavailable leaves a direct booking link", async ({ page }) => {
  await page.route("https://script.marquiz.ru/v2.js", (route) => route.abort());
  await page.route("https://quiz.marquiz.ru/**", (route) =>
    route.fulfill({ body: "Test quiz" }),
  );
  await page.goto("/");
  await page
    .getByRole("link", { name: "Записаться на диагностику", exact: true })
    .click();
  await expect(page).toHaveURL("https://quiz.marquiz.ru/" + bookingId);
});

test("desktop tread, booking button widths and repair duration", async ({
  page,
}) => {
  await page.route("https://script.marquiz.ru/**", (r) => r.abort());
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const height of [720, 768, 900]) {
    await page.setViewportSize({ width: 1440, height });
    const services = await page.locator("#services").boundingBox();
    expect(services.y).toBeLessThan(height - 1);
  }
  for (const [selector, width] of [
    ["a.primary:not(.primary-wide)", 260],
    ["a.primary-wide", 350],
  ]) {
    for (const action of await page.locator(selector).all())
      expect((await action.boundingBox()).width).toBe(width);
  }
  expect(await page.locator(".intro p").textContent()).toContain(
    "от\u00a02\u00a0часов",
  );
});
