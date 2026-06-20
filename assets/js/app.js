// Joint Wood House Furniture - Global Application Controller

document.addEventListener('DOMContentLoaded', () => {
  initGlobalControllers();
});

// ==========================================================================
// LOCAL STORAGE CORE HELPERS
// ==========================================================================
const Storage = {
  get(key, defaultValue = []) {
    try {
      let data = localStorage.getItem(`jwh_${key}`);
      const legacyData = localStorage.getItem(key);
      if (!data && legacyData) {
        data = legacyData;
        localStorage.setItem(`jwh_${key}`, legacyData);
        localStorage.removeItem(key);
      }
      return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
      console.error(`Error reading localStorage key "${key}":`, e);
      return defaultValue;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(`jwh_${key}`, JSON.stringify(value));
    } catch (e) {
      console.error(`Error writing localStorage key "${key}":`, e);
    }
  }
};

// Global states
let cart = Storage.get('cart', []);
let wishlist = Storage.get('wishlist', []);
let recentSearches = Storage.get('recent_searches', []);

function normalizeCartItems(rawCart = Storage.get('cart', [])) {
  if (!Array.isArray(rawCart)) return [];

  const merged = new Map();

  rawCart
    .map(item => {
      const productId = parseInt(item.id, 10);
      if (!Number.isFinite(productId)) return null;

      const product = typeof PRODUCTS_DATA !== 'undefined'
        ? PRODUCTS_DATA.find(p => p.id === productId)
        : null;

      const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);

      return {
        id: productId,
        name: item.name || product?.name || 'Furniture Item',
        price: Number(item.price ?? product?.price ?? 0),
        image: item.image || product?.images?.[0] || 'assets/images/product_walnut_chair.png',
        category: item.category || product?.category || 'Furniture',
        slug: item.slug || product?.slug || '',
        quantity
      };
    })
    .filter(Boolean)
    .forEach(item => {
      const existing = merged.get(item.id);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        merged.set(item.id, item);
      }
    });

  return Array.from(merged.values());
}

window.normalizeCartItems = normalizeCartItems;

const CartStore = {
  get() {
    const normalized = normalizeCartItems(Storage.get('cart', []));
    Storage.set('cart', normalized);
    return normalized;
  },

  set(items) {
    const normalized = normalizeCartItems(items);
    Storage.set('cart', normalized);
    cart = normalized;
    return normalized;
  },

  count() {
    return this.get().reduce((sum, item) => sum + item.quantity, 0);
  },

  add(productId, quantity = 1) {
    const normalizedProductId = parseInt(productId, 10);
    const normalizedQty = Math.max(1, parseInt(quantity, 10) || 1);
    if (!Number.isFinite(normalizedProductId)) return null;

    const product = typeof PRODUCTS_DATA !== 'undefined'
      ? PRODUCTS_DATA.find(p => p.id === normalizedProductId)
      : null;

    if (!product) return null;

    if (product.availability === 'Out of Stock' || product.stockQuantity <= 0) {
      return { error: 'out_of_stock', product };
    }

    const items = this.get();
    const existing = items.find(item => item.id === normalizedProductId);

    if (existing) {
      const nextQty = existing.quantity + normalizedQty;
      if (nextQty > product.stockQuantity) {
        return { error: 'stock_limit', product, stockQuantity: product.stockQuantity };
      }
      existing.quantity = nextQty;
    } else {
      items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.images[0],
        category: product.category,
        slug: product.slug,
        quantity: normalizedQty
      });
    }

    return { item: this.set(items).find(item => item.id === normalizedProductId), product, quantity: normalizedQty };
  },

  updateQuantity(productId, quantity) {
    const normalizedProductId = parseInt(productId, 10);
    const normalizedQty = parseInt(quantity, 10);
    if (!Number.isFinite(normalizedProductId)) return this.get();

    if (normalizedQty <= 0) {
      return this.remove(normalizedProductId);
    }

    const items = this.get();
    const item = items.find(entry => entry.id === normalizedProductId);
    if (item) item.quantity = normalizedQty;
    return this.set(items);
  },

  remove(productId) {
    const normalizedProductId = parseInt(productId, 10);
    return this.set(this.get().filter(item => item.id !== normalizedProductId));
  },

  clear() {
    return this.set([]);
  }
};

