// Joint Wood House Furniture - Shopping Cart Logic

document.addEventListener('DOMContentLoaded', () => {
  // Initialize only if on the cart page
  if (document.querySelector('.cart-page-layout')) {
    // Check if the cart is empty or if we should force load demo data
    const params = new URLSearchParams(window.location.search);
    const hasDemoParam = params.get('final-cart-page') === '1' || params.get('demo') === '1';
    
    let currentCart = window.CartStore.get();
    if (currentCart.length === 0 || hasDemoParam) {
      // Injects premium demo products into cart
      const demoItems = [
        {
          id: 1,
          name: 'Walnut Lounge Chair',
          price: 850,
          image: 'assets/images/product_walnut_chair.png',
          category: 'Chairs',
          slug: 'walnut-lounge-chair',
          quantity: 2
        },
        {
          id: 3,
          name: 'Charcoal Boucle Lounge Sofa',
          price: 3100,
          image: 'assets/images/hero_living_room.png',
          category: 'Sofas',
          slug: 'charcoal-boucle-sofa',
          quantity: 1
        }
      ];
      window.CartStore.set(demoItems);
      if (typeof updateHeaderCounters === 'function') {
        updateHeaderCounters();
      }
    }
    
    renderCartPage();
    initPromoCodeController();
  }
});

// Applied Promo Codes state
let activeCoupon = Storage.get('applied_coupon', null); // { code: '...', discountPercent: 10, freeShipping: false }

// ==========================================================================
// RENDER CART PAGE ELEMENTS
// ==========================================================================
function renderCartPage() {
  const cartTableBody = document.querySelector('.cart-table-body');
  const cartSummaryEl = document.querySelector('.cart-summary-wrapper');
  const emptyStateEl = document.querySelector('.cart-empty-state');
  const layoutEl = document.querySelector('.cart-page-layout');

  // Load latest cart array
  cart = window.CartStore.get();

  if (cart.length === 0) {
    if (layoutEl) layoutEl.style.display = 'none';
    if (emptyStateEl) emptyStateEl.style.display = 'block';
    return;
  }

  if (layoutEl) layoutEl.style.display = 'grid';
  if (emptyStateEl) emptyStateEl.style.display = 'none';

  // Render Line items
  if (cartTableBody) {
    cartTableBody.innerHTML = cart.map(item => {
      const itemSubtotal = item.price * item.quantity;
      return `
        <tr class="cart-item" data-id="${item.id}">
          <td class="product-thumbnail" data-title="Product">
            <img src="${item.image}" alt="${item.name}" style="width: 80px; height: 80px; object-fit: cover; border-radius: var(--radius-sm);" onerror="this.src='assets/images/product_walnut_chair.png'" />
          </td>
          <td class="product-name" data-title="Name" style="font-weight: 500;">
            <a href="product.html?slug=${item.slug || item.name.toLowerCase().replace(/ /g, '-')}">${item.name}</a>
            <div style="font-size: 0.75rem; color: var(--color-gray); text-transform: uppercase; margin-top: 4px;">${item.category}</div>
          </td>
          <td class="product-price" data-title="Price">$${item.price}</td>
          <td class="product-quantity" data-title="Quantity">
            <div class="quantity-selector">
              <button class="quantity-btn cart-qty-minus" data-id="${item.id}">-</button>
              <input type="text" class="quantity-input cart-qty-val" value="${item.quantity}" readonly />
              <button class="quantity-btn cart-qty-plus" data-id="${item.id}">+</button>
            </div>
          </td>
          <td class="product-subtotal" data-title="Subtotal" style="font-weight: 600;">$${itemSubtotal}</td>
          <td class="product-remove" data-title="Remove">
            <button class="remove-cart-item-btn" data-id="${item.id}" style="color: var(--color-error); padding: 8px;"><i class="fas fa-trash-alt"></i></button>
          </td>
        </tr>
      `;
    }).join('');

    bindCartLineEvents(cartTableBody);
  }

  // Update Totals Summary
  calculateCartTotals();
}

// Bind clicks inside cart lines
function bindCartLineEvents(container) {
  // Quantity Decrease
  container.querySelectorAll('.cart-qty-minus').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.getAttribute('data-id'));
      updateCartItemQty(id, -1);
    });
  });

  // Quantity Increase
  container.querySelectorAll('.cart-qty-plus').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.getAttribute('data-id'));
      updateCartItemQty(id, 1);
    });
  });

  // Remove Item
  container.querySelectorAll('.remove-cart-item-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.getAttribute('data-id'));
      removeCartItemGlobal(id);
    });
  });
}

// Modify Line Quantity
function updateCartItemQty(productId, delta) {
  cart = window.CartStore.get();
  const idx = cart.findIndex(item => item.id === productId);
  if (idx === -1) return;

  const currentQty = cart[idx].quantity;
  const newQty = currentQty + delta;

  // Verify stock constraints (mock limit using data.js if available)
  if (typeof PRODUCTS_DATA !== 'undefined') {
    const prod = PRODUCTS_DATA.find(p => p.id === productId);
    if (prod && newQty > prod.stockQuantity) {
      Toast.show(`Cannot exceed available stock (${prod.stockQuantity} items)`, 'warning');
      return;
    }
  }

  if (newQty <= 0) {
    removeCartItemGlobal(productId);
  } else {
    window.CartStore.updateQuantity(productId, newQty);
    updateHeaderCounters();
    renderCartPage();
  }
}

