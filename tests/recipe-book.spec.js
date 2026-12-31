const { readFile } = require("node:fs/promises");
const { test, expect } = require("@playwright/test");
const {
  routeRecipeBook, openRecipeBook, sampleRecipes, recipeCard, editRecipe, saveRecipeEdit,
  storedRecipes, createImage, chooseImage, expectRecipeImage,
} = require("./recipe-book");

test.beforeEach(async ({ context }) => {
  await routeRecipeBook(context);
});

test("rediģētās sastāvdaļas, soļi un attēls saglabājas pēc pārlādēšanas", async ({ page }) => {
  const recipes = sampleRecipes(await createImage(page, "red"));
  const replacement = await createImage(page, "blue");
  await openRecipeBook(page, recipes);
  await editRecipe(page, "Burkānu zupa");

  await page.locator(".ingredient-amount").fill("250");
  await page.locator(".ingredient-name").fill("kartupeļi");
  await page.locator("#add-ingredient").click();
  await page.locator(".ingredient-amount").nth(1).fill("50");
  await page.locator(".ingredient-unit").nth(1).selectOption("ml");
  await page.locator(".ingredient-name").nth(1).fill("piens");
  await page.locator(".recipe-step").first().fill("Sagriezt kartupeļus.");
  await page.locator(".recipe-step").nth(1).fill("Pievienot pienu un uzvārīt.");
  await chooseImage(page, replacement);
  await saveRecipeEdit(page);

  await page.reload();
  const card = recipeCard(page, "Burkānu zupa");
  await expect(card.locator(":scope > ul > li")).toHaveText(["250 g kartupeļi", "50 ml piens"]);
  await expect(card.locator(":scope > ol > li")).toHaveText([
    "Sagriezt kartupeļus.", "Pievienot pienu un uzvārīt.",
  ]);
  await expectRecipeImage(card, replacement);
  expect((await storedRecipes(page)).map(({ id }) => id)).toEqual([101, 202]);
});

test("divās cilnēs saglabājas abu atšķirīgo recepšu labojumi", async ({ page, context }) => {
  await openRecipeBook(page, sampleRecipes());
  const second = await context.newPage();
  await openRecipeBook(second);

  await editRecipe(page, "Burkānu zupa");
  await editRecipe(second, "Rīsu putra");
  await page.locator("#notes").fill("Pirmās cilnes piezīme.");
  await second.locator("#notes").fill("Otrās cilnes piezīme.");
  await Promise.all([saveRecipeEdit(page), saveRecipeEdit(second)]);

  await page.reload();
  await expect(recipeCard(page, "Burkānu zupa")).toContainText("Pirmās cilnes piezīme.");
  await expect(recipeCard(page, "Rīsu putra")).toContainText("Otrās cilnes piezīme.");
});

test("vienas receptes konflikts patur otrās cilnes labojumus formā", async ({ page, context }) => {
  await openRecipeBook(page, sampleRecipes());
  const second = await context.newPage();
  await openRecipeBook(second);

  await editRecipe(page, "Burkānu zupa");
  await editRecipe(second, "Burkānu zupa");
  await page.locator("#recipe-name").fill("Pirmā saglabātā versija");
  await second.locator("#recipe-name").fill("Otrās cilnes melnraksts");
  await second.locator(".ingredient-name").fill("kartupeļi");
  await second.locator(".recipe-step").first().fill("Vārīt kartupeļus.");
  await saveRecipeEdit(page);

  await second.getByRole("button", { name: "Saglabāt izmaiņas" }).click();
  await expect(second.locator("#recipe-save-error")).toContainText("citā cilnē");
  await expect(second.locator("#recipe-form-title")).toHaveText("Rediģēt recepti");
  await expect(second.locator("#recipe-name")).toHaveValue("Otrās cilnes melnraksts");
  await expect(second.locator(".ingredient-name")).toHaveValue("kartupeļi");
  await expect(second.locator(".recipe-step").first()).toHaveValue("Vārīt kartupeļus.");
  expect((await storedRecipes(page))[0]).toMatchObject({
    id: 101, title: "Pirmā saglabātā versija", ingredients: sampleRecipes()[0].ingredients,
  });
});