window.CartStore = CartStore;

// ==========================================================================
// GLOBAL CONTROLLERS & INITIALIZATION
// ==========================================================================
function initGlobalControllers() {
  updateHeaderCounters();
  initHeaderScroll();
  initMobileMenu();
  initSearchAutocomplete();
  initGlobalScrollAnimation();
}

// Update badges on icons
function updateHeaderCounters() {
  const cartBadges = document.querySelectorAll('.cart-count');
  const wishlistBadges = document.querySelectorAll('.wishlist-count');

  const totalCartQty = CartStore.count();
  
  cartBadges.forEach(badge => {
    badge.textContent = totalCartQty;
    badge.style.display = totalCartQty > 0 ? 'flex' : 'none';
  });

  wishlistBadges.forEach(badge => {
    badge.textContent = wishlist.length;
    badge.style.display = wishlist.length > 0 ? 'flex' : 'none';
  });
}

//Fixed shrinking header scroll effect
function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const handleScroll = () => {
    if (window.scrollY > 50) {
      header.classList.add('shrink');
    } else {
      header.classList.remove('shrink');
    }
  };

  // Run on load and scroll
  handleScroll();
  window.addEventListener('scroll', handleScroll);
}

// Mobile menu slider drawer
function initMobileMenu() {
  const toggleBtn = document.querySelector('.mobile-nav-toggle');
  const mainNav = document.querySelector('.main-navigation');
  
  if (!toggleBtn || !mainNav) return;

  // Create backdrop if it doesn't exist
  let backdrop = document.querySelector('.mobile-menu-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'drawer-backdrop mobile-menu-backdrop';
    document.body.appendChild(backdrop);
  }

  const toggleMenu = (open) => {
    const isOpening = open !== undefined ? open : !mainNav.classList.contains('open');
    if (isOpening) {
      mainNav.classList.add('open');
      backdrop.classList.add('active');
      toggleBtn.innerHTML = '<i class="fas fa-times"></i>';
    } else {
      mainNav.classList.remove('open');
      backdrop.classList.remove('active');
      toggleBtn.innerHTML = '<i class="fas fa-bars"></i>';
    }
  };

  toggleBtn.addEventListener('click', () => toggleMenu());
  backdrop.addEventListener('click', () => toggleMenu(false));
}

// ==========================================================================
// TOAST NOTIFICATIONS (NON-INTRUSIVE FEEDBACK POPOVER)
// ==========================================================================
const Toast = {
  container: null,

  createContainer() {
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
  },

  show(message, type = 'success', duration = 3500) {
    if (!this.container) {
      this.createContainer();
    }

    const toast = document.createElement('div');
    toast.className = `toast-message ${type}`;
    
    // Choose icon
    let iconClass = 'fa-check-circle';
    if (type === 'error') iconClass = 'fa-exclamation-circle';
    if (type === 'warning') iconClass = 'fa-exclamation-triangle';

    toast.innerHTML = `
      <i class="fas ${iconClass}"></i>
      <span class="toast-text">${message}</span>
      <button class="toast-close"><i class="fas fa-times"></i></button>
    `;

    this.container.appendChild(toast);

    // Close button trigger
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => this.dismiss(toast));

    // Auto-dismiss
    setTimeout(() => {
      this.dismiss(toast);
    }, duration);
  },

  dismiss(toast) {
    toast.style.animation = 'none';
    toast.offsetHeight; // Trigger reflow
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }
};

