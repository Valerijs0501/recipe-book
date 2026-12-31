const addIngredientButton = document.querySelector("#add-ingredient");
const ingredientsList = document.querySelector("#ingredients-list");
const recipeImageInput = document.querySelector("#recipe-image");
const removeRecipeImageButton = document.querySelector("#remove-recipe-image");

const imagePreview = document.querySelector("#image-preview");

const imageUploadText = document.querySelector("#image-upload-text");
const imageUploadPrompt = imageUploadText.textContent.trim();

let selectedImageData = "";
let pendingImageRead = null;

recipeImageInput.addEventListener("change", function (event) {
  const selectedFile = event.target.files[0];
  resetImagePreview();

  if (!selectedFile) {
    return;
  }

  const maximumFileSize = 1024 * 1024;

  if (!selectedFile.type.startsWith("image/")) {
    alert("Izvēlētais fails nav attēls.");
    recipeImageInput.value = "";
    return;
  }

  if (selectedFile.size > maximumFileSize) {
    alert("Attēls nedrīkst būt lielāks par 1 MB.");
    recipeImageInput.value = "";
    return;
  }

  readRecipeImage(selectedFile);
});

function readRecipeImage(file) {
  const fileReader = new FileReader();
  pendingImageRead = { reader: fileReader, file };
  imageUploadText.textContent = "Notiek attēla ielāde…";
  updateRecipeSaveButton();

  fileReader.addEventListener("load", function () {
    if (pendingImageRead?.reader !== fileReader) {
      return;
    }

    pendingImageRead = null;
    showImagePreview(fileReader.result);
    updateRecipeSaveButton();
    persistNewRecipeDraft();
  });

  fileReader.addEventListener("error", function () {
    if (pendingImageRead?.reader !== fileReader) {
      return;
    }

    recipeImageInput.value = "";
    resetImagePreview();
    imageUploadText.textContent = "Attēlu neizdevās nolasīt. Izvēlies to vēlreiz.";
  });

  fileReader.readAsDataURL(file);
}

function showImagePreview(data) {
  selectedImageData = data;
  imagePreview.src = data;
  imagePreview.hidden = !data;
  imageUploadText.hidden = Boolean(data);
  removeRecipeImageButton.hidden = !data;
}

function resetImagePreview() {
  pendingImageRead = null;
  showImagePreview("");
  imageUploadText.textContent = imageUploadPrompt;
  updateRecipeSaveButton();
}

removeRecipeImageButton.addEventListener("click", () => {
  recipeImageInput.value = "";
  resetImagePreview();
  persistNewRecipeDraft();
});

let ingredientCounter = 1;

function addIngredient() {
  ingredientCounter++;

  const ingredientRow = document.createElement("div");
  ingredientRow.classList.add("ingredient-row");

  ingredientRow.innerHTML = `
    <div class="form-group">
      <label for="ingredient-amount-${ingredientCounter}">
        Daudzums:
      </label>

      <input
        type="number"
        id="ingredient-amount-${ingredientCounter}"
        class="ingredient-amount"
        min="0"
        step="0.01"
        placeholder="500"
        required
      >
    </div>

    <div class="form-group">
      <label for="ingredient-unit-${ingredientCounter}">
        Mērvienība:
      </label>

      <select
        id="ingredient-unit-${ingredientCounter}"
        class="ingredient-unit"
        required
      >
        <option value="">Izvēlies</option>
        <option value="g">g</option>
        <option value="kg">kg</option>
        <option value="ml">ml</option>
        <option value="l">l</option>
        <option value="gab.">gab.</option>
        <option value="ēdamkarote">ēdamkarote</option>
        <option value="tējkarote">tējkarote</option>
        <option value="šķipsna">šķipsna</option>
        <option value="pēc garšas">pēc garšas</option>
      </select>
    </div>

    <div class="form-group">
      <label for="ingredient-name-${ingredientCounter}">
        Nosaukums:
      </label>

      <input
        type="text"
        id="ingredient-name-${ingredientCounter}"
        class="ingredient-name"
        placeholder="Kartupeļi"
        required
      >
    </div>

    <button type="button" class="remove-ingredient">
      Dzēst
    </button>
  `;

  ingredientsList.append(ingredientRow);
  return ingredientRow;
}

function removeIngredient(event) {
  const clickedElement = event.target;

  if (!clickedElement.classList.contains("remove-ingredient")) {
    return;
  }

  const ingredientRows = ingredientsList.querySelectorAll(".ingredient-row");

  if (ingredientRows.length === 1) {
    alert("Receptē jābūt vismaz vienai sastāvdaļai.");
    return;
  }

  const selectedRow = clickedElement.closest(".ingredient-row");
  selectedRow.remove();
  persistNewRecipeDraft();
}