test("atceļot rediģēšanu, atjaunojas jaunas receptes melnraksts", async ({ page }) => {
  await openRecipeBook(page, sampleRecipes());
  const image = await createImage(page, "green");
  const fields = {
    "#recipe-name": "  Melnraksts  ", "#recipe-description": "Vēl rakstu\nOtro rindu.",
    "#portions": "3", "#preparation-time": "0", "#cooking-time": "",
    "#temperature": "180", "#notes": "  Piezīme  ",
  };
  for (const [selector, value] of Object.entries(fields)) await page.locator(selector).fill(value);
  await page.locator("#category").selectOption("pamatēdiens");
  await page.locator(".ingredient-amount").fill("0");
  await page.locator(".ingredient-unit").selectOption("g");
  await page.locator(".ingredient-name").fill("  ogas  ");
  await page.locator("#add-ingredient").click();
  await page.locator(".recipe-step").fill("Sajaukt.");
  await page.locator("#add-step").click();
  await page.locator(".recipe-step").nth(1).fill("  Nogaidīt.  ");
  await chooseImage(page, image);

  await editRecipe(page, "Burkānu zupa");
  await editRecipe(page, "Rīsu putra");
  await page.getByRole("button", { name: "Atcelt rediģēšanu" }).click();

  await expect(page.locator("#recipe-form-title")).toHaveText("Pievienot jaunu recepti");
  for (const [selector, value] of Object.entries(fields)) await expect(page.locator(selector)).toHaveValue(value);
  await expect(page.locator("#category")).toHaveValue("pamatēdiens");
  await expect(page.locator(".ingredient-row")).toHaveCount(2);
  await expect(page.locator(".ingredient-amount").first()).toHaveValue("0");
  await expect(page.locator(".ingredient-unit").first()).toHaveValue("g");
  await expect(page.locator(".ingredient-name").first()).toHaveValue("  ogas  ");
  await expect(page.locator(".ingredient-amount").nth(1)).toHaveValue("");
  await expect(page.locator(".recipe-step").first()).toHaveValue("Sajaukt.");
  await expect(page.locator(".recipe-step").nth(1)).toHaveValue("  Nogaidīt.  ");
  await expect(page.locator("#image-preview")).toHaveAttribute("src", image);
  expect(await storedRecipes(page)).toEqual(sampleRecipes());
});

test("eksportēts JSON atjauno receptes ar sastāvdaļām, soļiem un attēlu", async ({ page, browser }) => {
  const image = await createImage(page, "purple");
  const recipes = sampleRecipes(image);
  await openRecipeBook(page, recipes);
  const downloadReady = page.waitForEvent("download");
  await page.getByRole("button", { name: "Eksportēt receptes JSON" }).click();
  const download = await downloadReady;
  expect(download.suggestedFilename()).toBe("receptes.json");

  const backup = {
    name: download.suggestedFilename(),
    mimeType: "application/json",
    buffer: await readFile(await download.path()),
  };
  const cleanContext = await browser.newContext();
  try {
    await routeRecipeBook(cleanContext);
    const restored = await cleanContext.newPage();
    await openRecipeBook(restored);
    expect(await storedRecipes(restored)).toEqual([]);

    const input = restored.locator("#import-recipes");
    await input.setInputFiles(backup);
    await expect(restored.locator("#recipe-backup-message")).toContainText("Importētas 2 receptes.");
    await restored.reload();
    expect(await storedRecipes(restored)).toEqual(recipes);

    const card = recipeCard(restored, "Burkānu zupa");
    await expect(card.locator(":scope > ul > li")).toHaveText(["100 g burkāni"]);
    await expect(card.locator(":scope > ol > li")).toHaveText(recipes[0].steps);
    await expectRecipeImage(card, image);

    await input.setInputFiles(backup);
    await expect(restored.locator("#recipe-backup-message")).toContainText("Izlaisti 2 ieraksti");
    await expect(restored.locator(".recipe-card")).toHaveCount(2);
  } finally {
    await cleanContext.close();
  }
});

test("eksports no vecākas cilnes satur jaunākos krātuvē saglabātos datus", async ({ page, context }) => {
  await openRecipeBook(page, sampleRecipes());
  const second = await context.newPage();
  await openRecipeBook(second);

  await editRecipe(second, "Burkānu zupa");
  await second.locator("#recipe-name").fill("Papildināta burkānu zupa");
  await second.locator("#notes").fill("Pievienot pētersīļus.");
  await saveRecipeEdit(second);

  await second.locator("#recipe-name").fill("Auzu putra");
  await second.locator("#recipe-description").fill("Brokastis.");
  await second.locator("#portions").fill("1");
  await second.locator(".ingredient-amount").fill("60");
  await second.locator(".ingredient-unit").selectOption("g");
  await second.locator(".ingredient-name").fill("auzu pārslas");
  await second.locator(".recipe-step").fill("Uzvārīt.");
  await second.getByRole("button", { name: "Saglabāt recepti", exact: true }).click();
  await expect(recipeCard(second, "Auzu putra")).toBeVisible();

  await expect(recipeCard(page, "Burkānu zupa")).toBeVisible();
  await expect(recipeCard(page, "Auzu putra")).toHaveCount(0);
  const downloadReady = page.waitForEvent("download");
  await page.getByRole("button", { name: "Eksportēt receptes JSON" }).click();
  const download = await downloadReady;
  expect(download.suggestedFilename()).toBe("receptes.json");

  const exported = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(exported.recipes).toEqual(await storedRecipes(second));
  expect(exported.recipes.map(({ title }) => title)).toEqual([
    "Papildināta burkānu zupa", "Rīsu putra", "Auzu putra",
  ]);
});

