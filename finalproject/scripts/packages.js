const FILTER_STORAGE_KEY = "wildpath_catalog_filters";

export async function loadPackagesCatalog(gridContainer, statsContainer, onSelectPackage) {
  if (!gridContainer) return;

  const budgetSelect = document.querySelector("#catalog-budget");
  const activitySelect = document.querySelector("#catalog-activity");
  const clearBtn = document.querySelector("#clear-catalog-filters");

  try {
    const response = await fetch("data/packages.json");
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    const packages = await response.json();
    if (!Array.isArray(packages) || packages.length === 0) {
      throw new Error("No package data available.");
    }

    const urlParams = new URLSearchParams(window.location.search);
    const savedFilters = JSON.parse(localStorage.getItem(FILTER_STORAGE_KEY) || "null");

    let activeBudget = urlParams.get("budget") || savedFilters?.budget || "all";
    let activeActivity = urlParams.get("activity") || savedFilters?.activity || "all";

    if (budgetSelect) budgetSelect.value = activeBudget;
    if (activitySelect) activitySelect.value = activeActivity;

    const renderFiltered = () => {
      const filtered = packages.filter((pkg) => {
        const matchesBudget = activeBudget === "all" || pkg.budgetTier === activeBudget;
        const matchesActivity = activeActivity === "all" || pkg.activity === activeActivity;
        return matchesBudget && matchesActivity;
      });

      const avgPrice = filtered.length > 0
        ? Math.round(filtered.reduce((acc, item) => acc + Number(item.price || 0), 0) / filtered.length)
        : 0;

      if (statsContainer) {
        statsContainer.textContent = filtered.length > 0
          ? `Showing ${filtered.length} of ${packages.length} packages (Avg. starting rate: $${avgPrice})`
          : `No packages match "${activeBudget}" and "${activeActivity}".`;
      }

      if (filtered.length === 0) {
        gridContainer.innerHTML = `<p>No matching trips found. Try resetting the filters.</p>`;
        return;
      }

      gridContainer.innerHTML = filtered
        .map(
          (pkg) => `
          <article class="wp-highlight">
            <img src="${pkg.image}" alt="${pkg.alt}" loading="lazy" width="600" height="375">
            <div class="wp-highlight-body">
              <span class="wp-season">${pkg.budgetLabel}</span>
              <h3>${pkg.title}</h3>
              <p class="price-tag">${pkg.priceLabel}</p>
              <p><strong>Location:</strong> ${pkg.location}</p>
              <p><strong>Duration:</strong> ${pkg.duration}</p>
              <p>${pkg.summary}</p>
              <button
                type="button"
                class="wp-btn wp-btn-outline view-package-btn"
                data-id="${pkg.id}"
              >
                View Details
              </button>
            </div>
          </article>
        `
        )
        .join("");

      gridContainer.querySelectorAll(".view-package-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = packages.find((entry) => entry.id === btn.dataset.id);
          if (found && typeof onSelectPackage === "function") {
            onSelectPackage(found);
          }
        });
      });
    };

    const saveAndRender = () => {
      activeBudget = budgetSelect ? budgetSelect.value : "all";
      activeActivity = activitySelect ? activitySelect.value : "all";
      localStorage.setItem(
        FILTER_STORAGE_KEY,
        JSON.stringify({ budget: activeBudget, activity: activeActivity })
      );
      renderFiltered();
    };

    budgetSelect?.addEventListener("change", saveAndRender);
    activitySelect?.addEventListener("change", saveAndRender);
    clearBtn?.addEventListener("click", () => {
      if (budgetSelect) budgetSelect.value = "all";
      if (activitySelect) activitySelect.value = "all";
      localStorage.removeItem(FILTER_STORAGE_KEY);
      activeBudget = "all";
      activeActivity = "all";
      renderFiltered();
    });

    renderFiltered();
  } catch (error) {
    console.error("Failed to load packages catalog:", error);
    gridContainer.innerHTML = `<p>Unable to load packages right now. Please try again later.</p>`;
  }
}