const addIngredientButton = document.querySelector("#add-ingredient");
const ingredientsList = document.querySelector("#ingredients-list");
const recipeImageInput = document.querySelector("#recipe-image");
const removeRecipeImageButton = document.querySelector("#remove-recipe-image");

const imagePreview = document.querySelector("#image-preview");

const imageUploadText = document.querySelector("#image-upload-text");
const imageUploadPrompt = imageUploadText.textContent.trim();

let selectedImageData = "";
let pendingImageReader = null;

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

  const fileReader = new FileReader();
  pendingImageReader = fileReader;
  imageUploadText.textContent = "Notiek attēla ielāde…";
  updateRecipeSaveButton();

  fileReader.addEventListener("load", function () {
    if (pendingImageReader !== fileReader) {
      return;
    }

    pendingImageReader = null;
    showImagePreview(fileReader.result);
    updateRecipeSaveButton();
  });

  fileReader.addEventListener("error", function () {
    if (pendingImageReader !== fileReader) {
      return;
    }

    recipeImageInput.value = "";
    resetImagePreview();
    imageUploadText.textContent = "Attēlu neizdevās nolasīt. Izvēlies to vēlreiz.";
  });

  fileReader.readAsDataURL(selectedFile);
});

function showImagePreview(data) {
  selectedImageData = data;
  imagePreview.src = data;
  imagePreview.hidden = !data;
  imageUploadText.hidden = Boolean(data);
  removeRecipeImageButton.hidden = !data;
}

function resetImagePreview() {
  pendingImageReader = null;
  showImagePreview("");
  imageUploadText.textContent = imageUploadPrompt;
  updateRecipeSaveButton();
}

removeRecipeImageButton.addEventListener("click", () => {
  recipeImageInput.value = "";
  resetImagePreview();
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
}

addIngredientButton.addEventListener("click", addIngredient);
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
}

addStepButton.addEventListener("click", addStep);
stepsList.addEventListener("click", removeStep);

const recipeForm = document.querySelector("#recipe-form");
const recipeFormTitle = document.querySelector("#recipe-form-title");
const cancelRecipeEditButton = document.querySelector("#cancel-recipe-edit");
const recipeSaveError = document.querySelector("#recipe-save-error");
const recipeSaveButton = document.querySelector("#recipe-save-button");
const recipeList = document.querySelector("#recipe-list");
const exportRecipesButton = document.querySelector("#export-recipes");
const importRecipesInput = document.querySelector("#import-recipes");
const recipeBackupMessage = document.querySelector("#recipe-backup-message");
const recipeRecoveryMessage = document.querySelector("#recipe-recovery-message");
const recipeStorageKey = "recipes";
const recipeRecoveryKey = "recipes-recovery";
const recipeBackupVersion = 1;

// ===== RECEPŠU MEKLĒTĀJS =====

const recipeSearchInput = document.querySelector("#recipe-search");
const searchResultCount = document.querySelector("#search-result-count");

let damagedRecipeData = null;
let editingRecipeId = null;
let recipes = loadRecipes();
updateRecoveryControls();

function loadRecipes() {
  const raw = localStorage.getItem(recipeStorageKey);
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
      return saved;
    }
  } catch {
    // Atkopšanai ir vajadzīga tieši krātuvē nolasītā vērtība.
  }

  damagedRecipeData = raw;
  return [];
}

function updateRecipeSaveButton() {
  recipeSaveButton.disabled = damagedRecipeData !== null || pendingImageReader !== null;
}

