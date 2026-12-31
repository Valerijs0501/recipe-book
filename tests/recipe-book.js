const path = require("node:path");
const { expect } = require("@playwright/test");

const origin = "http://127.0.0.1:41743";
const assets = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/js/script.js", ["js/script.js", "application/javascript; charset=utf-8"]],
  ["/css/style.css", ["css/style.css", "text/css; charset=utf-8"]],
]);

async function routeRecipeBook(context) {
  await context.route(origin + "/**", async (route) => {
    const asset = assets.get(new URL(route.request().url()).pathname);
    if (!asset) {
      await route.fulfill({ status: 404 });
      return;
    }

    const [file, contentType] = asset;
    await route.fulfill({ path: path.resolve(__dirname, "..", file), contentType });
  });
}

async function openRecipeBook(page, recipes) {
  await page.goto(origin);
  if (recipes) {
    await page.evaluate((data) => localStorage.setItem("recipes", JSON.stringify(data)), recipes);
    await page.reload();
  }
}

function sampleRecipes(image = "") {
  return [
    {
      id: 101, title: "Burkānu zupa", description: "Sildoša zupa.", category: "zupa",
      image, portions: 2, basePortions: 2, preparationTime: "10", cookingTime: "20",
      temperature: "", notes: "Pasniegt siltu.",
      ingredients: [{ amount: 100, baseAmount: 100, unit: "g", name: "burkāni" }],
      steps: ["Sagriezt burkānus.", "Uzvārīt."],
    },
    {
      id: 202, title: "Rīsu putra", description: "Vienkāršas brokastis.", category: "brokastis",
      image: "", portions: 3, basePortions: 3, preparationTime: "", cookingTime: "15",
      temperature: "", notes: "",
      ingredients: [{ amount: 75, baseAmount: 75, unit: "g", name: "rīsi" }],
      steps: ["Samaisīt."],
    },
  ];
}

function recipeCard(page, title) {
  return page.locator(".recipe-card").filter({
    has: page.getByRole("heading", { name: title, exact: true }),
  });
}

async function editRecipe(page, title) {
  await recipeCard(page, title).getByRole("button", { name: "Rediģēt recepti" }).click();
  await expect(page.locator("#recipe-form-title")).toHaveText("Rediģēt recepti");
}

async function saveRecipeEdit(page) {
  await page.getByRole("button", { name: "Saglabāt izmaiņas" }).click();
  await expect(page.locator("#recipe-form-title")).toHaveText("Pievienot jaunu recepti");
}

async function storedRecipes(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("recipes") ?? "[]"));
}

async function createImage(page, color) {
  return page.evaluate((fill) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 4;
    const context = canvas.getContext("2d");
    context.fillStyle = fill;
    context.fillRect(0, 0, 4, 4);
    return canvas.toDataURL("image/png");
  }, color);
}

async function chooseImage(page, dataUrl) {
  await page.locator("#recipe-image").setInputFiles({
    name: "testa-attels.png",
    mimeType: "image/png",
    buffer: Buffer.from(dataUrl.split(",")[1], "base64"),
  });
  await expect(page.locator("#image-preview")).toHaveAttribute("src", dataUrl);
}

async function expectRecipeImage(card, dataUrl) {
  const image = card.locator(".recipe-image");
  await expect(image).toHaveAttribute("src", dataUrl);
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
}

module.exports = {
  routeRecipeBook, openRecipeBook, sampleRecipes, recipeCard, editRecipe, saveRecipeEdit,
  storedRecipes, createImage, chooseImage, expectRecipeImage,
};
