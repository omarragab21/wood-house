// Joint Wood House Furniture - Wishlist Page Controller

document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('.wishlist-page-wrapper')) {
    renderWishlistPage();
  }
});

function renderWishlistPage() {
  const container = document.querySelector('.wishlist-items-grid');
  const emptyStateEl = document.querySelector('.wishlist-empty-state');

  wishlist = Storage.get('wishlist', []);

  if (wishlist.length === 0) {
    if (container) container.style.display = 'none';
    if (emptyStateEl) emptyStateEl.style.display = 'block';
    return;
  }

  if (container) container.style.display = 'grid';
  if (emptyStateEl) emptyStateEl.style.display = 'none';

  if (container) {
    container.innerHTML = wishlist.map(item => `
      <article class="product-card reveal" data-product-id="${item.id}" style="border: 1px solid var(--color-border-light);">
        <div class="product-card-image-wrapper">
          <a href="product.html?slug=${item.slug}">
            <img class="product-card-image" src="${item.image}" alt="${item.name}" onerror="this.src='assets/images/product_walnut_chair.png'" />
          </a>
          <button class="remove-wishlist-item-btn" data-id="${item.id}" style="position: absolute; top: 12px; right: 12px; background-color: var(--color-white); color: var(--color-error); width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); z-index: 2;" title="Remove from Wishlist">
            <i class="fas fa-trash-alt"></i>
          </button>
        </div>
        
        <div class="product-card-info" style="padding: var(--spacing-sm); display: flex; flex-direction: column; flex-grow: 1;">
          <div class="product-card-category" style="font-size: 0.7rem; text-transform: uppercase; color: var(--color-gray); letter-spacing: 2px;">${item.category}</div>
          <a href="product.html?slug=${item.slug}">
            <h3 class="product-card-title" style="font-size: 1.1rem; font-weight: 500; margin-bottom: 8px;">${item.name}</h3>
          </a>
          <div style="font-size: 1.1rem; font-weight: 600; margin-bottom: var(--spacing-sm); margin-top: auto;">$${item.price}</div>
          
          <button class="btn btn-primary btn-sm qv-add-btn wishlist-add-cart-btn" data-id="${item.id}" style="width: 100%;">
            Add to Cart
          </button>
        </div>
      </article>
    `).join('');

    bindWishlistPageEvents(container);
  }

  // Trigger reveal animations
  initGlobalScrollAnimation();
}

function bindWishlistPageEvents(container) {
  // Add to cart click
  container.querySelectorAll('.wishlist-add-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.getAttribute('data-id'));
      addToCartGlobal(id, 1);
    });
  });

  // Remove item click
  container.querySelectorAll('.remove-wishlist-item-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.getAttribute('data-id'));
      
      // Update wishlist array
      wishlist = Storage.get('wishlist', []);
      const item = wishlist.find(i => i.id === id);
      wishlist = wishlist.filter(i => i.id !== id);
      Storage.set('wishlist', wishlist);
      
      updateHeaderCounters();
      renderWishlistPage();

      if (item) {
        Toast.show(`Removed "${item.name}" from your wishlist.`, 'warning');
      }
    });
  });
}