addIngredientButton.addEventListener("click", () => {
  addIngredient();
  persistNewRecipeDraft();
});
ingredientsList.addEventListener("click", removeIngredient);

const addStepButton = document.querySelector("#add-step");
const stepsList = document.querySelector("#steps-list");

function renumberSteps() {
  const stepRows = stepsList.querySelectorAll(".step-row");

  stepRows.forEach(function (stepRow, index) {
    const stepNumber = index + 1;
    const label = stepRow.querySelector("label");
    const textarea = stepRow.querySelector(".recipe-step");

    label.textContent = `${stepNumber}. solis:`;
    label.htmlFor = `step-${stepNumber}`;
    textarea.id = `step-${stepNumber}`;
  });
}

function addStep() {
  const stepRow = document.createElement("div");
  stepRow.classList.add("step-row");

  stepRow.innerHTML = `
    <label>Jauns solis:</label>

    <textarea
      class="recipe-step"
      placeholder="Apraksti nākamo gatavošanas soli"
      required
    ></textarea>

    <button type="button" class="remove-step">
      Dzēst soli
    </button>
  `;

  stepsList.append(stepRow);
  renumberSteps();
  return stepRow;
}

function removeStep(event) {
  const clickedElement = event.target;

  if (!clickedElement.classList.contains("remove-step")) {
    return;
  }

  const stepRows = stepsList.querySelectorAll(".step-row");

  if (stepRows.length === 1) {
    alert("Receptē jābūt vismaz vienam gatavošanas solim.");
    return;
  }

  const selectedStep = clickedElement.closest(".step-row");
  selectedStep.remove();

  renumberSteps();
  persistNewRecipeDraft();
}

addStepButton.addEventListener("click", () => {
  addStep();
  persistNewRecipeDraft();
});
stepsList.addEventListener("click", removeStep);

const recipeForm = document.querySelector("#recipe-form");
const recipeFormTitle = document.querySelector("#recipe-form-title");
const cancelRecipeEditButton = document.querySelector("#cancel-recipe-edit");
const recipeSaveError = document.querySelector("#recipe-save-error");
const recipeDraftMessage = document.querySelector("#recipe-draft-message");
const recipeSaveButton = document.querySelector("#recipe-save-button");
const recipeList = document.querySelector("#recipe-list");
const exportRecipesButton = document.querySelector("#export-recipes");
const importRecipesInput = document.querySelector("#import-recipes");
const recipeBackupMessage = document.querySelector("#recipe-backup-message");
const recipeRecoveryMessage = document.querySelector("#recipe-recovery-message");
const retryRecipeStorageButton = document.querySelector("#retry-recipe-storage");
const recipeStorageKey = "recipes";
const recipeRecoveryKey = "recipes-recovery";
const recipeDraftStorageKey = "recipe-book:new-recipe-draft";
const recipeBackupVersion = 1;

// ===== RECEPŠU MEKLĒTĀJS =====

const recipeSearchInput = document.querySelector("#recipe-search");
const searchResultCount = document.querySelector("#search-result-count");

let damagedRecipeData = null;
let editedRecipeSnapshot = null;
let newRecipeDraft = null;
let recipeSavePending = false;
let recipeWritesDatabase;
let recipeStorageUnavailable = false;
let recipes = [];

function parseStoredRecipes(raw) {
  if (raw === null) {
    return [];
  }

  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved) && saved.every((recipe) =>
      typeof recipe?.title === "string" &&
      Array.isArray(recipe.ingredients) &&
      recipe.ingredients.every((ingredient) => typeof ingredient?.name === "string") &&
      Array.isArray(recipe.steps)
    )) {
      return prepareRecipeScalingData(saved);
    }
  } catch {
    // Atkopšanai ir vajadzīga tieši krātuvē nolasītā vērtība.
  }

  return null;
}

function loadRecipes() {
  const raw = localStorage.getItem(recipeStorageKey);
  const stored = parseStoredRecipes(raw);
  damagedRecipeData = stored === null ? raw : null;
  return stored ?? [];
}

function reloadRecipeList() {
  try {
    recipes = loadRecipes();
    recipeStorageUnavailable = false;
  } catch {
    recipeStorageUnavailable = true;
  }

  updateRecoveryControls();
  displayRecipes();
}

function updateRecipeSaveButton() {
  recipeSaveButton.disabled = recipeStorageUnavailable ||
    damagedRecipeData !== null || pendingImageRead !== null || recipeSavePending;
  cancelRecipeEditButton.disabled = recipeSavePending;
}

