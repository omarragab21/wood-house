// Joint Wood House Furniture - Checkout Page Controller

document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('.checkout-page-layout')) {
    initCheckoutController();
  }
});

function initCheckoutController() {
  const steps = document.querySelectorAll('.checkout-step-panel');
  const stepIndicators = document.querySelectorAll('.checkout-step-indicator');
  const nextButtons = document.querySelectorAll('.step-next-btn');
  const prevButtons = document.querySelectorAll('.step-prev-btn');
  const placeOrderBtn = document.querySelector('.place-order-btn');
  
  let currentStep = 1;

  // Retrieve cart and summary info
  const cartItems = window.CartStore.get();
  let summary = Storage.get('order_summary', { subtotal: 0, discount: 0, deliveryFee: 50, grandTotal: 0 });

  if (cartItems.length === 0) {
    window.location.href = 'cart.html';
    return;
  }

  // Render static checkout summary details
  renderCheckoutSummary(cartItems, summary);

  // Hook Step Navigation next triggers
  nextButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (validateStep(currentStep)) {
        goToStep(currentStep + 1);
      }
    });
  });

  // Hook Step Navigation prev triggers
  prevButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      goToStep(currentStep - 1);
    });
  });

  // Watch delivery option switches (Standard, Fast, Free)
  const deliveryRadios = document.querySelectorAll('input[name="delivery_method"]');
  deliveryRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      const method = e.target.value;
      updateCheckoutDeliveryFee(method);
    });
  });

  // Place order final button click trigger
  if (placeOrderBtn) {
    placeOrderBtn.addEventListener('click', () => {
      placeMockOrder();
    });
  }

  function goToStep(stepNum) {
    steps.forEach(panel => panel.classList.remove('active'));
    stepIndicators.forEach(ind => ind.classList.remove('active', 'completed'));
    
    currentStep = stepNum;

    // Show panel
    document.getElementById(`stepPanel${currentStep}`).classList.add('active');

    // Update markers
    for (let i = 1; i <= stepIndicators.length; i++) {
      const ind = document.getElementById(`stepInd${i}`);
      if (i < currentStep) {
        ind.classList.add('completed');
      } else if (i === currentStep) {
        ind.classList.add('active');
      }
    }

    // Scroll to top of checkout header
    document.querySelector('.checkout-page-layout').scrollIntoView({ behavior: 'smooth' });

    // If review step, render the summary data collected
    if (currentStep === 4) {
      renderReviewDetails();
    }
  }

  // Check form inputs
  function validateStep(step) {
    if (step === 1) {
      // Address Step Validation
      const requiredFields = ['fullName', 'phone', 'city', 'area', 'street', 'buildingNumber'];
      let isValid = true;

      requiredFields.forEach(fieldId => {
        const input = document.getElementById(fieldId);
        if (input) {
          if (!input.value.trim()) {
            input.style.borderColor = 'var(--color-error)';
            isValid = false;
          } else {
            input.style.borderColor = '';
          }
        }
      });

      if (!isValid) {
        Toast.show('Please fill in all required address fields.', 'error');
      }
      return isValid;
    }
    return true; // Shipping and Payment steps have default selections
  }

  // Update totals panel based on shipping method chosen
  function updateCheckoutDeliveryFee(method) {
    // If order subtotal is free shipping qualifying
    const isFreePromo = summary.couponCode === 'JWHFREE' || summary.subtotal >= 1500;
    
    let shippingCost = 50;
    if (method === 'fast') {
      shippingCost = 100;
    } else if (method === 'free' || isFreePromo) {
      shippingCost = 0;
    }

    summary.deliveryFee = shippingCost;
    summary.grandTotal = summary.subtotal - summary.discount + shippingCost;
    Storage.set('order_summary', summary);

    // Update DOM texts
    const deliveryEl = document.querySelector('.checkout-summary-delivery-val');
    const totalEl = document.querySelector('.checkout-summary-total-val');
    
    if (deliveryEl) {
      deliveryEl.textContent = shippingCost === 0 ? 'Free' : `$${shippingCost}`;
      deliveryEl.style.color = shippingCost === 0 ? 'var(--color-success)' : '';
    }
    if (totalEl) totalEl.textContent = `$${summary.grandTotal}`;
  }

  // Render sidebar summary columns
  function renderCheckoutSummary(items, totals) {
    const listContainer = document.querySelector('.checkout-summary-items-list');
    if (!listContainer) return;

    listContainer.innerHTML = items.map(item => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 8px; border-bottom: 1px solid var(--color-border-light); margin-bottom: 8px; font-size: 0.85rem;">
        <div style="display: flex; gap: 8px; align-items: center; max-width: 70%;">
          <img src="${item.image}" alt="${item.name}" style="width: 40px; height: 40px; object-fit: cover; border-radius: var(--radius-sm);" onerror="this.src='assets/images/product_walnut_chair.png'" />
          <div>
            <div style="font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.name}</div>
            <div style="color: var(--color-gray); font-size: 0.75rem;">Qty: ${item.quantity}</div>
          </div>
        </div>
        <div style="font-weight: 600;">$${item.price * item.quantity}</div>
      </div>
    `).join('');

    const subtotalEl = document.querySelector('.checkout-summary-subtotal-val');
    const discountRow = document.querySelector('.checkout-summary-discount-row');
    const discountEl = document.querySelector('.checkout-summary-discount-val');
    const deliveryEl = document.querySelector('.checkout-summary-delivery-val');
    const totalEl = document.querySelector('.checkout-summary-total-val');

    if (subtotalEl) subtotalEl.textContent = `$${totals.subtotal}`;
    
    if (totals.discount > 0) {
      if (discountRow) discountRow.style.display = 'flex';
      if (discountEl) discountEl.textContent = `-$${totals.discount}`;
    } else {
      if (discountRow) discountRow.style.display = 'none';
    }

    if (deliveryEl) {
      deliveryEl.textContent = totals.deliveryFee === 0 ? 'Free' : `$${totals.deliveryFee}`;
      if (totals.deliveryFee === 0) deliveryEl.style.color = 'var(--color-success)';
    }

    if (totalEl) totalEl.textContent = `$${totals.grandTotal}`;
  }

  // Populate Review Panel Step 4 details
  function renderReviewDetails() {
    const rName = document.getElementById('reviewName');
    const rPhone = document.getElementById('reviewPhone');
    const rAddress = document.getElementById('reviewAddress');
    const rShip = document.getElementById('reviewShipping');
    const rPay = document.getElementById('reviewPayment');
    
    // Address data
    const fullName = document.getElementById('fullName').value;
    const phone = document.getElementById('phone').value;
    const city = document.getElementById('city').value;
    const area = document.getElementById('area').value;
    const street = document.getElementById('street').value;
    const bldg = document.getElementById('buildingNumber').value;
    const notes = document.getElementById('notes').value;

    if (rName) rName.textContent = fullName;
    if (rPhone) rPhone.textContent = phone;
    if (rAddress) rAddress.textContent = `${bldg}, ${street} St, ${area}, ${city} ${notes ? `(Notes: ${notes})` : ''}`;

    // Shipping data
    const selectedShip = document.querySelector('input[name="delivery_method"]:checked').value;
    let shipText = 'Standard Delivery (3-5 Days)';
    if (selectedShip === 'fast') shipText = 'Fast Express Delivery (1-2 Days)';
    if (selectedShip === 'free') shipText = 'Free Shipping Service';
    if (rShip) rShip.textContent = shipText;

    // Payment method
    const selectedPay = document.querySelector('input[name="payment_method"]:checked').value;
    let payText = 'Cash on Delivery';
    if (selectedPay === 'card') payText = 'Credit / Debit Card Online';
    if (selectedPay === 'wallet') payText = 'Digital Wallet Transfer';
    if (rPay) rPay.textContent = payText;
  }

  // Generate order and save to localStorage
  function placeMockOrder() {
    const orders = Storage.get('orders', []);
    
    // Collect order details
    const fullName = document.getElementById('fullName').value;
    const phone = document.getElementById('phone').value;
    const city = document.getElementById('city').value;
    const area = document.getElementById('area').value;
    const street = document.getElementById('street').value;
    const bldg = document.getElementById('buildingNumber').value;
    
    const deliveryMethod = document.querySelector('input[name="delivery_method"]:checked').value;
    const paymentMethod = document.querySelector('input[name="payment_method"]:checked').value;

    const orderNum = 'JWH-' + Math.floor(100000 + Math.random() * 900000);
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    const newOrder = {
      orderNumber: orderNum,
      date: dateStr,
      items: cartItems,
      subtotal: summary.subtotal,
      discount: summary.discount,
      deliveryFee: summary.deliveryFee,
      grandTotal: summary.grandTotal,
      deliveryMethod: deliveryMethod,
      paymentMethod: paymentMethod,
      shippingAddress: {
        fullName,
        phone,
        city,
        area,
        street,
        buildingNumber: bldg
      },
      status: 'Pending' // Initial WooCommerce status
    };

    // Save to list
    orders.unshift(newOrder);
    Storage.set('orders', orders);

    // Clear cart and promo codes
    window.CartStore.clear();
    Storage.set('applied_coupon', null);
    updateHeaderCounters();

    // Show confirmation order success screen
    showSuccessScreen(orderNum);
  }

  // Render dynamic success card directly in the panel
  function showSuccessScreen(orderNumber) {
    const container = document.querySelector('.checkout-page-layout');
    if (!container) return;

    container.style.display = 'block';
    container.innerHTML = `
      <div class="reveal" style="max-width: 600px; margin: 0 auto; text-align: center; padding: var(--spacing-xl) 0; background-color: var(--color-white); border: 1px solid var(--color-border-light); border-radius: var(--radius-md); box-shadow: var(--shadow-md);">
        <i class="fas fa-check-circle" style="font-size: 4rem; color: var(--color-success); margin-bottom: var(--spacing-sm);"></i>
        <h2 style="font-size: 2.2rem; font-family: var(--font-sans); margin-bottom: var(--spacing-xs)">Thank You For Your Order!</h2>
        <p style="color: var(--color-gray); font-size: 1.05rem; margin-bottom: var(--spacing-md)">Your order has been placed successfully. Timeless wood designs are on their way to you.</p>
        
        <div style="background-color: var(--color-light-gray); padding: var(--spacing-md); border-radius: var(--radius-sm); margin: var(--spacing-md) auto; max-width: 80%; text-align: left; border: 1px solid var(--color-border-light);">
          <div style="margin-bottom: 8px;"><strong>Order Number:</strong> <span style="font-family: monospace; font-size: 1rem; color: var(--color-wood); font-weight: 700;">${orderNumber}</span></div>
          <div style="margin-bottom: 8px;"><strong>Status:</strong> <span style="color: var(--color-warning); font-weight: 600;">Pending Confirmation</span></div>
          <div style="font-size: 0.85rem; color: var(--color-gray);">An email receipt and shipping schedule have been sent.</div>
        </div>

        <div style="display: flex; gap: var(--spacing-sm); justify-content: center; margin-top: var(--spacing-md);">
          <a href="orders.html" class="btn btn-primary">Track Order</a>
          <a href="shop.html" class="btn btn-secondary">Continue Shopping</a>
        </div>
      </div>
    `;
    
    initGlobalScrollAnimation();
  }
}
