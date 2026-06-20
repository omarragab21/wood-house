// Joint Wood House Furniture - Placed Orders Tracker

document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('.orders-page-wrapper')) {
    renderOrdersPage();
  }
});

// Mock Status Timelines Map
const STATUS_INDEX_MAP = {
  'Pending': 1,
  'Confirmed': 2,
  'Preparing': 3,
  'Out for Delivery': 4,
  'Delivered': 5,
  'Cancelled': 0
};

const STATUS_STEPS = ['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered'];

// ==========================================================================
// RENDER ORDERS HISTORY
// ==========================================================================
function renderOrdersPage() {
  const container = document.querySelector('.orders-list-wrapper');
  const emptyStateEl = document.querySelector('.orders-empty-state');

  const orders = Storage.get('orders', []);

  if (orders.length === 0) {
    if (container) container.style.display = 'none';
    if (emptyStateEl) emptyStateEl.style.display = 'block';
    return;
  }

  if (container) container.style.display = 'flex';
  if (emptyStateEl) emptyStateEl.style.display = 'none';

  if (container) {
    container.innerHTML = orders.map(order => {
      // Determine status badge color class
      let statusColor = 'var(--color-warning)';
      if (order.status === 'Delivered') statusColor = 'var(--color-success)';
      if (order.status === 'Cancelled') statusColor = 'var(--color-error)';
      
      const itemNames = order.items.map(i => `${i.name} (x${i.quantity})`).join(', ');

      return `
        <div class="reveal" style="background-color: var(--color-white); border: 1px solid var(--color-border-light); border-radius: var(--radius-md); padding: var(--spacing-md); margin-bottom: var(--spacing-sm); display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow-sm);">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--color-border-light); padding-bottom: 8px; flex-wrap: wrap; gap: 8px;">
            <div>
              <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--color-gray); letter-spacing: 1px;">Order Number</span>
              <div style="font-family: monospace; font-size: 1.1rem; font-weight: 700; color: var(--color-wood);">${order.orderNumber}</div>
            </div>
            <div style="text-align: right;">
              <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--color-gray); letter-spacing: 1px;">Status</span>
              <div style="color: ${statusColor}; font-weight: 600; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 1px;">
                <i class="fas fa-circle" style="font-size: 0.6rem; margin-right: 4px; vertical-align: middle;"></i>${order.status}
              </div>
            </div>
          </div>

          <div class="order-card-meta-grid">
            <div>
              <strong>Order Date:</strong>
              <div style="color: var(--color-charcoal); margin-top: 4px;">${order.date}</div>
            </div>
            <div>
              <strong>Items Purchased:</strong>
              <div style="color: var(--color-charcoal); margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${itemNames}">${itemNames}</div>
            </div>
            <div>
              <strong>Grand Total:</strong>
              <div style="color: var(--color-black); font-weight: 700; margin-top: 4px;">$${order.grandTotal}</div>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: var(--spacing-sm); border-top: 1px solid var(--color-border-light); padding-top: var(--spacing-xs); margin-top: 4px;">
            <button class="btn btn-secondary btn-sm track-order-btn" data-id="${order.orderNumber}">Track Delivery</button>
            <button class="btn btn-primary btn-sm view-order-details-btn" data-id="${order.orderNumber}">View Details</button>
          </div>
        </div>
      `;
    }).join('');

    bindOrdersPageEvents(container, orders);
  }

  // Run scroll animations
  initGlobalScrollAnimation();
}

function bindOrdersPageEvents(container, orders) {
  // Track Order click
  container.querySelectorAll('.track-order-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const orderId = btn.getAttribute('data-id');
      openTrackingModal(orderId, orders);
    });
  });

  // View Details click
  container.querySelectorAll('.view-order-details-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const orderId = btn.getAttribute('data-id');
      openOrderDetailsModal(orderId, orders);
    });
  });
}

