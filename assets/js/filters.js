// Joint Wood House Furniture - Filter Logic and Controller

// Active filter state
const activeFilters = {
  category: [],
  roomType: [],
  material: [],
  color: [],
  size: [],
  availability: [],
  delivery: [], // 'fast', 'free'
  priceMin: 0,
  priceMax: 5000,
  rating: 0,
  discountOnly: false,
  search: '',
  sortBy: 'newest'
};

// ==========================================================================
// PURE FILTER LOGIC
// ==========================================================================
function filterProducts(products, filters) {
  return products.filter(product => {
    // 1. Search Query
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const match = 
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.material.toLowerCase().includes(q) ||
        product.roomType.toLowerCase().includes(q);
      if (!match) return false;
    }

    // 2. Category
    if (filters.category.length > 0 && !filters.category.includes(product.category)) {
      return false;
    }

    // 3. Room Type
    if (filters.roomType.length > 0 && !filters.roomType.includes(product.roomType)) {
      return false;
    }

    // 4. Material
    if (filters.material.length > 0 && !filters.material.includes(product.material)) {
      return false;
    }

    // 5. Color
    if (filters.color.length > 0 && !filters.color.includes(product.color)) {
      return false;
    }

    // 6. Size
    if (filters.size.length > 0 && !filters.size.includes(product.size)) {
      return false;
    }

    // 7. Availability
    if (filters.availability.length > 0 && !filters.availability.includes(product.availability)) {
      return false;
    }

    // 8. Delivery
    if (filters.delivery.includes('fast') && !product.hasFastDelivery) return false;
    if (filters.delivery.includes('free') && !product.hasFreeDelivery) return false;

    // 9. Price Range
    if (product.price < filters.priceMin || product.price > filters.priceMax) {
      return false;
    }

    // 10. Rating
    if (filters.rating > 0 && product.rating < filters.rating) {
      return false;
    }

    // 11. Discount Only
    if (filters.discountOnly && product.oldPrice <= product.price) {
      return false;
    }

    return true;
  });
}

// ==========================================================================
// SORT LOGIC
// ==========================================================================
function sortProducts(products, sortBy) {
  const sorted = [...products];
  switch (sortBy) {
    case 'price-low':
      return sorted.sort((a, b) => a.price - b.price);
    case 'price-high':
      return sorted.sort((a, b) => b.price - a.price);
    case 'best-selling':
      return sorted.sort((a, b) => (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0));
    case 'rating':
      return sorted.sort((a, b) => b.rating - a.rating);
    case 'newest':
    default:
      return sorted.sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0));
  }
}

// ==========================================================================
// APPLY & UI BINDING ENGINE
// ==========================================================================
function applyActiveFilters() {
  if (typeof PRODUCTS_DATA === 'undefined') return;

  // Filter
  let results = filterProducts(PRODUCTS_DATA, activeFilters);
  
  // Sort
  results = sortProducts(results, activeFilters.sortBy);

  // Update counts
  const countEl = document.querySelector('.product-count-val');
  if (countEl) {
    countEl.textContent = results.length;
  }

  // Render grid
  renderProductGrid(results);
}

function resetAllFilters() {
  // Clear lists
  activeFilters.category = [];
  activeFilters.roomType = [];
  activeFilters.material = [];
  activeFilters.color = [];
  activeFilters.size = [];
  activeFilters.availability = [];
  activeFilters.delivery = [];
  activeFilters.priceMin = 0;
  activeFilters.priceMax = 5000;
  activeFilters.rating = 0;
  activeFilters.discountOnly = false;

  // Reset inputs in DOM
  const form = document.querySelector('.filter-form');
  if (form) {
    form.reset();
  }

  // Reset custom price text display
  const priceDisplay = document.querySelector('.price-range-val');
  if (priceDisplay) {
    priceDisplay.textContent = '$0 - $5000';
  }

  // Apply
  applyActiveFilters();
}

// Hook up event listeners to DOM
function initFiltersUI() {
  // Price range slider slider event
  const priceSlider = document.getElementById('priceRangeSlider');
  const priceValText = document.querySelector('.price-range-val');
  
  if (priceSlider && priceValText) {
    priceSlider.addEventListener('input', (e) => {
      const maxVal = parseInt(e.target.value);
      activeFilters.priceMax = maxVal;
      priceValText.textContent = `$0 - $${maxVal}`;
      applyActiveFilters();
    });
  }

  // Bind checkbox changes
  const bindCheckboxes = (selector, filterKey) => {
    document.querySelectorAll(selector).forEach(checkbox => {
      checkbox.addEventListener('change', () => {
        const value = checkbox.value;
        if (checkbox.checked) {
          activeFilters[filterKey].push(value);
        } else {
          activeFilters[filterKey] = activeFilters[filterKey].filter(item => item !== value);
        }
        applyActiveFilters();
      });
    });
  };

  bindCheckboxes('.filter-category-checkbox', 'category');
  bindCheckboxes('.filter-room-checkbox', 'roomType');
  bindCheckboxes('.filter-material-checkbox', 'material');
  bindCheckboxes('.filter-color-checkbox', 'color');
  bindCheckboxes('.filter-size-checkbox', 'size');
  bindCheckboxes('.filter-availability-checkbox', 'availability');

  // Delivery check boxes
  document.querySelectorAll('.filter-delivery-checkbox').forEach(cb => {
    cb.addEventListener('change', () => {
      const val = cb.value;
      if (cb.checked) {
        activeFilters.delivery.push(val);
      } else {
        activeFilters.delivery = activeFilters.delivery.filter(item => item !== val);
      }
      applyActiveFilters();
    });
  });

  // Rating select
  document.querySelectorAll('.filter-rating-radio').forEach(radio => {
    radio.addEventListener('change', () => {
      activeFilters.rating = parseFloat(radio.value);
      applyActiveFilters();
    });
  });

  // Discount only checkbox
  const discountCb = document.querySelector('.filter-discount-checkbox');
  if (discountCb) {
    discountCb.addEventListener('change', () => {
      activeFilters.discountOnly = discountCb.checked;
      applyActiveFilters();
    });
  }

  // Reset button trigger
  const resetBtn = document.querySelector('.reset-filters-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', (e) => {
      e.preventDefault();
      resetAllFilters();
    });
  }

  // Sort dropdown select trigger
  const sortSelect = document.getElementById('sortBySelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      activeFilters.sortBy = e.target.value;
      applyActiveFilters();
    });
  }

  // Mobile Filter Drawer controls
  const filterDrawerBtn = document.querySelector('.shop-toolbar-filter-btn');
  const filterDrawer = document.getElementById('filterDrawer');
  
  if (filterDrawerBtn && filterDrawer) {
    let backdrop = document.querySelector('.filter-drawer-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'drawer-backdrop filter-drawer-backdrop';
      document.body.appendChild(backdrop);
    }

    const toggleDrawer = (open) => {
      if (open) {
        filterDrawer.classList.add('open');
        backdrop.classList.add('active');
      } else {
        filterDrawer.classList.remove('open');
        backdrop.classList.remove('active');
      }
    };

    filterDrawerBtn.addEventListener('click', () => toggleDrawer(true));
    filterDrawer.querySelector('.filter-close-btn').addEventListener('click', () => toggleDrawer(false));
    backdrop.addEventListener('click', () => toggleDrawer(false));
    
    // Connect Apply button inside mobile drawer
    const applyBtn = filterDrawer.querySelector('.apply-drawer-filters-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        applyActiveFilters();
        toggleDrawer(false);
      });
    }
  }
}