function updateRecoveryControls() {
  const recovering = damagedRecipeData !== null;
  updateRecipeSaveButton();
  recipeSearchInput.disabled = recovering || recipeStorageUnavailable;
  retryRecipeStorageButton.hidden = !recipeStorageUnavailable;
  importRecipesInput.disabled = recipeStorageUnavailable;
  exportRecipesButton.disabled = recipeStorageUnavailable;
  exportRecipesButton.textContent = recovering
    ? "Lejupielādēt sākotnējos datus"
    : "Eksportēt receptes JSON";
  if (recipeStorageUnavailable) {
    recipeRecoveryMessage.textContent = "Pārlūka krātuve nav pieejama. Mēģini ielādēt receptes vēlreiz.";
  } else {
    recipeRecoveryMessage.textContent = recovering
      ? "Saglabātās receptes neizdevās nolasīt. Sākotnējie dati paliek krātuvē. Importē recepšu JSON kopiju, lai atjaunotu sarakstu."
      : "";
  }
}

// Savāc visas receptes sastāvdaļas
function collectIngredients() {
  const ingredientRows = ingredientsList.querySelectorAll(".ingredient-row");

  return Array.from(ingredientRows).map(function (row) {
    const amount = Number(row.querySelector(".ingredient-amount").value);

    return {
      amount: amount,
      baseAmount: amount,
      unit: row.querySelector(".ingredient-unit").value,
      name: row.querySelector(".ingredient-name").value.trim(),
    };
  });
}

// Savāc visus receptes pagatavošanas soļus
function collectSteps() {
  const stepFields = stepsList.querySelectorAll(".recipe-step");

  return Array.from(stepFields).map(function (textarea) {
    return textarea.value.trim();
  });
}
function archiveDamagedRecipes() {
  if (localStorage.getItem(recipeStorageKey) !== damagedRecipeData) {
    throw new Error("Recepšu dati pārlūka krātuvē ir mainījušies.");
  }

  let archiveKey = recipeRecoveryKey;
  let archived = localStorage.getItem(archiveKey);
  for (let suffix = 2; archived !== null && archived !== damagedRecipeData; suffix += 1) {
    archiveKey = `${recipeRecoveryKey}-${suffix}`;
    archived = localStorage.getItem(archiveKey);
  }

  if (archived === null) {
    localStorage.setItem(archiveKey, damagedRecipeData);
  }
}

function openRecipeWritesDatabase() {
  if (!recipeWritesDatabase) {
    recipeWritesDatabase = new Promise((resolve, reject) => {
      const request = indexedDB.open("recipe-book-coordination", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("recipe-writes");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => {
          database.close();
          recipeWritesDatabase = undefined;
        };
        resolve(database);
      };
    }).catch((error) => {
      recipeWritesDatabase = undefined;
      throw error;
    });
  }

  return recipeWritesDatabase;
}

async function withRecipeWriteLock(write) {
  const database = await openRecipeWritesDatabase();
  return new Promise((resolve, reject) => {
    // Vienas glabātuves rakstīšanas transakcijas notiek secīgi arī dažādās cilnēs.
    const transaction = database.transaction("recipe-writes", "readwrite");
    const lock = transaction.objectStore("recipe-writes").get(recipeStorageKey);
    transaction.onabort = () => reject(transaction.error);
    lock.onsuccess = () => {
      try {
        resolve(write());
      } catch (error) {
        reject(error);
      }
    };
  });
}

function saveRecipes(updateRecipes, { recover = false } = {}) {
  return withRecipeWriteLock(() => {
    const latestRecipes = damagedRecipeData === null ? loadRecipes() : [];
    const recovering = damagedRecipeData !== null;

    if (recovering) {
      updateRecoveryControls();
      if (!recover) {
        throw new Error("Vispirms jāatjauno receptes no kopijas.");
      }
    }

    const nextRecipes = updateRecipes(latestRecipes);
    if (recovering) {
      archiveDamagedRecipes();
    }

    if (recovering || nextRecipes !== latestRecipes) {
      localStorage.setItem(recipeStorageKey, JSON.stringify(nextRecipes));
    }

    if (recovering) {
      damagedRecipeData = null;
      updateRecoveryControls();
    }

    recipes = nextRecipes;
  });
}

class RecipeConflict extends Error {}

function assertRecipeUnchanged(latestRecipes, snapshot) {
  const storedRecipe = latestRecipes.find((recipe) => recipe.id === snapshot.id);
  if (!storedRecipe || JSON.stringify(storedRecipe) !== JSON.stringify(snapshot)) {
    throw new RecipeConflict("Recepte ir mainīta vai izdzēsta citā cilnē.");
  }
}

async function trySaveRecipeChange(updateRecipes, errorElement, message) {
  try {
    await saveRecipes(updateRecipes);
    return true;
  } catch (error) {
    errorElement.textContent = error instanceof RecipeConflict ? error.message : message;
    return false;
  }
}

