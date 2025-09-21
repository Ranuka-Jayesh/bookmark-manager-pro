// Dashboard JavaScript
let currentTheme = localStorage.getItem('bookmarkManagerTheme') || getSystemTheme();

// Detect system theme
function getSystemTheme() {
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
  initializeDashboard();
  setupEventListeners();
});

function initializeDashboard() {
  // Set initial theme
  setTheme(currentTheme);
  
  // Listen for system theme changes
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      // Only auto-switch if user hasn't manually set a preference
      if (!localStorage.getItem('bookmarkManagerTheme')) {
        const newTheme = e.matches ? 'dark' : 'light';
        setTheme(newTheme);
      }
    });
  }
}

function setupEventListeners() {
  // Card click handlers
  document.getElementById('bookmarkManagerCard').addEventListener('click', openBookmarkManager);
  document.getElementById('passwordManagerCard').addEventListener('click', showComingSoon);
  document.getElementById('taskManagerCard').addEventListener('click', showComingSoon);
  
  // Quick action buttons
  document.getElementById('openBookmarkManager').addEventListener('click', openBookmarkManager);
  document.getElementById('settingsBtn').addEventListener('click', showSettings);
  
  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
}

function openBookmarkManager() {
  // Navigate to bookmark manager
  window.location.href = 'index.html';
}

function showComingSoon() {
  showNotification('This feature is coming soon!', 'info', {
    title: 'Coming Soon',
    details: 'We are working hard to bring you this feature.',
    autoClose: 3000
  });
}

function showSettings() {
  showNotification('Settings panel coming soon!', 'info', {
    title: 'Settings',
    details: 'Settings and preferences will be available in a future update.',
    autoClose: 3000
  });
}

function toggleTheme() {
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  console.log('Toggling theme from', currentTheme, 'to', newTheme);
  setTheme(newTheme);
}

function setTheme(theme) {
  currentTheme = theme;
  document.body.className = `theme-${theme}`;
  console.log('Theme set to:', theme, 'Body class:', document.body.className);
  
  // Update theme icon
  const themeIcon = document.getElementById('themeIcon');
  
  if (theme === 'dark') {
    themeIcon.className = 'fas fa-sun';
  } else {
    themeIcon.className = 'fas fa-moon';
  }
  
  // Save theme preference
  localStorage.setItem('bookmarkManagerTheme', theme);
}


// Interactive Popup Notification System (copied from index.js)
function showNotification(message, type = "success", options = {}) {
  // Remove existing notification
  const existingNotification = document.querySelector(".popup-notification");
  if (existingNotification) {
    existingNotification.remove();
  }

  const popup = document.createElement("div");
  popup.className = `popup-notification popup-${type}`;

  const icon = type === "success" ? "check-circle" :
              type === "error" ? "exclamation-triangle" :
              type === "info" ? "info-circle" : "bell";

  const title = options.title || (type === "success" ? "Success" :
                                type === "error" ? "Error" :
                                type === "info" ? "Information" : "Notification");

  popup.innerHTML = `
    <div class="popup-header">
      <div class="popup-title">
        <i class="fas fa-${icon}"></i>
        <span>${title}</span>
      </div>
      <button class="popup-close" data-action="close">
        <i class="fas fa-times"></i>
      </button>
    </div>
    <div class="popup-body">
      <p>${message}</p>
      ${options.details ? `<p class="popup-details">${options.details}</p>` : ''}
    </div>
    <div class="popup-footer">
      ${options.actions ? options.actions.map((action, index) =>
        `<button class="popup-btn popup-btn-${action.type || 'secondary'}" data-action="custom" data-index="${index}">
          ${action.icon ? `<i class="fas fa-${action.icon}"></i>` : ''}
          ${action.text}
        </button>`
      ).join('') : ''}
      ${!options.hideDefaultOk ? `<button class="popup-btn popup-btn-primary" data-action="close">
        <i class="fas fa-check"></i>
        OK
      </button>` : ''}
    </div>
  `;

  document.body.appendChild(popup);

  // Add event listeners for popup buttons
  popup.addEventListener('click', (e) => {
    const button = e.target.closest('.popup-btn, .popup-close');
    if (button) {
      const action = button.dataset.action;
      const actionIndex = button.dataset.index;

      if (action === 'close') {
        closePopup(button);
      } else if (action === 'custom' && options.actions && actionIndex !== undefined) {
        const actionData = options.actions[parseInt(actionIndex)];
        if (actionData && actionData.handler) {
          actionData.handler();
        }
        closePopup(button);
      }
    } else if (e.target === popup && !options.preventBackdropClose) {
      // Backdrop click to close (only if not prevented)
      closePopup(popup.querySelector('.popup-close'));
    }
  });

  // Auto close after specified time (only if autoClose is explicitly set and > 0)
  const autoCloseTime = options.autoClose !== undefined ? options.autoClose : 0;
  if (autoCloseTime > 0) {
    setTimeout(() => {
      if (popup.parentNode) {
        closePopup(popup.querySelector('.popup-close'));
      }
    }, autoCloseTime);
  }
}

function closePopup(closeBtn) {
  const popup = closeBtn.closest('.popup-notification');
  if (popup) {
    popup.classList.add('popup-fade-out');
    setTimeout(() => {
      if (popup.parentNode) {
        popup.remove();
      }
    }, 300);
  }
}
