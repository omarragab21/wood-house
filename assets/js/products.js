// Joint Wood House Furniture - Product Layout Controller

document.addEventListener('DOMContentLoaded', () => {
  bindStandaloneCartButtons();
});

// ==========================================================================
// RENDER PRODUCT CARD LOOP
// ==========================================================================
function renderProductGrid(products, containerSelector = '.product-grid') {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  if (products.length === 0) {
    container.innerHTML = `
      <div class="shop-empty-state">
        <i class="fas fa-couch"></i>
        <h3 style="font-size: 1.5rem; margin-top: var(--spacing-sm); font-family: var(--font-sans)">No Products Match Your Selection</h3>
        <p style="color: var(--color-gray); margin-bottom: var(--spacing-md)">Try clearing your filters or searching for something else.</p>
        <button class="btn btn-primary" onclick="resetAllFilters()">Reset Filters</button>
      </div>
    `;
    return;
  }

  // Check which products are in wishlist
  const currentWishlist = Storage.get('wishlist', []);

  container.innerHTML = products.map(product => {
    const isDiscounted = product.oldPrice > product.price;
    const isWishlisted = currentWishlist.some(item => item.id === product.id);
    
    // Construct badges
    let badgesHTML = '';
    if (product.isFeatured) badgesHTML += `<span class="badge badge-featured">Featured</span>`;
    if (isDiscounted) badgesHTML += `<span class="badge badge-discount">-${product.discountPercentage}%</span>`;
    if (product.isNewArrival) badgesHTML += `<span class="badge badge-new">New</span>`;

    // Rating stars HTML
    const filledStars = Math.floor(product.rating);
    const hasHalf = product.rating % 1 >= 0.5;
    let starsHTML = '';
    for (let i = 1; i <= 5; i++) {
      if (i <= filledStars) {
        starsHTML += '<i class="fas fa-star"></i>';
      } else if (i === filledStars + 1 && hasHalf) {
        starsHTML += '<i class="fas fa-star-half-alt"></i>';
      } else {
        starsHTML += '<i class="far fa-star"></i>';
      }
    }

    return `
      <article class="product-card reveal" data-product-id="${product.id}">
        <div class="product-card-image-wrapper">
          <a href="product.html?slug=${product.slug}">
            <img class="product-card-image" src="${product.images[0]}" alt="${product.name}" onerror="this.src='assets/images/product_walnut_chair.png'" />
          </a>
          <div class="product-badges">
            ${badgesHTML}
          </div>
          <div class="product-card-actions">
            <button class="product-card-btn wishlist-toggle-btn ${isWishlisted ? 'active' : ''}" data-id="${product.id}" title="Add to Wishlist">
              <i class="${isWishlisted ? 'fas' : 'far'} fa-heart"></i>
            </button>
            <button class="product-card-btn quick-view-btn" data-id="${product.id}" title="Quick View">
              <i class="fas fa-expand"></i>
            </button>
            <button class="product-card-btn add-to-cart-btn" data-id="${product.id}" title="Add to Cart">
              <i class="fas fa-shopping-bag"></i>
            </button>
          </div>
        </div>
        
        <div class="product-card-info">
          <div class="product-card-category">${product.category}</div>
          <a href="product.html?slug=${product.slug}">
            <h3 class="product-card-title">${product.name}</h3>
          </a>
          <div class="product-card-rating">
            <div class="star-rating">${starsHTML}</div>
            <span class="product-card-reviews">(${product.reviewsCount})</span>
          </div>
          <div class="product-card-price-row">
            ${isDiscounted ? `<span class="price-old">$${product.oldPrice}</span>` : ''}
            <span class="price-current">$${product.price}</span>
          </div>
        </div>

        <!-- Mobile-friendly Add To Cart Bar -->
        <button class="product-card-mobile-buy add-to-cart-btn" data-id="${product.id}">
          Add to Cart
        </button>
      </article>
    `;
  }).join('');

  // Re-run scroll animations
  initGlobalScrollAnimation();

  // Bind events to rendered elements
  bindProductCardEvents(container);
}

// ==========================================================================
// CARD ACTION TRIGGERS
// ==========================================================================
function bindProductCardEvents(container) {
  // Add to cart click
  container.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.dataset.cartBound = 'true';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = parseInt(btn.getAttribute('data-id'));
      addToCartGlobal(id, 1);
    });
  });

  // Wishlist heart toggle click
  container.querySelectorAll('.wishlist-toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = parseInt(btn.getAttribute('data-id'));
      toggleWishlistGlobal(id, btn);
    });
  });

  // Quick view click
  container.querySelectorAll('.quick-view-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = parseInt(btn.getAttribute('data-id'));
      openQuickView(id);
    });
  });
}