function exportRecipes() {
  let raw;
  try {
    raw = localStorage.getItem(recipeStorageKey);
  } catch {
    recipeBackupMessage.textContent = "Neizdevās nolasīt receptes eksportam.";
    return;
  }

  const stored = parseStoredRecipes(raw);
  const recovering = stored === null;
  const backup = recovering
    ? raw
    : JSON.stringify({ version: recipeBackupVersion, recipes: stored }, null, 2);
  const file = new Blob([backup], { type: recovering ? "text/plain" : "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = recovering ? "receptes-sakotnejie-dati.txt" : "receptes.json";
  document.body.append(link);

  try {
    link.click();
    recipeBackupMessage.textContent = recovering
      ? "Sākotnējie dati sagatavoti lejupielādei."
      : "Recepšu kopija sagatavota lejupielādei.";
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

function isBackupRecipe(recipe) {
  if (
    !recipe ||
    !Number.isSafeInteger(recipe.id) || recipe.id < 1 ||
    typeof recipe.title !== "string" ||
    !Number.isInteger(recipe.portions) || recipe.portions < 1 ||
    !Number.isFinite(Number(recipe.basePortions ?? recipe.portions)) ||
    Number(recipe.basePortions ?? recipe.portions) < 1
  ) {
    return false;
  }

  const image = recipe.image ?? "";
  return (
    ["description", "category", "preparationTime", "cookingTime", "temperature", "notes"]
      .every((field) => recipe[field] == null || typeof recipe[field] === "string") &&
    typeof image === "string" &&
    (image === "" || /^data:image\/[a-z0-9][a-z0-9.+-]*;base64,[a-z0-9+/]+={0,2}$/i.test(image)) &&
    Array.isArray(recipe.ingredients) &&
    recipe.ingredients.every((ingredient) =>
      ingredient &&
      typeof ingredient.name === "string" &&
      typeof ingredient.unit === "string" &&
      Number.isFinite(ingredient.amount) &&
      Number.isFinite(Number(ingredient.baseAmount ?? ingredient.amount))
    ) &&
    Array.isArray(recipe.steps) &&
    recipe.steps.every((step) => typeof step === "string")
  );
}

async function importRecipes() {
  const file = importRecipesInput.files[0];
  if (!file) {
    return;
  }

  importRecipesInput.disabled = true;
  try {
    let backup;
    try {
      backup = JSON.parse(await file.text());
    } catch {
      recipeBackupMessage.textContent = "Neizdevās nolasīt recepšu JSON failu.";
      return;
    }

    if (
      backup?.version !== recipeBackupVersion ||
      !Array.isArray(backup.recipes) ||
      !backup.recipes.every(isBackupRecipe)
    ) {
      recipeBackupMessage.textContent = "Fails neatbilst recepšu kopijas formātam.";
      return;
    }

    let addedCount = 0;
    try {
      await saveRecipes((latestRecipes) => {
        const knownIds = new Set(latestRecipes.map((recipe) => recipe.id));
        const added = [];
        for (const recipe of prepareRecipeScalingData(backup.recipes)) {
          if (!knownIds.has(recipe.id)) {
            knownIds.add(recipe.id);
            added.push(recipe);
          }
        }
        addedCount = added.length;
        return addedCount > 0 ? [...latestRecipes, ...added] : latestRecipes;
      }, { recover: true });
    } catch {
      recipeBackupMessage.textContent = "Importētās receptes neizdevās saglabāt pārlūka krātuvē.";
      return;
    }

    displayRecipes();
    const skipped = backup.recipes.length - addedCount;
    const message = addedCount === 1 ? "Importēta 1 recepte." : `Importētas ${addedCount} receptes.`;
    recipeBackupMessage.textContent = skipped > 0
      ? `${message} Izlaisti ${skipped} ieraksti ar jau esošu receptes ID.`
      : message;
  } finally {
    importRecipesInput.value = "";
    importRecipesInput.disabled = recipeStorageUnavailable;
  }
}

function createTextElement(tagName, text) {
  const element = document.createElement(tagName);

  element.textContent = text;

  return element;
}

function roundIngredientAmount(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
// ===== SAGATAVO ARĪ IEPRIEKŠ SAGLABĀTĀS RECEPTES =====

function prepareRecipeScalingData(recipeList) {
  recipeList.forEach((recipe) => {
    const basePortions = Number(recipe.basePortions);
    if (!Number.isFinite(basePortions) || basePortions < 1) {
      recipe.portions = Number(recipe.portions) || 1;
      recipe.basePortions = recipe.portions;
    } else {
      recipe.basePortions = basePortions;
    }

    recipe.ingredients.forEach((ingredient) => {
      const baseAmount = Number(ingredient.baseAmount ?? ingredient.amount);
      ingredient.baseAmount = Number.isFinite(baseAmount) ? baseAmount : 0;
    });
  });

  return recipeList;
}
// ===== IZMAIŅA 4: IZVEIDO PORCIJU MAIŅAS LAUKU =====

function createRecipeActionError(className) {
  const error = createTextElement("p", "");
  error.classList.add("recipe-action-error", className);
  error.setAttribute("role", "alert");
  return error;
}

function createPortionsControl(recipe) {
  const portionsControl = document.createElement("div");
  portionsControl.classList.add("portions-control");

  const portionsLabel = createTextElement("label", "Jaunais porciju skaits:");

  const portionsInput = document.createElement("input");

  portionsInput.type = "number";
  portionsInput.min = "1";
  portionsInput.step = "1";
  portionsInput.value = recipe.portions;
  portionsInput.classList.add("recipe-portions");

  const recalculateButton = createTextElement(
    "button",
    "Pārrēķināt sastāvdaļas",
  );

  recalculateButton.type = "button";
  recalculateButton.classList.add("recalculate-portions");
  recalculateButton.dataset.id = recipe.id;

  const portionsError = createRecipeActionError("recipe-portions-error");
  portionsControl.append(portionsLabel, portionsInput, recalculateButton, portionsError);

  return portionsControl;
}
// Atlasa receptes pēc nosaukuma vai sastāvdaļas
function getFilteredRecipes() {
  const searchTerms = recipeSearchInput.value
    .toLowerCase()
    .split(",")
    .map(function (term) {
      return term.trim();
    })
    .filter(function (term) {
      return term !== "";
    });

  // Ja meklētājs ir tukšs, parāda visas receptes
  if (searchTerms.length === 0) {
    return recipes;
  }

  return recipes.filter(function (recipe) {
    return searchTerms.every(function (searchTerm) {
      const titleMatches = recipe.title.toLowerCase().includes(searchTerm);

      const ingredientMatches = recipe.ingredients.some(function (ingredient) {
        return ingredient.name.toLowerCase().includes(searchTerm);
      });

      return titleMatches || ingredientMatches;
    });
  });
}
function displayRecipes() {
  recipeList.innerHTML = "";

  if (recipeStorageUnavailable || damagedRecipeData !== null) {
    searchResultCount.textContent = "";
    return;
  }

  const filteredRecipes = getFilteredRecipes();

  searchResultCount.textContent = `Atrastas receptes: ${filteredRecipes.length} no ${recipes.length}`;

  if (recipes.length === 0) {
    const emptyMessage = createTextElement(
      "li",
      "Pagaidām nav saglabāta neviena recepte.",
    );

    recipeList.append(emptyMessage);
    return;
  }
  // Receptes ir saglabātas, bet neviena neatbilst meklējumam
  if (filteredRecipes.length === 0) {
    const noResultsMessage = createTextElement(
      "li",
      "Neviena recepte netika atrasta.",
    );

    recipeList.append(noResultsMessage);
    return;
  }

  filteredRecipes.forEach(function (recipe) {
    const recipeCard = document.createElement("li");
    recipeCard.classList.add("recipe-card");

    const title = createTextElement("h3", recipe.title);
    const description = createTextElement("p", recipe.description);

    recipeCard.append(title);

    if (recipe.image) {
      const recipeImage = document.createElement("img");

      recipeImage.src = recipe.image;
      recipeImage.alt = `${recipe.title} attēls`;
      recipeImage.classList.add("recipe-image");

      recipeCard.append(recipeImage);
    }

    recipeCard.append(description);

    const information = createTextElement(
      "p",
      `Kategorija: ${recipe.category || "nav norādīta"} |
      Porcijas: ${recipe.portions || "nav norādīts"} |
      Sagatavošana: ${recipe.preparationTime || 0} min |
      Gatavošana: ${recipe.cookingTime || 0} min |
      Temperatūra: ${recipe.temperature || 0} °C`,
    );

    recipeCard.append(information);
    const portionsControl = createPortionsControl(recipe);

    recipeCard.append(portionsControl);
    const ingredientsTitle = createTextElement("h4", "Sastāvdaļas");

    const ingredientsListElement = document.createElement("ul");

    recipe.ingredients.forEach(function (ingredient) {
      const ingredientText = [
        ingredient.amount,
        ingredient.unit,
        ingredient.name,
      ]
        .filter(Boolean)
        .join(" ");

      const ingredientItem = createTextElement("li", ingredientText);

      ingredientsListElement.append(ingredientItem);
    });

    recipeCard.append(ingredientsTitle, ingredientsListElement);

    const stepsTitle = createTextElement("h4", "Gatavošanas secība");

    const stepsListElement = document.createElement("ol");

    recipe.steps.forEach(function (step) {
      const stepItem = createTextElement("li", step);

      stepsListElement.append(stepItem);
    });

    recipeCard.append(stepsTitle, stepsListElement);

    if (recipe.notes) {
      const notes = createTextElement("p", `Piezīmes: ${recipe.notes}`);

      recipeCard.append(notes);
    }

    const deleteButton = createTextElement("button", "Dzēst recepti");

    deleteButton.type = "button";
    deleteButton.classList.add("delete-recipe");
    deleteButton.dataset.id = recipe.id;

    const editButton = createTextElement("button", "Rediģēt recepti");
    editButton.type = "button";
    editButton.classList.add("edit-recipe");
    editButton.dataset.id = recipe.id;

    const actions = document.createElement("div");
    actions.classList.add("recipe-card-actions");
    actions.append(editButton, deleteButton);

    const deleteError = createRecipeActionError("recipe-delete-error");
    recipeCard.append(actions, deleteError);
    recipeList.append(recipeCard);
  });
}

function setRecipeEditMode(recipe) {
  editedRecipeSnapshot = recipe;
  const editing = recipe !== null;
  recipeFormTitle.textContent = editing ? "Rediģēt recepti" : "Pievienot jaunu recepti";
  recipeSaveButton.textContent = editing ? "Saglabāt izmaiņas" : "Saglabāt recepti";
  cancelRecipeEditButton.hidden = !editing;
}

function resetRecipeForm() {
  recipeForm.querySelectorAll("option[data-recipe-edit-option]").forEach((option) => option.remove());
  recipeForm.reset();
  recipeSaveError.textContent = "";
  setRecipeEditMode(null);
  resetImagePreview();

  const ingredientRows = ingredientsList.querySelectorAll(".ingredient-row");

  ingredientRows.forEach(function (row, index) {
    if (index > 0) {
      row.remove();
    }
  });

  ingredientCounter = 1;

  const stepRows = stepsList.querySelectorAll(".step-row");

  stepRows.forEach(function (row, index) {
    if (index > 0) {
      row.remove();
    }
  });

  renumberSteps();
}

function setRecipeSelectValue(select, value = "") {
  if (value && !Array.from(select.options).some((option) => option.value === value)) {
    const option = createTextElement("option", value);
    option.value = value;
    option.dataset.recipeEditOption = "";
    select.append(option);
  }
  select.value = value;
}

const recipeFormFields = {
  title: "#recipe-name",
  description: "#recipe-description",
  portions: "#portions",
  preparationTime: "#preparation-time",
  cookingTime: "#cooking-time",
  temperature: "#temperature",
  notes: "#notes",
};

function captureNewRecipeDraft() {
  const fields = Object.fromEntries(Object.entries(recipeFormFields).map(
    ([field, selector]) => [field, document.querySelector(selector).value],
  ));

  return {
    ...fields,
    category: document.querySelector("#category").value,
    ingredients: Array.from(ingredientsList.querySelectorAll(".ingredient-row"), (row) => ({
      amount: row.querySelector(".ingredient-amount").value,
      name: row.querySelector(".ingredient-name").value,
      unit: row.querySelector(".ingredient-unit").value,
    })),
    steps: Array.from(stepsList.querySelectorAll(".recipe-step"), (step) => step.value),
    image: selectedImageData,
  };
}

function storeNewRecipeDraft(draft) {
  const hasContent = Object.keys(recipeFormFields).some((field) => draft[field] !== "") ||
    draft.category !== "" || draft.image !== "" ||
    draft.ingredients.length > 1 || draft.steps.length > 1 ||
    draft.ingredients.some(({ amount, name, unit }) => amount !== "" || name !== "" || unit !== "") ||
    draft.steps.some((step) => step !== "");

  try {
    if (hasContent) {
      sessionStorage.setItem(recipeDraftStorageKey, JSON.stringify(draft));
    } else {
      sessionStorage.removeItem(recipeDraftStorageKey);
    }
    recipeDraftMessage.textContent = "";
  } catch {
    recipeDraftMessage.textContent = "Melnrakstu šajā cilnē neizdevās saglabāt.";
  }
}

function persistNewRecipeDraft() {
  if (!editedRecipeSnapshot && !recipeSavePending) {
    storeNewRecipeDraft(captureNewRecipeDraft());
  }
}

function restoreNewRecipeDraft() {
  try {
    const raw = sessionStorage.getItem(recipeDraftStorageKey);
    if (raw === null) {
      return;
    }

    const draft = JSON.parse(raw);
    if (
      !Object.keys(recipeFormFields).every((field) => typeof draft?.[field] === "string") ||
      typeof draft.category !== "string" ||
      typeof draft.image !== "string" ||
      (draft.image !== "" && !draft.image.startsWith("data:image/")) ||
      !Array.isArray(draft.ingredients) || draft.ingredients.length === 0 ||
      !draft.ingredients.every((ingredient) =>
        typeof ingredient?.amount === "string" &&
        typeof ingredient.name === "string" &&
        typeof ingredient.unit === "string"
      ) ||
      !Array.isArray(draft.steps) || draft.steps.length === 0 ||
      !draft.steps.every((step) => typeof step === "string")
    ) {
      throw new Error("Nederīgi melnraksta dati.");
    }
    populateRecipeForm(draft);
  } catch {
    recipeDraftMessage.textContent = "Šīs cilnes melnrakstu neizdevās ielādēt.";
  }
}

function populateRecipeForm(recipe) {
  for (const [field, selector] of Object.entries(recipeFormFields)) {
    document.querySelector(selector).value = recipe[field] ?? "";
  }
  setRecipeSelectValue(document.querySelector("#category"), recipe.category);
  showImagePreview(recipe.image || "");

  recipe.ingredients.forEach((ingredient, index) => {
    const row = index === 0 ? ingredientsList.querySelector(".ingredient-row") : addIngredient();
    row.querySelector(".ingredient-amount").value = ingredient.amount;
    row.querySelector(".ingredient-name").value = ingredient.name;
    setRecipeSelectValue(row.querySelector(".ingredient-unit"), ingredient.unit);
  });

  recipe.steps.forEach((step, index) => {
    const row = index === 0 ? stepsList.querySelector(".step-row") : addStep();
    row.querySelector(".recipe-step").value = step;
  });
}

function leaveRecipeEdit() {
  const draft = newRecipeDraft;
  newRecipeDraft = null;
  resetRecipeForm();

  if (draft) {
    populateRecipeForm(draft);
    if (draft.pendingImageFile) {
      readRecipeImage(draft.pendingImageFile);
    }
  }
}

function editRecipe(event) {
  const editButton = event.target.closest(".edit-recipe");
  if (!editButton || recipeSavePending) {
    return;
  }

  const recipe = recipes.find((item) => item.id === Number(editButton.dataset.id));
  if (!recipe) {
    return;
  }

  if (!editedRecipeSnapshot) {
    const draft = captureNewRecipeDraft();
    storeNewRecipeDraft(draft);
    newRecipeDraft = { ...draft, pendingImageFile: pendingImageRead?.file };
  }

  resetRecipeForm();
  setRecipeEditMode(recipe);
  populateRecipeForm(recipe);
  document.querySelector("#recipe-name").focus();
}

async function saveRecipe(event) {
  event.preventDefault();
  if (recipeStorageUnavailable || pendingImageRead || recipeSavePending) {
    return;
  }

  recipeSaveError.textContent = "";

  // ===== NOLASA UN PĀRBAUDA PORCIJU SKAITU =====

  const portions = Number(document.querySelector("#portions").value);

  if (!Number.isInteger(portions) || portions < 1) {
    alert("Porciju skaitam jābūt veselam skaitlim, kas ir vismaz 1.");
    return;
  }
  const editedRecipe = editedRecipeSnapshot;

  const recipe = {
    id: editedRecipe?.id ?? Date.now(),

    title: document.querySelector("#recipe-name").value.trim(),

    description: document.querySelector("#recipe-description").value.trim(),
    image: selectedImageData,

    category: document.querySelector("#category").value,
    // Pašreizējais porciju skaits
    portions: portions,

    // Sākotnējais porciju skaits aprēķiniem
    basePortions: portions,

    preparationTime: document.querySelector("#preparation-time").value,

    cookingTime: document.querySelector("#cooking-time").value,

    temperature: document.querySelector("#temperature").value,

    ingredients: collectIngredients(),
    steps: collectSteps(),

    notes: document.querySelector("#notes").value.trim(),
  };

  if (
    editedRecipe &&
    portions === Number(editedRecipe.portions) &&
    recipe.ingredients.length === editedRecipe.ingredients.length &&
    recipe.ingredients.every((ingredient, index) => {
      const previous = editedRecipe.ingredients[index];
      return ingredient.amount === previous.amount &&
        ingredient.unit === previous.unit && ingredient.name === previous.name;
    })
  ) {
    recipe.basePortions = editedRecipe.basePortions;
    recipe.ingredients = editedRecipe.ingredients;
  }

  recipeSavePending = true;
  updateRecipeSaveButton();
  try {
    await saveRecipes((latestRecipes) => {
      if (editedRecipe) {
        assertRecipeUnchanged(latestRecipes, editedRecipe);
        return latestRecipes.map((item) => item.id === editedRecipe.id ? recipe : item);
      }

      const usedIds = new Set(latestRecipes.map((item) => item.id));
      while (usedIds.has(recipe.id)) {
        recipe.id += 1;
      }
      return [...latestRecipes, recipe];
    });
  } catch (error) {
    if (error instanceof RecipeConflict) {
      recipeSaveError.textContent = `${error.message} Tavi labojumi palika formā.`;
    } else {
      recipeSaveError.textContent = error?.name === "QuotaExceededError"
        ? "Pārlūka krātuvē nepietiek vietas. Ievadītā recepte palika formā."
        : "Recepti neizdevās saglabāt. Ievadītā recepte palika formā. Mēģini vēlreiz.";
    }
    return;
  } finally {
    recipeSavePending = false;
    updateRecipeSaveButton();
  }

  displayRecipes();
  if (editedRecipe) {
    leaveRecipeEdit();
  } else {
    resetRecipeForm();
    persistNewRecipeDraft();
  }
}
// ===== DZĒŠ IZVĒLĒTO RECEPTI =====

async function deleteRecipe(event) {
  const deleteButton = event.target.closest(".delete-recipe");
  if (!deleteButton || deleteButton.disabled || recipeSavePending) {
    return;
  }

  const selectedRecipe = recipes.find((recipe) => recipe.id === Number(deleteButton.dataset.id));
  if (!selectedRecipe) {
    return;
  }

  const error = deleteButton.closest(".recipe-card").querySelector(".recipe-delete-error");
  deleteButton.disabled = true;
  const saved = await trySaveRecipeChange(
    (latestRecipes) => {
      assertRecipeUnchanged(latestRecipes, selectedRecipe);
      return latestRecipes.filter((recipe) => recipe.id !== selectedRecipe.id);
    },
    error,
    "Recepti neizdevās izdzēst. Tā palika sarakstā.",
  );
  deleteButton.disabled = false;
  if (saved) {
    if (editedRecipeSnapshot?.id === selectedRecipe.id) {
      leaveRecipeEdit();
    }
    displayRecipes();
  }
}
// ===== IZMAIŅA 6: PĀRRĒĶINA SASTĀVDAĻU DAUDZUMUS =====

async function recalculatePortions(event) {
  const clickedButton = event.target.closest(".recalculate-portions");

  if (!clickedButton || clickedButton.disabled || recipeSavePending) {
    return;
  }

  const selectedRecipeId = Number(clickedButton.dataset.id);

  const selectedRecipe = recipes.find(function (recipe) {
    return recipe.id === selectedRecipeId;
  });

  if (!selectedRecipe) {
    return;
  }

  const portionsControl = clickedButton.closest(".portions-control");

  const portionsInput = portionsControl.querySelector(".recipe-portions");

  const newPortions = Number(portionsInput.value);

  if (!Number.isInteger(newPortions) || newPortions < 1) {
    alert("Porciju skaitam jābūt veselam skaitlim, kas ir vismaz 1.");

    portionsInput.value = selectedRecipe.portions;
    return;
  }

  const multiplier = newPortions / selectedRecipe.basePortions;
  const updatedRecipe = {
    ...selectedRecipe,
    portions: newPortions,
    ingredients: selectedRecipe.ingredients.map((ingredient) => ({
      ...ingredient,
      amount: roundIngredientAmount(ingredient.baseAmount * multiplier),
    })),
  };
  const error = portionsControl.querySelector(".recipe-portions-error");
  clickedButton.disabled = true;
  const saved = await trySaveRecipeChange(
    (latestRecipes) => {
      assertRecipeUnchanged(latestRecipes, selectedRecipe);
      return latestRecipes.map((recipe) => recipe.id === selectedRecipeId ? updatedRecipe : recipe);
    },
    error,
    "Porciju pārrēķinu neizdevās saglabāt. Joprojām redzami iepriekšējie daudzumi.",
  );
  clickedButton.disabled = false;
  if (!saved) {
    portionsInput.value = selectedRecipe.portions;
    return;
  }

  displayRecipes();
}
// Saglabā jaunu vai rediģētu recepti
recipeForm.addEventListener("submit", saveRecipe);
recipeForm.addEventListener("input", persistNewRecipeDraft);
recipeForm.addEventListener("change", persistNewRecipeDraft);
window.addEventListener("pagehide", persistNewRecipeDraft);
cancelRecipeEditButton.addEventListener("click", leaveRecipeEdit);
recipeList.addEventListener("click", editRecipe);
exportRecipesButton.addEventListener("click", exportRecipes);
importRecipesInput.addEventListener("change", importRecipes);
retryRecipeStorageButton.addEventListener("click", reloadRecipeList);

// Dzēš izvēlēto recepti
recipeList.addEventListener("click", deleteRecipe);

// Pārrēķina sastāvdaļas jaunajam porciju skaitam
recipeList.addEventListener("click", recalculatePortions);

// Filtrē receptes katru reizi, kad meklētājā tiek ievadīts teksts
recipeSearchInput.addEventListener("input", displayRecipes);

// Ielādē saglabātās receptes un šīs cilnes melnrakstu.
reloadRecipeList();
restoreNewRecipeDraft();