test("pēc krātuves piekļuves atjaunošanās receptes var ielādēt vēlreiz", async ({ page }) => {
  const recipes = sampleRecipes();
  await openRecipeBook(page, recipes);
  await page.addInitScript(() => {
    const getItem = Storage.prototype.getItem;
    window.recipeStorageReadable = false;
    Storage.prototype.getItem = function (key) {
      if (key === "recipes" && !window.recipeStorageReadable) {
        throw new DOMException("Test blocked storage read", "SecurityError");
      }
      return getItem.call(this, key);
    };
  });

  await page.reload();
  const notice = page.locator("#recipe-recovery-message");
  const retry = page.getByRole("button", { name: "Mēģināt ielādēt vēlreiz" });
  await expect(notice).toContainText("Pārlūka krātuve nav pieejama");
  await expect(retry).toBeVisible();
  await expect(page.locator("#recipe-save-button")).toBeDisabled();
  await expect(page.locator("#import-recipes")).toBeDisabled();
  await expect(page.locator(".recipe-card")).toHaveCount(0);

  await retry.click();
  await expect(notice).toContainText("Pārlūka krātuve nav pieejama");

  await page.evaluate(() => { window.recipeStorageReadable = true; });
  await retry.click();
  await expect(notice).toBeEmpty();
  await expect(retry).toBeHidden();
  await expect(page.locator("#recipe-save-button")).toBeEnabled();
  await expect(page.locator("#import-recipes")).toBeEnabled();
  await expect(recipeCard(page, "Burkānu zupa")).toBeVisible();
  await expect(recipeCard(page, "Rīsu putra")).toBeVisible();
  expect(await storedRecipes(page)).toEqual(recipes);
});

test("pēc neveiksmīga importa var lejupielādēt bojātos datus un atjaunot receptes", async ({ page }) => {
  await openRecipeBook(page);
  const image = await createImage(page, "orange");
  const recipes = sampleRecipes(image);
  const damaged = '{\n  "receptes": ["nepabeigts ieraksts"\n';
  const backup = {
    name: "receptes.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, recipes })),
  };
  await page.evaluate((raw) => localStorage.setItem("recipes", raw), damaged);
  await page.reload();

  const recovery = page.locator("#recipe-recovery-message");
  const status = page.locator("#recipe-backup-message");
  const importInput = page.locator("#import-recipes");
  await expect(recovery).toContainText("Saglabātās receptes neizdevās nolasīt");
  await expect(page.locator("#recipe-save-button")).toBeDisabled();

  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem;
    window.rejectRecipeRestore = true;
    Storage.prototype.setItem = function (key, value) {
      if (key === "recipes" && window.rejectRecipeRestore) {
        throw new DOMException("Test blocked restore", "QuotaExceededError");
      }
      return setItem.call(this, key, value);
    };
  });

  await importInput.setInputFiles(backup);
  await expect(status).toContainText("Importētās receptes neizdevās saglabāt");
  await expect(recovery).toContainText("Saglabātās receptes neizdevās nolasīt");
  await expect(page.locator(".recipe-card")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("recipes"))).toBe(damaged);

  const downloadReady = page.waitForEvent("download");
  await page.getByRole("button", { name: "Lejupielādēt sākotnējos datus" }).click();
  const download = await downloadReady;
  expect(download.suggestedFilename()).toBe("receptes-sakotnejie-dati.txt");
  expect(await readFile(await download.path(), "utf8")).toBe(damaged);

  await page.evaluate(() => { window.rejectRecipeRestore = false; });
  await importInput.setInputFiles(backup);
  await expect(status).toContainText("Importētas 2 receptes.");
  await expect(recovery).toBeEmpty();
  await expect(page.locator("#recipe-save-button")).toBeEnabled();

  await page.reload();
  expect(await storedRecipes(page)).toEqual(recipes);
  expect(await page.evaluate(() => localStorage.getItem("recipes-recovery"))).toBe(damaged);
  await expect(recipeCard(page, "Rīsu putra")).toBeVisible();
  await expectRecipeImage(recipeCard(page, "Burkānu zupa"), image);
});