function bindStandaloneCartButtons() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (!btn || btn.dataset.cartBound === 'true') return;

    const productId = parseInt(btn.getAttribute('data-id'), 10);
    if (!Number.isFinite(productId)) return;

    e.preventDefault();
    addToCartGlobal(productId, 1);
  });
}

// ==========================================================================
// NATIVE QUICK VIEW MODAL DIALOG
// ==========================================================================
function openQuickView(productId) {
  const product = PRODUCTS_DATA.find(p => p.id === productId);
  if (!product) return;

  // Create Quick View Dialog element if it doesn't exist
  let qvDialog = document.getElementById('quickViewDialog');
  if (!qvDialog) {
    qvDialog = document.createElement('dialog');
    qvDialog.id = 'quickViewDialog';
    qvDialog.setAttribute('closedby', 'any');
    qvDialog.setAttribute('aria-labelledby', 'qvTitle');
    document.body.appendChild(qvDialog);
  }

  // Render product details inside the dialog
  const isDiscounted = product.oldPrice > product.price;
  
  qvDialog.innerHTML = `
    <div class="dialog-header">
      <h3 id="qvTitle" style="font-family: var(--font-sans); text-transform: uppercase; letter-spacing: 2px;">Quick View</h3>
      <button class="dialog-close-btn qv-close-trigger"><i class="fas fa-times"></i></button>
    </div>
    <div class="dialog-body" style="padding: var(--spacing-md); max-height: 80vh; overflow-y: auto;">
      <div class="qv-split-grid">
        
        <!-- Gallery Preview -->
        <div class="product-gallery">
          <div class="product-main-preview" style="background-color: var(--color-light-gray); overflow: hidden; aspect-ratio: 1; border-radius: var(--radius-sm);">
            <img id="qvMainImg" src="${product.images[0]}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='assets/images/product_walnut_chair.png'" />
          </div>
          <div class="product-gallery-thumbnails" style="display: flex; gap: 8px; margin-top: 8px;">
            ${product.images.map((img, i) => `
              <button class="qv-thumb-btn ${i === 0 ? 'active' : ''}" data-src="${img}" style="width: 60px; height: 60px; border: 1px solid var(--color-border-light); border-radius: var(--radius-sm); overflow: hidden;">
                <img src="${img}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='assets/images/product_walnut_chair.png'" />
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Info summary -->
        <div class="product-summary" style="display: flex; flex-direction: column; gap: 12px;">
          <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--color-gray); letter-spacing: 2px;">${product.category}</div>
          <h2 style="font-size: 1.8rem; font-family: var(--font-sans);">${product.name}</h2>
          
          <div style="display: flex; align-items: center; gap: 8px;">
            <div class="star-rating">
              ${'<i class="fas fa-star"></i>'.repeat(Math.floor(product.rating))}
              ${product.rating % 1 >= 0.5 ? '<i class="fas fa-star-half-alt"></i>' : ''}
              ${'<i class="far fa-star"></i>'.repeat(5 - Math.ceil(product.rating))}
            </div>
            <span style="font-size: 0.8rem; color: var(--color-gray)">(${product.reviewsCount} reviews)</span>
          </div>

          <div style="font-size: 1.5rem; font-weight: 600;">
            ${isDiscounted ? `<span class="price-old" style="margin-right: 12px;">$${product.oldPrice}</span>` : ''}
            <span class="price-current" style="color: var(--color-wood)">$${product.price}</span>
          </div>

          <p style="font-size: 0.9rem; color: var(--color-charcoal); line-height: 1.6;">${product.description}</p>

          <!-- Specifications Summary -->
          <div style="margin: 12px 0; border-top: 1px solid var(--color-border-light); border-bottom: 1px solid var(--color-border-light); padding: 8px 0;">
            <div style="font-size: 0.8rem; display: flex; justify-content: space-between; margin-bottom: 4px;"><strong>Material:</strong> <span>${product.material}</span></div>
            <div style="font-size: 0.8rem; display: flex; justify-content: space-between; margin-bottom: 4px;"><strong>Dimensions:</strong> <span>${product.width}W x ${product.depth}D x ${product.height}H cm</span></div>
            <div style="font-size: 0.8rem; display: flex; justify-content: space-between; margin-bottom: 4px;"><strong>Availability:</strong> <span style="color: ${product.availability === 'In Stock' ? 'var(--color-success)' : 'var(--color-error)'}">${product.availability}</span></div>
          </div>

          <!-- Add to Cart Controls -->
          <div style="display: flex; gap: 12px; align-items: center; margin-top: 12px;">
            <div class="quantity-selector">
              <button class="quantity-btn qv-qty-minus">-</button>
              <input type="text" class="quantity-input qv-qty-val" value="1" readonly />
              <button class="quantity-btn qv-qty-plus">+</button>
            </div>
            <button class="btn btn-primary qv-add-btn" data-id="${product.id}" style="flex-grow: 1;">
              Add To Cart
            </button>
          </div>
          
          <button class="btn btn-secondary qv-view-full-btn" onclick="window.location.href='product.html?slug=${product.slug}'">
            View Full Details
          </button>
        </div>
      </div>
    </div>
  `;

  // Bind close buttons
  const closeBtn = qvDialog.querySelector('.qv-close-trigger');
  closeBtn.addEventListener('click', () => qvDialog.close());

  // Bind gallery thumbnails
  const mainImg = qvDialog.querySelector('#qvMainImg');
  const thumbBtns = qvDialog.querySelectorAll('.qv-thumb-btn');
  thumbBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      thumbBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      mainImg.src = btn.getAttribute('data-src');
    });
  });

  // Bind quantity selector
  const qtyInput = qvDialog.querySelector('.qv-qty-val');
  const minusBtn = qvDialog.querySelector('.qv-qty-minus');
  const plusBtn = qvDialog.querySelector('.qv-qty-plus');
  
  minusBtn.addEventListener('click', () => {
    let val = parseInt(qtyInput.value);
    if (val > 1) qtyInput.value = val - 1;
  });

  plusBtn.addEventListener('click', () => {
    let val = parseInt(qtyInput.value);
    if (val < product.stockQuantity) qtyInput.value = val + 1;
  });

  // Bind add to cart click
  const qvAddBtn = qvDialog.querySelector('.qv-add-btn');
  qvAddBtn.addEventListener('click', () => {
    const qty = parseInt(qtyInput.value);
    addToCartGlobal(product.id, qty);
    qvDialog.close();
  });

  // Open modal native API
  qvDialog.showModal();

  // Fallback for click outside Backdrop closing (Safari fallback)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    qvDialog.addEventListener('click', (event) => {
      if (event.target !== qvDialog) return;
      const rect = qvDialog.getBoundingClientRect();
      const isDialogContent = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      if (!isDialogContent) {
        qvDialog.close();
      }
    });
  }
}

// ==========================================================================
// GLOBAL ADD TO CART & WISHLIST HELPERS
// ==========================================================================
function addToCartGlobal(productId, quantity) {
  const result = window.CartStore.add(productId, quantity);
  if (!result) return;

  if (result.error === 'out_of_stock') {
    Toast.show('Sorry, this product is currently out of stock.', 'error');
    return;
  }

  if (result.error === 'stock_limit') {
    Toast.show(`Cannot exceed available stock (${result.stockQuantity} items)`, 'warning');
    return;
  }

  updateHeaderCounters();

  // Pulse cart icon animation
  const cartIcon = document.querySelector('.header-action-btn .fa-shopping-bag');
  if (cartIcon) {
    cartIcon.parentElement.classList.add('pulse');
    setTimeout(() => cartIcon.parentElement.classList.remove('pulse'), 500);
  }

  Toast.show(`Added ${result.quantity}x "${result.product.name}" to your cart.`, 'success');
}

function toggleWishlistGlobal(productId, btnElement) {
  wishlist = Storage.get('wishlist', []);
  
  const product = PRODUCTS_DATA.find(p => p.id === productId);
  if (!product) return;

  const index = wishlist.findIndex(item => item.id === productId);
  
  if (index > -1) {
    // Remove
    wishlist.splice(index, 1);
    btnElement.classList.remove('active');
    btnElement.querySelector('i').className = 'far fa-heart';
    Toast.show(`Removed "${product.name}" from your wishlist.`, 'warning');
  } else {
    // Add
    wishlist.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.images[0],
      category: product.category,
      slug: product.slug
    });
    btnElement.classList.add('active');
    btnElement.querySelector('i').className = 'fas fa-heart';
    Toast.show(`Added "${product.name}" to your wishlist.`, 'success');
  }

  Storage.set('wishlist', wishlist);
  updateHeaderCounters();
}