// Remove Line Item
function removeCartItemGlobal(productId) {
  cart = window.CartStore.get();
  const item = cart.find(i => i.id === productId);
  if (!item) return;

  window.CartStore.remove(productId);
  updateHeaderCounters();
  renderCartPage();

  Toast.show(`Removed "${item.name}" from your cart.`, 'warning');
}

// ==========================================================================
// TOTAL CALCULATOR (SUBTOTAL, COUPLINGS, SHIPPING, TAX)
// ==========================================================================
function calculateCartTotals() {
  cart = window.CartStore.get();
  
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  // Calculate discount percentage from coupon
  let discount = 0;
  if (activeCoupon) {
    discount = Math.round(subtotal * (activeCoupon.discountPercent / 100));
  }

  // Calculate delivery fee (Standard: $50, Free over $1500, or Free Coupon JWHFREE)
  let deliveryFee = 50;
  if (subtotal >= 1500 || (activeCoupon && activeCoupon.freeShipping)) {
    deliveryFee = 0;
  }

  const grandTotal = subtotal - discount + deliveryFee;

  // Save totals in localStorage for Checkout retrieval
  const orderSummary = {
    subtotal,
    discount,
    deliveryFee,
    grandTotal,
    couponCode: activeCoupon ? activeCoupon.code : null
  };
  Storage.set('order_summary', orderSummary);

  // Update DOM summaries
  const subtotalValEl = document.querySelector('.summary-subtotal-val');
  const discountRowEl = document.querySelector('.summary-discount-row');
  const discountValEl = document.querySelector('.summary-discount-val');
  const deliveryValEl = document.querySelector('.summary-delivery-val');
  const totalValEl = document.querySelector('.summary-total-val');

  if (subtotalValEl) subtotalValEl.textContent = `$${subtotal}`;
  
  if (discount > 0) {
    if (discountRowEl) discountRowEl.style.display = 'flex';
    if (discountValEl) discountValEl.textContent = `-$${discount}`;
  } else {
    if (discountRowEl) discountRowEl.style.display = 'none';
  }

  if (deliveryValEl) {
    deliveryValEl.textContent = deliveryFee === 0 ? 'Free' : `$${deliveryFee}`;
    if (deliveryFee === 0) {
      deliveryValEl.style.color = 'var(--color-success)';
      deliveryValEl.style.fontWeight = '600';
    } else {
      deliveryValEl.style.color = '';
      deliveryValEl.style.fontWeight = '';
    }
  }

  if (totalValEl) totalValEl.textContent = `$${grandTotal}`;
}

// ==========================================================================
// PROMO CODE REDEEM ENGINE
// ==========================================================================
function initPromoCodeController() {
  const promoInput = document.querySelector('.promo-code-input');
  const promoBtn = document.querySelector('.promo-code-submit-btn');
  const activePromoWrapper = document.querySelector('.active-promo-badge-wrapper');

  if (!promoInput || !promoBtn) return;

  const renderActivePromoBadge = () => {
    activeCoupon = Storage.get('applied_coupon', null);
    if (activePromoWrapper) {
      if (activeCoupon) {
        activePromoWrapper.innerHTML = `
          <div class="badge-active-promo" style="display: inline-flex; align-items: center; gap: 8px; background-color: var(--color-light-gray); padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid var(--color-border-light); font-size: 0.8rem; margin-top: 8px;">
            <i class="fas fa-tag" style="color: var(--color-wood)"></i>
            <span>Promo <strong>${activeCoupon.code}</strong> Applied</span>
            <button class="remove-promo-btn" style="color: var(--color-error); font-size: 0.8rem; margin-left: 6px;"><i class="fas fa-times-circle"></i></button>
          </div>
        `;
        activePromoWrapper.querySelector('.remove-promo-btn').addEventListener('click', () => {
          Storage.set('applied_coupon', null);
          Toast.show('Promo code removed.', 'warning');
          renderActivePromoBadge();
          calculateCartTotals();
        });
      } else {
        activePromoWrapper.innerHTML = '';
      }
    }
  };

  renderActivePromoBadge();

  promoBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const code = promoInput.value.trim().toUpperCase();
    if (!code) return;

    if (code === 'WOOD10') {
      const coupon = { code: 'WOOD10', discountPercent: 10, freeShipping: false };
      Storage.set('applied_coupon', coupon);
      Toast.show('Promo applied! 10% discount on items subtotal.', 'success');
      renderActivePromoBadge();
      calculateCartTotals();
      promoInput.value = '';
    } else if (code === 'JWHFREE') {
      const coupon = { code: 'JWHFREE', discountPercent: 0, freeShipping: true };
      Storage.set('applied_coupon', coupon);
      Toast.show('Promo applied! Free delivery service unlocked.', 'success');
      renderActivePromoBadge();
      calculateCartTotals();
      promoInput.value = '';
    } else {
      Toast.show('Invalid promo code. Try WOOD10 or JWHFREE.', 'error');
    }
  });
}