test("pēc pārlādēšanas katrā cilnē atjaunojas tās jaunas receptes melnraksts", async ({ page, context }) => {
  await openRecipeBook(page, sampleRecipes());
  const second = await context.newPage();
  await openRecipeBook(second);

  const firstImage = await createImage(page, "red");
  const secondImage = await createImage(second, "blue");
  const drafts = [
    {
      tab: page,
      fields: {
        "#recipe-name": "Pirmās cilnes melnraksts", "#recipe-description": "Vēl nepabeigta recepte.",
        "#portions": "2", "#preparation-time": "0", "#cooking-time": "10",
        "#temperature": "", "#notes": "  Pirmās cilnes piezīme  ",
      },
      category: "brokastis",
      ingredients: [{ amount: "70", unit: "g", name: "auzas" }, { amount: "120", unit: "ml", name: "piens" }],
      steps: ["Samaisīt.", "Uzvārīt un pasniegt."],
      image: firstImage,
    },
    {
      tab: second,
      fields: {
        "#recipe-name": "Otrās cilnes melnraksts", "#recipe-description": "Otrs apraksts.\nVēl viena rinda.",
        "#portions": "4", "#preparation-time": "15", "#cooking-time": "",
        "#temperature": "180", "#notes": "Paturēt arī otru melnrakstu.",
      },
      category: "deserts",
      ingredients: [{ amount: "0", unit: "g", name: "cukurs" }, { amount: "", unit: "", name: "" }],
      steps: ["Sagatavot formu.", ""],
      image: secondImage,
    },
  ];

  for (const { tab, fields, category, ingredients, steps, image } of drafts) {
    for (const [selector, value] of Object.entries(fields)) await tab.locator(selector).fill(value);
    await tab.locator("#category").selectOption(category);
    await tab.locator("#add-ingredient").click();
    for (const [index, ingredient] of ingredients.entries()) {
      await tab.locator(".ingredient-amount").nth(index).fill(ingredient.amount);
      await tab.locator(".ingredient-unit").nth(index).selectOption(ingredient.unit);
      await tab.locator(".ingredient-name").nth(index).fill(ingredient.name);
    }
    await tab.locator("#add-step").click();
    for (const [index, step] of steps.entries()) await tab.locator(".recipe-step").nth(index).fill(step);
    await chooseImage(tab, image);
  }

  await editRecipe(page, "Burkānu zupa");
  await page.locator("#recipe-name").fill("Nesaglabāti esošās receptes labojumi");
  await Promise.all([page.reload(), second.reload()]);

  for (const { tab, fields, category, ingredients, steps, image } of drafts) {
    await expect(tab.locator("#recipe-form-title")).toHaveText("Pievienot jaunu recepti");
    for (const [selector, value] of Object.entries(fields)) await expect(tab.locator(selector)).toHaveValue(value);
    await expect(tab.locator("#category")).toHaveValue(category);
    await expect(tab.locator(".ingredient-row")).toHaveCount(ingredients.length);
    for (const [index, ingredient] of ingredients.entries()) {
      await expect(tab.locator(".ingredient-amount").nth(index)).toHaveValue(ingredient.amount);
      await expect(tab.locator(".ingredient-unit").nth(index)).toHaveValue(ingredient.unit);
      await expect(tab.locator(".ingredient-name").nth(index)).toHaveValue(ingredient.name);
    }
    await expect(tab.locator(".recipe-step")).toHaveCount(steps.length);
    for (const [index, step] of steps.entries()) await expect(tab.locator(".recipe-step").nth(index)).toHaveValue(step);
    await expect(tab.locator("#image-preview")).toHaveAttribute("src", image);
  }
  expect(await storedRecipes(page)).toEqual(sampleRecipes());

  await page.getByRole("button", { name: "Saglabāt recepti", exact: true }).click();
  await expectRecipeImage(recipeCard(page, drafts[0].fields["#recipe-name"]), firstImage);

  await Promise.all([page.reload(), second.reload()]);
  await expect(page.locator("#recipe-name")).toHaveValue("");
  await expect(page.locator(".ingredient-row")).toHaveCount(1);
  await expect(page.locator("#image-preview")).toBeHidden();
  await expect(second.locator("#recipe-name")).toHaveValue(drafts[1].fields["#recipe-name"]);
  await expect(second.locator("#image-preview")).toHaveAttribute("src", secondImage);
});
