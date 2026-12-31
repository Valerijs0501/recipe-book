const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  use: {
    browserName: "chromium",
    channel: process.env.RECIPE_BOOK_CHROME_CHANNEL,
  },
});