// ==========================================================================
// SEARCH AUTOCOMPLETE ENGINE
// ==========================================================================
function initSearchAutocomplete() {
  const searchToggles = document.querySelectorAll('.search-toggle-btn');
  
  if (searchToggles.length === 0) return;

  // Create search overlay modal DOM structure
  let searchOverlay = document.getElementById('searchOverlay');
  if (!searchOverlay) {
    searchOverlay = document.createElement('div');
    searchOverlay.id = 'searchOverlay';
    searchOverlay.className = 'drawer drawer-right';
    searchOverlay.innerHTML = `
      <div class="drawer-header">
        <h3 style="font-family: var(--font-sans); text-transform: uppercase; letter-spacing: 2px;">Search Furniture</h3>
        <button class="dialog-close-btn search-close-btn"><i class="fas fa-times"></i></button>
      </div>
      <div class="drawer-body">
        <div class="form-group" style="position: relative;">
          <input type="text" id="searchInput" class="form-control" placeholder="Search by name, category, material, room..." autocomplete="off" />
          <i class="fas fa-search" style="position: absolute; right: 16px; top: 14px; color: var(--color-gray);"></i>
        </div>
        
        <div class="search-recent-wrapper" style="margin-top: var(--spacing-md);">
          <h4 style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 2px; color: var(--color-gray); margin-bottom: var(--spacing-xs);">Recent Searches</h4>
          <ul class="search-recent-list" style="display: flex; flex-direction: column; gap: 8px;"></ul>
        </div>

        <div class="search-suggestions-wrapper" style="margin-top: var(--spacing-md); display: none;">
          <h4 style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 2px; color: var(--color-gray); margin-bottom: var(--spacing-xs);">Suggestions</h4>
          <div class="search-suggestions-list" style="display: flex; flex-direction: column; gap: 12px;"></div>
        </div>
      </div>
    `;
    document.body.appendChild(searchOverlay);
  }

  let searchBackdrop = document.querySelector('.search-backdrop');
  if (!searchBackdrop) {
    searchBackdrop = document.createElement('div');
    searchBackdrop.className = 'drawer-backdrop search-backdrop';
    document.body.appendChild(searchBackdrop);
  }

  const searchInput = document.getElementById('searchInput');
  const recentList = searchOverlay.querySelector('.search-recent-list');
  const suggestionsWrapper = searchOverlay.querySelector('.search-suggestions-wrapper');
  const suggestionsList = searchOverlay.querySelector('.search-suggestions-list');
  const recentWrapper = searchOverlay.querySelector('.search-recent-wrapper');

  const toggleSearch = (open) => {
    if (open) {
      searchOverlay.classList.add('open');
      searchBackdrop.classList.add('active');
      renderRecentSearches();
      setTimeout(() => searchInput.focus(), 150);
    } else {
      searchOverlay.classList.remove('open');
      searchBackdrop.classList.remove('active');
      searchInput.value = '';
      suggestionsWrapper.style.display = 'none';
      recentWrapper.style.display = 'block';
    }
  };

  searchToggles.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      toggleSearch(true);
    });
  });

  const closeBtn = searchOverlay.querySelector('.search-close-btn');
  closeBtn.addEventListener('click', () => toggleSearch(false));
  searchBackdrop.addEventListener('click', () => toggleSearch(false));

  // Render recent searches
  const renderRecentSearches = () => {
    recentSearches = Storage.get('recent_searches', []);
    if (recentSearches.length === 0) {
      recentList.innerHTML = '<li style="font-size: 0.85rem; color: var(--color-gray); opacity: 0.7;">No recent searches</li>';
      return;
    }

    recentList.innerHTML = recentSearches.slice(0, 5).map(query => `
      <li style="display: flex; justify-content: space-between; align-items: center;">
        <a href="shop.html?search=${encodeURIComponent(query)}" class="recent-query-link" style="font-size: 0.9rem; flex-grow: 1;">
          <i class="fas fa-history" style="margin-right: 8px; font-size: 0.75rem; color: var(--color-gray);"></i>${query}
        </a>
        <button class="remove-recent-btn" data-query="${query}" style="font-size: 0.75rem; color: var(--color-gray); padding: 4px;"><i class="fas fa-times"></i></button>
      </li>
    `).join('');

    // Bind event listeners
    recentList.querySelectorAll('.remove-recent-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const q = btn.getAttribute('data-query');
        recentSearches = recentSearches.filter(item => item !== q);
        Storage.set('recent_searches', recentSearches);
        renderRecentSearches();
      });
    });
  };

  // Perform search suggestion filtering
  searchInput.addEventListener('input', (e) => {
    const val = e.target.value.trim().toLowerCase();
    if (!val) {
      suggestionsWrapper.style.display = 'none';
      recentWrapper.style.display = 'block';
      return;
    }

    suggestionsWrapper.style.display = 'block';
    recentWrapper.style.display = 'none';

    // Search logic across products
    // We check if PRODUCTS_DATA is available (it will be loaded via script tags)
    if (typeof PRODUCTS_DATA === 'undefined') return;

    const matches = PRODUCTS_DATA.filter(p => 
      p.name.toLowerCase().includes(val) ||
      p.category.toLowerCase().includes(val) ||
      p.material.toLowerCase().includes(val) ||
      p.roomType.toLowerCase().includes(val)
    );

    if (matches.length === 0) {
      suggestionsList.innerHTML = '<div style="font-size: 0.9rem; color: var(--color-gray); padding: var(--spacing-xs) 0;">No results found</div>';
      return;
    }

    suggestionsList.innerHTML = matches.slice(0, 5).map(p => `
      <a href="product.html?slug=${p.slug}" class="suggestion-item" data-name="${p.name}" style="display: flex; gap: 12px; align-items: center; padding-bottom: 8px; border-bottom: 1px solid var(--color-light-gray);">
        <img src="${p.images[0]}" alt="${p.name}" style="width: 40px; height: 40px; object-fit: cover; border-radius: var(--radius-sm);" onerror="this.src='assets/images/product_walnut_chair.png'" />
        <div>
          <div style="font-size: 0.9rem; font-weight: 500; color: var(--color-black);">${p.name}</div>
          <div style="font-size: 0.7rem; color: var(--color-gray); text-transform: uppercase;">${p.category} • ${p.material}</div>
        </div>
        <div style="margin-left: auto; font-size: 0.85rem; font-weight: 600;">$${p.price}</div>
      </a>
    `).join('');

    // Bind analytics/recent search save on suggestion click
    suggestionsList.querySelectorAll('.suggestion-item').forEach(item => {
      item.addEventListener('click', () => {
        const name = item.getAttribute('data-name');
        saveRecentSearch(name);
      });
    });
  });

  // Enter press searches in shop
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const val = searchInput.value.trim();
      if (val) {
        saveRecentSearch(val);
        window.location.href = `shop.html?search=${encodeURIComponent(val)}`;
      }
    }
  });

  function saveRecentSearch(query) {
    let list = Storage.get('recent_searches', []);
    list = list.filter(item => item !== query);
    list.unshift(query);
    Storage.set('recent_searches', list.slice(0, 10));
  }
}

// ==========================================================================
// SCROLL ENTRANCE REVEAL (FALLBACK FOR BROWSER ANCHORS)
// ==========================================================================
function initGlobalScrollAnimation() {
  // If native view() is supported, we let CSS handle scrollport-driven animations
  if (CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) {
    // Flag elements to trigger CSS animation
    document.querySelectorAll('.reveal').forEach(el => {
      el.classList.add('scroll-animate');
      el.classList.remove('reveal'); // let timeline manage it
    });
    return;
  }

  // Fallback Intersection Observer
  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.15
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll('.reveal').forEach(el => {
    observer.observe(el);
  });
}