// ==========================================================================
// VISUAL TIMELINE TRACKING MODAL
// ==========================================================================
function openTrackingModal(orderId, orders) {
  const order = orders.find(o => o.orderNumber === orderId);
  if (!order) return;

  let trackDialog = document.getElementById('trackingDialog');
  if (!trackDialog) {
    trackDialog = document.createElement('dialog');
    trackDialog.id = 'trackingDialog';
    trackDialog.setAttribute('closedby', 'any');
    trackDialog.setAttribute('aria-labelledby', 'trackTitle');
    document.body.appendChild(trackDialog);
  }

  const currentStatusIndex = STATUS_INDEX_MAP[order.status] || 1;
  const isCancelled = order.status === 'Cancelled';

  // Render Timeline Nodes
  let timelineHTML = '';
  if (isCancelled) {
    timelineHTML = `
      <div style="text-align: center; color: var(--color-error); padding: var(--spacing-md) 0;">
        <i class="fas fa-times-circle" style="font-size: 3rem; margin-bottom: 8px;"></i>
        <h3>Order Cancelled</h3>
        <p>This order has been cancelled and will not be delivered.</p>
      </div>
    `;
  } else {
    timelineHTML = `
      <div class="timeline-stepper" style="display: flex; justify-content: space-between; position: relative; margin: 40px 0; padding: 0 10px;">
        <!-- Connector bar -->
        <div style="position: absolute; top: 18px; left: 20px; right: 20px; height: 4px; background-color: var(--color-border-light); z-index: 1;">
          <div style="height: 100%; width: ${(currentStatusIndex - 1) / (STATUS_STEPS.length - 1) * 100}%; background-color: var(--color-wood); transition: width 0.5s ease;"></div>
        </div>
        
        ${STATUS_STEPS.map((step, idx) => {
          const stepIndex = idx + 1;
          const isCompleted = stepIndex < currentStatusIndex;
          const isActive = stepIndex === currentStatusIndex;
          
          let circleColor = 'var(--color-border-light)';
          let textColor = 'var(--color-gray)';
          let weight = '400';
          let borderStyle = '1px solid var(--color-border-light)';
          
          if (isCompleted) {
            circleColor = 'var(--color-wood)';
            textColor = 'var(--color-black)';
            borderStyle = '1px solid var(--color-wood)';
          } else if (isActive) {
            circleColor = 'var(--color-black)';
            textColor = 'var(--color-wood)';
            weight = '600';
            borderStyle = '2px solid var(--color-wood)';
          }

          return `
            <div class="timeline-step" style="position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; width: 60px; text-align: center;">
              <div style="width: 40px; height: 40px; border-radius: 50%; background-color: ${circleColor === 'var(--color-black)' ? 'var(--color-black)' : 'var(--color-white)'}; border: ${borderStyle}; color: ${isActive ? 'var(--color-white)' : (isCompleted ? 'var(--color-white)' : 'var(--color-gray)')}; display: flex; align-items: center; justify-content: center; font-size: 0.85rem; font-weight: bold; background: ${isCompleted ? 'var(--color-wood)' : ''}">
                ${isCompleted ? '<i class="fas fa-check"></i>' : stepIndex}
              </div>
              <span style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 8px; color: ${textColor}; font-weight: ${weight}; display: block; width: 80px; position: absolute; top: 44px; left: -10px;">${step}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  trackDialog.innerHTML = `
    <div class="dialog-header">
      <h3 id="trackTitle" style="font-family: var(--font-sans); text-transform: uppercase; letter-spacing: 2px;">Track Delivery</h3>
      <button class="dialog-close-btn track-close-trigger"><i class="fas fa-times"></i></button>
    </div>
    <div class="dialog-body" style="padding: var(--spacing-md); min-height: 250px;">
      <div style="margin-bottom: var(--spacing-sm); text-align: center;">
        <span style="font-size: 0.8rem; color: var(--color-gray); text-transform: uppercase;">Tracking Order</span>
        <h4 style="font-family: monospace; font-size: 1.2rem; font-weight: 700; color: var(--color-wood);">${order.orderNumber}</h4>
      </div>
      
      ${timelineHTML}

      <div style="margin-top: 70px; border-top: 1px solid var(--color-border-light); padding-top: var(--spacing-sm); font-size: 0.85rem; color: var(--color-gray); text-align: center;">
        Estimated Delivery: <strong>${order.deliveryMethod === 'fast' ? '1-2 Business Days' : '3-5 Business Days'}</strong> from placement.
      </div>
    </div>
  `;

  // Bind close Trigger
  trackDialog.querySelector('.track-close-trigger').addEventListener('click', () => trackDialog.close());

  // Show
  trackDialog.showModal();

  // Safari Clickbackdrop dismiss fallback
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    trackDialog.addEventListener('click', (event) => {
      if (event.target !== trackDialog) return;
      const rect = trackDialog.getBoundingClientRect();
      const isDialogContent = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      if (!isDialogContent) trackDialog.close();
    });
  }
}

// ==========================================================================
// ORDER DETAILS MODAL DIALOG
// ==========================================================================
function openOrderDetailsModal(orderId, orders) {
  const order = orders.find(o => o.orderNumber === orderId);
  if (!order) return;

  let detailsDialog = document.getElementById('orderDetailsDialog');
  if (!detailsDialog) {
    detailsDialog = document.createElement('dialog');
    detailsDialog.id = 'orderDetailsDialog';
    detailsDialog.setAttribute('closedby', 'any');
    detailsDialog.setAttribute('aria-labelledby', 'detTitle');
    document.body.appendChild(detailsDialog);
  }

  // Render Line items
  const itemsHTML = order.items.map(item => `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: var(--spacing-xs) 0; border-bottom: 1px solid var(--color-light-gray); font-size: 0.9rem;">
      <div style="display: flex; gap: 12px; align-items: center; max-width: 70%;">
        <img src="${item.image}" alt="${item.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: var(--radius-sm);" onerror="this.src='assets/images/product_walnut_chair.png'" />
        <div>
          <div style="font-weight: 500;">${item.name}</div>
          <div style="font-size: 0.75rem; color: var(--color-gray); text-transform: uppercase;">${item.category}</div>
        </div>
      </div>
      <div style="text-align: right;">
        <div style="font-weight: 600;">$${item.price * item.quantity}</div>
        <div style="font-size: 0.75rem; color: var(--color-gray);">Qty: ${item.quantity} at $${item.price}/ea</div>
      </div>
    </div>
  `).join('');

  detailsDialog.innerHTML = `
    <div class="dialog-header">
      <h3 id="detTitle" style="font-family: var(--font-sans); text-transform: uppercase; letter-spacing: 2px;">Order Invoice Details</h3>
      <button class="dialog-close-btn det-close-trigger"><i class="fas fa-times"></i></button>
    </div>
    <div class="dialog-body" style="padding: var(--spacing-md); max-height: 80vh; overflow-y: auto; display: flex; flex-direction: column; gap: 16px;">
      
      <!-- Order header -->
      <div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; border-bottom: 1px solid var(--color-border-light); padding-bottom: 12px;">
        <div>
          <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--color-gray); letter-spacing: 0.5px;">Order ID</span>
          <div style="font-family: monospace; font-size: 1.1rem; font-weight: 700; color: var(--color-wood);">${order.orderNumber}</div>
        </div>
        <div>
          <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--color-gray); letter-spacing: 0.5px;">Date Placed</span>
          <div style="font-weight: 500;">${order.date}</div>
        </div>
        <div style="text-align: right;">
          <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--color-gray); letter-spacing: 0.5px;">Grand Total</span>
          <div style="font-weight: 700; font-size: 1.1rem; color: var(--color-black);">$${order.grandTotal}</div>
        </div>
      </div>

      <!-- Items Section -->
      <div>
        <h4 style="font-family: var(--font-sans); text-transform: uppercase; font-size: 0.75rem; letter-spacing: 2px; color: var(--color-gray); margin-bottom: var(--spacing-xs)">Products Purchased</h4>
        <div style="display: flex; flex-direction: column; gap: 4px;">
          ${itemsHTML}
        </div>
      </div>

      <!-- Split Layout Shipping / Payment -->
      <div class="order-details-split-grid" style="border-top: 1px solid var(--color-border-light); padding-top: 12px;">
        <div>
          <h4 style="font-family: var(--font-sans); text-transform: uppercase; font-size: 0.75rem; letter-spacing: 2px; color: var(--color-gray); margin-bottom: var(--spacing-xs)">Shipping Details</h4>
          <div style="font-size: 0.85rem; line-height: 1.5;">
            <strong>Recipient:</strong> ${order.shippingAddress.fullName}<br/>
            <strong>Phone:</strong> ${order.shippingAddress.phone}<br/>
            <strong>Address:</strong> Bldg ${order.shippingAddress.buildingNumber}, ${order.shippingAddress.street} St, ${order.shippingAddress.area}, ${order.shippingAddress.city}<br/>
            <strong>Method:</strong> ${order.deliveryMethod === 'fast' ? 'Express Delivery' : 'Standard Delivery'}
          </div>
        </div>
        <div>
          <h4 style="font-family: var(--font-sans); text-transform: uppercase; font-size: 0.75rem; letter-spacing: 2px; color: var(--color-gray); margin-bottom: var(--spacing-xs)">Billing Summary</h4>
          <div style="font-size: 0.85rem; display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; justify-content: space-between;"><span>Subtotal:</span> <span>$${order.subtotal}</span></div>
            ${order.discount > 0 ? `<div style="display: flex; justify-content: space-between; color: var(--color-error)"><span>Discount:</span> <span>-$${order.discount}</span></div>` : ''}
            <div style="display: flex; justify-content: space-between;"><span>Delivery Fee:</span> <span>${order.deliveryFee === 0 ? 'Free' : `$${order.deliveryFee}`}</span></div>
            <div style="display: flex; justify-content: space-between; font-weight: 700; border-top: 1px solid var(--color-light-gray); padding-top: 4px;"><span>Grand Total:</span> <span>$${order.grandTotal}</span></div>
            <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--color-gray); margin-top: 4px;"><span>Payment:</span> <span style="text-transform: uppercase;">${order.paymentMethod === 'card' ? 'Credit Card' : (order.paymentMethod === 'wallet' ? 'Digital Wallet' : 'Cash on Delivery')}</span></div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Bind close Trigger
  detailsDialog.querySelector('.det-close-trigger').addEventListener('click', () => detailsDialog.close());

  // Show
  detailsDialog.showModal();

  // Safari clickbackdrop dismiss fallback
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    detailsDialog.addEventListener('click', (event) => {
      if (event.target !== detailsDialog) return;
      const rect = detailsDialog.getBoundingClientRect();
      const isDialogContent = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      if (!isDialogContent) detailsDialog.close();
    });
  }
}