function updateRecoveryControls() {
  const recovering = damagedRecipeData !== null;
  updateRecipeSaveButton();
  recipeSearchInput.disabled = recovering;
  exportRecipesButton.textContent = recovering
    ? "Lejupielādēt sākotnējos datus"
    : "Eksportēt receptes JSON";
  recipeRecoveryMessage.textContent = recovering
    ? "Saglabātās receptes neizdevās nolasīt. Sākotnējie dati paliek krātuvē. Importē recepšu JSON kopiju, lai atjaunotu sarakstu."
    : "";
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

function saveRecipes(recipesToSave = recipes, { recover = false } = {}) {
  const recipesAsText = JSON.stringify(recipesToSave);
  const recovering = damagedRecipeData !== null;

  if (recovering) {
    if (!recover) {
      throw new Error("Vispirms jāatjauno receptes no kopijas.");
    }

    archiveDamagedRecipes();
  }

  localStorage.setItem(recipeStorageKey, recipesAsText);

  if (recovering) {
    damagedRecipeData = null;
    updateRecoveryControls();
  }
}

function trySaveRecipeChange(nextRecipes, errorElement, message) {
  try {
    saveRecipes(nextRecipes);
  } catch {
    errorElement.textContent = message;
    return false;
  }

  recipes = nextRecipes;
  return true;
}

function exportRecipes() {
  const recovering = damagedRecipeData !== null;
  const backup = recovering
    ? damagedRecipeData
    : JSON.stringify({ version: recipeBackupVersion, recipes }, null, 2);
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

    const knownIds = new Set(recipes.map((recipe) => recipe.id));
    const added = [];
    for (const recipe of backup.recipes) {
      if (!knownIds.has(recipe.id)) {
        knownIds.add(recipe.id);
        added.push({
          ...recipe,
          basePortions: Number(recipe.basePortions ?? recipe.portions),
          ingredients: recipe.ingredients.map((ingredient) => ({
            ...ingredient,
            baseAmount: Number(ingredient.baseAmount ?? ingredient.amount),
          })),
        });
      }
    }

    if (added.length > 0 || damagedRecipeData !== null) {
      const nextRecipes = [...recipes, ...added];
      try {
        saveRecipes(nextRecipes, { recover: true });
      } catch {
        recipeBackupMessage.textContent = "Importētās receptes neizdevās saglabāt pārlūka krātuvē.";
        return;
      }

      recipes = nextRecipes;
      displayRecipes();
    }

    const skipped = backup.recipes.length - added.length;
    const message = added.length === 1 ? "Importēta 1 recepte." : `Importētas ${added.length} receptes.`;
    recipeBackupMessage.textContent = skipped > 0
      ? `${message} Izlaisti ${skipped} ieraksti ar jau esošu receptes ID.`
      : message;
  } finally {
    importRecipesInput.value = "";
    importRecipesInput.disabled = false;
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

function prepareRecipeScalingData() {
  let dataWasChanged = false;

  recipes.forEach(function (recipe) {
    const currentPortions = Number(recipe.portions) || 1;
    const basePortions = Number(recipe.basePortions);

    if (!Number.isFinite(basePortions) || basePortions < 1) {
      recipe.basePortions = currentPortions;
      recipe.portions = currentPortions;

      dataWasChanged = true;
    }

    recipe.ingredients.forEach(function (ingredient) {
      const baseAmount = Number(ingredient.baseAmount);

      if (!Number.isFinite(baseAmount)) {
        ingredient.baseAmount = Number(ingredient.amount) || 0;

        dataWasChanged = true;
      }
    });
  });

  if (dataWasChanged) {
    saveRecipes();
  }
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

  if (damagedRecipeData !== null) {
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

function setRecipeEditMode(recipeId) {
  editingRecipeId = recipeId;
  const editing = recipeId !== null;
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

function editRecipe(event) {
  const editButton = event.target.closest(".edit-recipe");
  if (!editButton) {
    return;
  }

  const recipe = recipes.find((item) => item.id === Number(editButton.dataset.id));
  if (!recipe) {
    return;
  }

  resetRecipeForm();
  setRecipeEditMode(recipe.id);

  const fields = {
    "#recipe-name": recipe.title,
    "#recipe-description": recipe.description,
    "#portions": recipe.portions,
    "#preparation-time": recipe.preparationTime,
    "#cooking-time": recipe.cookingTime,
    "#temperature": recipe.temperature,
    "#notes": recipe.notes,
  };
  Object.entries(fields).forEach(([selector, value]) => {
    document.querySelector(selector).value = value ?? "";
  });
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

  document.querySelector("#recipe-name").focus();
}

function saveRecipe(event) {
  event.preventDefault();
  if (pendingImageReader) {
    return;
  }

  recipeSaveError.textContent = "";

  // ===== NOLASA UN PĀRBAUDA PORCIJU SKAITU =====

  const portions = Number(document.querySelector("#portions").value);

  if (!Number.isInteger(portions) || portions < 1) {
    alert("Porciju skaitam jābūt veselam skaitlim, kas ir vismaz 1.");
    return;
  }
  const editedRecipe = editingRecipeId === null
    ? null
    : recipes.find((item) => item.id === editingRecipeId);

  if (editingRecipeId !== null && !editedRecipe) {
    recipeSaveError.textContent = "Rediģējamā recepte vairs nav sarakstā.";
    return;
  }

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

  const nextRecipes = editedRecipe
    ? recipes.map((item) => item === editedRecipe ? recipe : item)
    : [...recipes, recipe];
  try {
    saveRecipes(nextRecipes);
  } catch (error) {
    recipeSaveError.textContent = error.name === "QuotaExceededError"
      ? "Pārlūka krātuvē nepietiek vietas. Ievadītā recepte palika formā."
      : "Recepti neizdevās saglabāt. Ievadītā recepte palika formā. Mēģini vēlreiz.";
    return;
  }

  recipes = nextRecipes;
  displayRecipes();
  resetRecipeForm();
}
// ===== DZĒŠ IZVĒLĒTO RECEPTI =====

function deleteRecipe(event) {
  const deleteButton = event.target.closest(".delete-recipe");
  if (!deleteButton) {
    return;
  }

  const selectedRecipeId = Number(deleteButton.dataset.id);
  const nextRecipes = recipes.filter((recipe) => recipe.id !== selectedRecipeId);
  const error = deleteButton.closest(".recipe-card").querySelector(".recipe-delete-error");

  if (trySaveRecipeChange(
    nextRecipes,
    error,
    "Recepti neizdevās izdzēst. Tā palika sarakstā.",
  )) {
    if (editingRecipeId === selectedRecipeId) {
      resetRecipeForm();
    }
    displayRecipes();
  }
}
// ===== IZMAIŅA 6: PĀRRĒĶINA SASTĀVDAĻU DAUDZUMUS =====

function recalculatePortions(event) {
  const clickedButton = event.target.closest(".recalculate-portions");

  if (!clickedButton) {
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
  const nextRecipes = recipes.map((recipe) => recipe === selectedRecipe ? updatedRecipe : recipe);
  const error = portionsControl.querySelector(".recipe-portions-error");

  if (!trySaveRecipeChange(
    nextRecipes,
    error,
    "Porciju pārrēķinu neizdevās saglabāt. Joprojām redzami iepriekšējie daudzumi.",
  )) {
    portionsInput.value = selectedRecipe.portions;
    return;
  }

  displayRecipes();
}
// Saglabā jaunu vai rediģētu recepti
recipeForm.addEventListener("submit", saveRecipe);
cancelRecipeEditButton.addEventListener("click", resetRecipeForm);
recipeList.addEventListener("click", editRecipe);
exportRecipesButton.addEventListener("click", exportRecipes);
importRecipesInput.addEventListener("change", importRecipes);

// Dzēš izvēlēto recepti
recipeList.addEventListener("click", deleteRecipe);

// Pārrēķina sastāvdaļas jaunajam porciju skaitam
recipeList.addEventListener("click", recalculatePortions);

// Filtrē receptes katru reizi, kad meklētājā tiek ievadīts teksts
recipeSearchInput.addEventListener("input", displayRecipes);

// Pielāgo iepriekš saglabātās receptes jaunajai datu struktūrai
prepareRecipeScalingData();

// Parāda visas saglabātās receptes
displayRecipes();
