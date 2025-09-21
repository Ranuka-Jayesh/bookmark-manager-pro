// Bookmark Manager - Enhanced Windows Explorer Style
let currentFolderId = "0"; // root
let currentView = "grid"; // grid or list
let selectedItems = new Set();
let navigationHistory = [];
let historyIndex = -1;
let searchResults = [];
let isSearchMode = false;
let currentTheme = localStorage.getItem('bookmarkManagerTheme') || getSystemTheme();

// Clipboard functionality
let clipboardItems = [];
let clipboardOperation = null; // 'cut' or 'copy'

// Detect system theme
function getSystemTheme() {
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

// Initialize the application
document.addEventListener("DOMContentLoaded", () => {
  initializeApp();
  setupEventListeners();
  loadFolders();
  loadBookmarks("0");
});

function initializeApp() {
  // Set initial state
  updateAddressBar();
  updateToolbarButtons();
  
  // Set theme (will use system theme if no saved preference)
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
  // Toolbar buttons
  document.getElementById("dashboardBtn").addEventListener("click", () => window.location.href = 'dashboard.html');
  document.getElementById("backBtn").addEventListener("click", goBack);
  document.getElementById("forwardBtn").addEventListener("click", goForward);
  document.getElementById("upBtn").addEventListener("click", goUp);
  document.getElementById("refreshBtn").addEventListener("click", refreshCurrentFolder);

  // View controls
  document.getElementById("gridView").addEventListener("click", () => switchView("grid"));
  document.getElementById("listView").addEventListener("click", () => switchView("list"));

  // Theme toggle
  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  
  // Info button
  document.getElementById("infoBtn").addEventListener("click", showInfoModal);

  // Action buttons
  document.getElementById("newFolder").addEventListener("click", showNewFolderModal);
  document.getElementById("newBookmark").addEventListener("click", showNewBookmarkModal);
  
  // Export dropdown functionality
  const exportDropdown = document.querySelector('.export-dropdown');
  const exportBtn = document.getElementById("exportBtn");
  const exportMenu = document.querySelector('.export-menu');
  
  exportBtn.addEventListener("click", toggleExportDropdown);
  
  // Handle export option clicks
  document.querySelectorAll('.export-option').forEach(option => {
    option.addEventListener('click', (e) => {
      const exportType = e.currentTarget.getAttribute('data-export');
      handleExport(exportType);
      closeExportDropdown();
    });
  });
  
  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!exportDropdown.contains(e.target)) {
      closeExportDropdown();
    }
  });
  
  document.getElementById("importBtn").addEventListener("click", () => document.getElementById("importFileInput").click());
  document.getElementById("importFileInput").addEventListener("change", handleImportFile);
  
  // URL Validation button
  document.getElementById("validateUrls").addEventListener("click", validateAllUrls);
  
  // URL Validation Selection Modal
  document.getElementById("closeUrlValidationSelectionModal").addEventListener("click", hideUrlValidationSelectionModal);
  document.getElementById("cancelValidationSelection").addEventListener("click", hideUrlValidationSelectionModal);
  document.getElementById("startValidation").addEventListener("click", startUrlValidation);
  
  // Info Modal
  document.getElementById("closeInfoModal").addEventListener("click", hideInfoModal);
  document.getElementById("closeInfoModalBtn").addEventListener("click", hideInfoModal);
  
  // Properties Modal
  document.getElementById("closePropertiesModal").addEventListener("click", hidePropertiesModal);
  document.getElementById("cancelProperties").addEventListener("click", hidePropertiesModal);
  document.getElementById("applyProperties").addEventListener("click", applyProperties);
  
  // Tab switching for properties
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      switchPropertiesTab(e.target.dataset.tab);
    });
  });
  
  // Add double-click to rename functionality for content header
  document.getElementById('folderName').addEventListener('dblclick', (e) => {
    e.stopPropagation();
    if (currentFolderId !== "0") { // Don't allow renaming root folder
      startInlineRename(e.target, currentFolderId, 'folder');
    }
  });
  
  // Background context menu
  document.getElementById("bookmarkContainer").addEventListener("contextmenu", (e) => {
    // Only show background context menu if not clicking on an item
    if (!e.target.closest('.bookmark-item') && !e.target.closest('.bookmark-list-item')) {
      e.preventDefault();
      showBackgroundContextMenu(e);
    }
  });
  
  // Radio button change handler for folder selection
  document.querySelectorAll('input[name="validationScope"]').forEach(radio => {
    radio.addEventListener('change', handleValidationScopeChange);
  });
  
  // URL Validation Modal
  document.getElementById("closeUrlValidationModal").addEventListener("click", hideUrlValidationModal);
  document.getElementById("cancelValidation").addEventListener("click", cancelUrlValidation);
  
  // Broken URLs Modal
  document.getElementById("closeBrokenUrlsModal").addEventListener("click", hideBrokenUrlsModal);
  document.getElementById("selectAllBroken").addEventListener("click", selectAllBrokenUrls);
  document.getElementById("deleteSelectedBroken").addEventListener("click", deleteSelectedBrokenUrls);

  // Search
  document.getElementById("search").addEventListener("input", handleSearch);

  // View controls removed - defaulting to grid view only

  // Modal events
  setupModalEvents();

  // Context menu
  setupContextMenu();

  // Keyboard shortcuts
  document.addEventListener("keydown", handleKeyboardShortcuts);
}

function setupModalEvents() {
  // Bookmark modal
  document.getElementById("closeModal").addEventListener("click", hideBookmarkModal);
  document.getElementById("cancelBookmark").addEventListener("click", hideBookmarkModal);
  document.getElementById("saveBookmark").addEventListener("click", saveBookmark);

  // Folder modal
  document.getElementById("closeFolderModal").addEventListener("click", hideFolderModal);
  document.getElementById("cancelFolder").addEventListener("click", hideFolderModal);
  document.getElementById("saveFolder").addEventListener("click", saveFolder);

  // Close modals on outside click
  document.getElementById("bookmarkModal").addEventListener("click", (e) => {
    if (e.target.id === "bookmarkModal") hideBookmarkModal();
  });
  document.getElementById("folderModal").addEventListener("click", (e) => {
    if (e.target.id === "folderModal") hideFolderModal();
  });
}

function setupContextMenu() {
  const contextMenu = document.getElementById("contextMenu");
  const backgroundContextMenu = document.getElementById("backgroundContextMenu");
  
  // Hide context menu on click outside
  document.addEventListener("click", () => {
    contextMenu.style.display = "none";
    backgroundContextMenu.style.display = "none";
  });

  // Context menu actions
  contextMenu.addEventListener("click", (e) => {
    const action = e.target.closest(".context-item")?.dataset.action;
    if (action) {
      handleContextAction(action);
      contextMenu.style.display = "none";
    }
  });

  // Background context menu actions
  backgroundContextMenu.addEventListener("click", (e) => {
    const action = e.target.closest(".context-item")?.dataset.action;
    if (action) {
      handleBackgroundContextAction(action);
      backgroundContextMenu.style.display = "none";
    }
  });
}

// Navigation functions
function goBack() {
  if (historyIndex > 0) {
    historyIndex--;
    const folderId = navigationHistory[historyIndex];
    loadBookmarks(folderId, false);
    updateToolbarButtons();
  }
}

function goForward() {
  if (historyIndex < navigationHistory.length - 1) {
    historyIndex++;
    const folderId = navigationHistory[historyIndex];
    loadBookmarks(folderId, false);
    updateToolbarButtons();
  }
}

function goUp() {
  if (currentFolderId !== "0") {
    chrome.bookmarks.get(currentFolderId, (results) => {
      if (results.length > 0 && results[0].parentId) {
        loadBookmarks(results[0].parentId);
      }
    });
  }
}

function refreshCurrentFolder() {
  console.log('Refresh button clicked, currentFolderId:', currentFolderId);
  
  // Add visual feedback
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.style.opacity = '0.5';
    refreshBtn.style.transform = 'rotate(180deg)';
    
    // Reset after a short delay
    setTimeout(() => {
      refreshBtn.style.opacity = '1';
      refreshBtn.style.transform = 'rotate(0deg)';
    }, 500);
  }
  
  loadBookmarks(currentFolderId, false);
}

function toggleView() {
  switchView(currentView === "grid" ? "list" : "grid");
}

function switchView(view) {
  currentView = view;
  
  // Update view buttons
  document.getElementById("gridView").classList.toggle("active", view === "grid");
  document.getElementById("listView").classList.toggle("active", view === "list");
  
  // Show/hide appropriate containers
  const gridContainer = document.getElementById("bookmarkGrid");
  const listContainer = document.getElementById("bookmarkList");
  
  if (view === "grid") {
    gridContainer.style.display = "grid";
    listContainer.style.display = "none";
    listContainer.classList.remove("active");
  } else {
    gridContainer.style.display = "none";
    listContainer.style.display = "block";
    listContainer.classList.add("active");
  }
  
  // Re-render current content
  if (isSearchMode) {
    renderSearchResults();
  } else {
    loadBookmarks(currentFolderId, false);
  }
}

// Folder management
function loadFolders() {
  chrome.bookmarks.getTree((tree) => {
    const root = tree[0].children;
    const sidebar = document.getElementById("folderTree");
    sidebar.innerHTML = "";
    
    root.forEach(node => {
      if (node.title !== "Other Bookmarks") {
        renderFolder(node, sidebar);
      }
    });
    
    // Update folder dropdowns
    updateFolderDropdowns();
  });
}

function renderFolder(node, container) {
  const div = document.createElement("div");
  div.className = "folder-item";
  div.dataset.folderId = node.id;
  
  const icon = document.createElement("i");
  icon.className = "fas fa-folder";
  div.appendChild(icon);
  
  const title = document.createElement("span");
  title.textContent = node.title || "Untitled";
  div.appendChild(title);
  
  // Add drag and drop handlers for folders
  div.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    div.classList.add("drag-over");
  });
  
  div.addEventListener("dragleave", (e) => {
    if (!div.contains(e.relatedTarget)) {
      div.classList.remove("drag-over");
    }
  });
  
  div.addEventListener("drop", (e) => {
    e.preventDefault();
    div.classList.remove("drag-over");
    
    const bookmarkId = e.dataTransfer.getData("text/plain");
    if (bookmarkId && bookmarkId !== node.id) {
      moveBookmarkToFolder(bookmarkId, node.id);
    }
  });
  
  div.addEventListener("click", (e) => {
    e.stopPropagation();
    loadBookmarks(node.id);
  });
  
  // Add double-click to rename functionality
  div.addEventListener("dblclick", (e) => {
    console.log('Double-click on sidebar folder:', node.id);
    e.stopPropagation();
    startInlineRename(title, node.id, 'folder');
  });
  
  div.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    showFolderContextMenu(e, node);
  });

  container.appendChild(div);

  // Render subfolders
  if (node.children) {
    const subContainer = document.createElement("div");
    subContainer.className = "folder-children";
    
    node.children.forEach(child => {
      if (!child.url) {
        renderFolder(child, subContainer);
      }
    });
    
    if (subContainer.children.length > 0) {
      container.appendChild(subContainer);
    }
  }
}

function updateFolderDropdowns() {
  const bookmarkFolder = document.getElementById("bookmarkFolder");
  const parentFolder = document.getElementById("parentFolder");
  
  // Clear existing options
  bookmarkFolder.innerHTML = '<option value="0">Bookmarks Bar</option>';
  parentFolder.innerHTML = '<option value="0">Bookmarks Bar</option>';
  
  // Add all folders
  chrome.bookmarks.getTree((tree) => {
    const root = tree[0].children;
    addFoldersToDropdown(root, bookmarkFolder, 0);
    addFoldersToDropdown(root, parentFolder, 0);
  });
}

function addFoldersToDropdown(nodes, dropdown, level) {
  nodes.forEach(node => {
    // Only add folders (nodes without URLs) to the dropdown
    if (!node.url && node.title !== "Other Bookmarks") {
      const option = document.createElement("option");
      option.value = node.id;
      option.textContent = "  ".repeat(level) + node.title;
      dropdown.appendChild(option);
      
      if (node.children) {
        addFoldersToDropdown(node.children, dropdown, level + 1);
      }
    }
  });
}

// Bookmark management
function loadBookmarks(folderId, addToHistory = true) {
  console.log('loadBookmarks called with folderId:', folderId, 'addToHistory:', addToHistory);
  currentFolderId = folderId;
  
  // Add to navigation history
  if (addToHistory) {
    navigationHistory = navigationHistory.slice(0, historyIndex + 1);
    navigationHistory.push(folderId);
    historyIndex++;
  }
  
  // Update active folder in sidebar
  document.querySelectorAll(".folder-item").forEach(item => {
    item.classList.toggle("active", item.dataset.folderId === folderId);
  });
  
  chrome.bookmarks.getChildren(folderId, (children) => {
    if (chrome.runtime.lastError) {
      console.error('Chrome bookmarks API error:', chrome.runtime.lastError);
      showNotification('Failed to load bookmarks: ' + chrome.runtime.lastError.message, 'error');
      return;
    }
    
    console.log('Chrome bookmarks API returned children:', children);
    const bookmarks = children.filter(child => child.url);
    const folders = children.filter(child => !child.url);
    
    console.log('Filtered bookmarks:', bookmarks.length, 'folders:', folders.length);
    
    // Render both folders and bookmarks together
    renderBookmarksAndFolders(bookmarks, folders);
    updateAddressBar();
    updateToolbarButtons();
  });
}

function renderBookmarks(bookmarks) {
  const gridContainer = document.getElementById("bookmarkGrid");
  const listContainer = document.getElementById("bookmarkList");
  
  // Clear containers
  gridContainer.innerHTML = "";
  listContainer.innerHTML = "";
  
  if (bookmarks.length === 0) {
    const emptyState = createEmptyState();
    gridContainer.appendChild(emptyState);
    return;
  }
  
  bookmarks.forEach(bookmark => {
    const gridItem = createBookmarkItem(bookmark, "grid");
    const listItem = createBookmarkItem(bookmark, "list");
    
    gridContainer.appendChild(gridItem);
    listContainer.appendChild(listItem);
  });
}

function renderBookmarksAndFolders(bookmarks, folders) {
  console.log('renderBookmarksAndFolders called with:', bookmarks.length, 'bookmarks,', folders.length, 'folders');
  
  const gridContainer = document.getElementById("bookmarkGrid");
  const listContainer = document.getElementById("bookmarkList");
  
  if (!gridContainer || !listContainer) {
    console.error('Grid or list container not found!');
    return;
  }
  
  // Clear containers
  gridContainer.innerHTML = "";
  listContainer.innerHTML = "";
  
  if (bookmarks.length === 0 && folders.length === 0) {
    console.log('No bookmarks or folders, showing empty state');
    const emptyState = createEmptyState();
    gridContainer.appendChild(emptyState);
    return;
  }
  
  // First render folders
  console.log('Rendering folders...');
  folders.forEach(folder => {
    const gridItem = createFolderItem(folder, "grid");
    const listItem = createFolderItem(folder, "list");
    
    gridContainer.appendChild(gridItem);
    listContainer.appendChild(listItem);
  });
  
  // Then render bookmarks
  console.log('Rendering bookmarks...');
  bookmarks.forEach(bookmark => {
    const gridItem = createBookmarkItem(bookmark, "grid");
    const listItem = createBookmarkItem(bookmark, "list");
    
    gridContainer.appendChild(gridItem);
    listContainer.appendChild(listItem);
  });
  
  console.log('Rendering complete');
}

function createBookmarkItem(bookmark, view) {
  const item = document.createElement("div");
  item.className = view === "grid" ? "bookmark-item" : "bookmark-list-item";
  item.dataset.bookmarkId = bookmark.id;
  item.draggable = true;
  
  if (view === "grid") {
    const icon = document.createElement("div");
    icon.className = "bookmark-icon";
    icon.innerHTML = getBookmarkIcon(bookmark.url);
    item.appendChild(icon);
    
    const title = document.createElement("div");
    title.className = "bookmark-title";
    title.textContent = bookmark.title || bookmark.url;
    item.appendChild(title);
    
    const url = document.createElement("div");
    url.className = "bookmark-url";
    url.textContent = bookmark.url;
    item.appendChild(url);
  } else {
    const icon = document.createElement("div");
    icon.className = "bookmark-list-icon";
    icon.innerHTML = getBookmarkIcon(bookmark.url);
    item.appendChild(icon);
    
    const content = document.createElement("div");
    content.className = "bookmark-list-content";
    
    const title = document.createElement("div");
    title.className = "bookmark-list-title";
    title.textContent = bookmark.title || bookmark.url;
    content.appendChild(title);
    
    const url = document.createElement("div");
    url.className = "bookmark-list-url";
    url.textContent = bookmark.url;
    content.appendChild(url);
    
    item.appendChild(content);
  }
  
  // Add drag and drop handlers
  item.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", bookmark.id);
    e.dataTransfer.effectAllowed = "move";
    item.classList.add("dragging");
  });
  
  item.addEventListener("dragend", (e) => {
    item.classList.remove("dragging");
    document.querySelectorAll(".folder-item").forEach(folder => {
      folder.classList.remove("drag-over");
    });
  });
  
  // Add click handlers
  item.addEventListener("click", (e) => {
    console.log('Bookmark clicked:', bookmark.title, 'URL:', bookmark.url, 'Detail:', e.detail);
    
    if (e.ctrlKey || e.metaKey) {
      console.log('Ctrl/Cmd click - toggling selection');
      toggleSelection(bookmark.id);
    } else if (e.detail === 2) {
      // Double click - edit bookmark (Windows style)
      console.log('Double click - editing bookmark');
      editBookmark(bookmark.id);
    } else if (e.detail === 1) {
      // Single click - open bookmark URL
      console.log('Single click - opening bookmark URL');
      openBookmark(bookmark.url);
    }
  });
  
  item.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent background context menu from showing
    showContextMenu(e, bookmark);
  });
  
  return item;
}

function createFolderItem(folder, view) {
  const item = document.createElement("div");
  item.className = view === "grid" ? "bookmark-item folder-item-display" : "bookmark-list-item folder-item-display";
  item.dataset.folderId = folder.id;
  item.draggable = true;
  
  if (view === "grid") {
    const icon = document.createElement("div");
    icon.className = "bookmark-icon";
    icon.innerHTML = '<i class="fas fa-folder"></i>';
    item.appendChild(icon);
    
    const title = document.createElement("div");
    title.className = "bookmark-title";
    title.textContent = folder.title;
    item.appendChild(title);
    
    const url = document.createElement("div");
    url.className = "bookmark-url";
    url.textContent = "Folder";
    item.appendChild(url);
  } else {
    const icon = document.createElement("div");
    icon.className = "bookmark-list-icon";
    icon.innerHTML = '<i class="fas fa-folder"></i>';
    item.appendChild(icon);
    
    const content = document.createElement("div");
    content.className = "bookmark-list-content";
    
    const title = document.createElement("div");
    title.className = "bookmark-list-title";
    title.textContent = folder.title;
    content.appendChild(title);
    
    const url = document.createElement("div");
    url.className = "bookmark-list-url";
    url.textContent = "Folder";
    content.appendChild(url);
    
    item.appendChild(content);
  }
  
  // Add drag and drop handlers
  item.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", folder.id);
    e.dataTransfer.setData("text/folder", "true");
    e.dataTransfer.effectAllowed = "move";
    item.classList.add("dragging");
  });
  
  item.addEventListener("dragend", (e) => {
    item.classList.remove("dragging");
    document.querySelectorAll(".folder-item").forEach(folder => {
      folder.classList.remove("drag-over");
    });
  });
  
  item.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    item.classList.add("drag-over");
  });
  
  item.addEventListener("dragleave", (e) => {
    item.classList.remove("drag-over");
  });
  
  item.addEventListener("drop", (e) => {
    e.preventDefault();
    item.classList.remove("drag-over");
    
    const draggedId = e.dataTransfer.getData("text/plain");
    const isFolder = e.dataTransfer.getData("text/folder") === "true";
    
    if (draggedId !== folder.id) {
      if (isFolder) {
        // Move folder to folder
        chrome.bookmarks.move(draggedId, { parentId: folder.id }, () => {
          if (chrome.runtime.lastError) {
            console.error("Move folder error:", chrome.runtime.lastError);
            showNotification("Failed to move folder", "error");
          } else {
            showNotification("Folder moved successfully", "success");
            loadBookmarks(currentFolderId);
  loadFolders();
          }
        });
      } else {
        // Move bookmark to folder
        chrome.bookmarks.move(draggedId, { parentId: folder.id }, () => {
          if (chrome.runtime.lastError) {
            console.error("Move bookmark error:", chrome.runtime.lastError);
            showNotification("Failed to move bookmark", "error");
          } else {
            showNotification("Bookmark moved successfully", "success");
            loadBookmarks(currentFolderId);
          }
        });
      }
    }
  });
  
  // Add click handlers
  item.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey) {
      // Handle multi-selection if needed
    } else {
      loadBookmarks(folder.id);
    }
  });
  
  // Add double-click to rename functionality
  item.addEventListener("dblclick", (e) => {
    console.log('Double-click on main content folder:', folder.id);
    e.stopPropagation();
    const titleElement = item.querySelector('.bookmark-title, .bookmark-list-title');
    console.log('Found title element for main content folder:', titleElement);
    if (titleElement) {
      startInlineRename(titleElement, folder.id, 'folder');
    } else {
      console.error('No title element found for main content folder:', folder.id);
    }
  });
  
  item.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent background context menu from showing
    showFolderContextMenu(e, folder);
  });
  
  return item;
}

function getBookmarkIcon(url) {
  try {
    const domain = new URL(url).hostname;
    const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    return `<img src="${faviconUrl}" alt="favicon" class="favicon-icon" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';"><i class="fas fa-globe fallback-icon" style="display:none;"></i>`;
  } catch (e) {
    // Invalid URL
    return '<i class="fas fa-globe"></i>';
  }
}

function openBookmark(url) {
  console.log('Opening bookmark URL:', url);
  try {
    chrome.tabs.create({ url: url }, (tab) => {
      if (chrome.runtime.lastError) {
        console.error('Error opening bookmark:', chrome.runtime.lastError);
        showNotification('Failed to open bookmark: ' + chrome.runtime.lastError.message, 'error');
      } else {
        console.log('Bookmark opened successfully in tab:', tab.id);
      }
    });
  } catch (error) {
    console.error('Error opening bookmark:', error);
    showNotification('Failed to open bookmark: ' + error.message, 'error');
  }
}

function toggleSelection(bookmarkId) {
  if (selectedItems.has(bookmarkId)) {
    selectedItems.delete(bookmarkId);
  } else {
    selectedItems.add(bookmarkId);
  }
  
  // Update visual selection
  document.querySelectorAll(`[data-bookmark-id="${bookmarkId}"]`).forEach(item => {
    item.classList.toggle("selected", selectedItems.has(bookmarkId));
  });
}

// Search functionality
function handleSearch(e) {
  const query = e.target.value.trim();
  
  if (query === "") {
    isSearchMode = false;
    loadBookmarks(currentFolderId, false);
    return;
  }
  
  isSearchMode = true;
  chrome.bookmarks.search(query, (results) => {
    searchResults = results.filter(result => result.url);
    renderSearchResults();
  });
}

function renderSearchResults() {
  const gridContainer = document.getElementById("bookmarkGrid");
  const listContainer = document.getElementById("bookmarkList");
  
  // Clear containers
  gridContainer.innerHTML = "";
  listContainer.innerHTML = "";
  
  if (searchResults.length === 0) {
    const emptyState = createEmptyState("No bookmarks found", "Try a different search term");
    gridContainer.appendChild(emptyState);
    return;
  }
  
  searchResults.forEach(bookmark => {
    const gridItem = createBookmarkItem(bookmark, "grid");
    const listItem = createBookmarkItem(bookmark, "list");
    
    gridContainer.appendChild(gridItem);
    listContainer.appendChild(listItem);
  });
}

function createEmptyState(title = "No bookmarks", subtitle = "This folder is empty") {
  const emptyState = document.createElement("div");
  emptyState.className = "empty-state";
  
  emptyState.innerHTML = `
    <i class="fas fa-bookmark"></i>
    <h3>${title}</h3>
    <p>${subtitle}</p>
  `;
  
  return emptyState;
}

// Context menu
function showContextMenu(e, bookmark) {
  const contextMenu = document.getElementById("contextMenu");
  contextMenu.style.display = "block";
  
  // Calculate position with bounds checking
  const menuRect = contextMenu.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  let left = e.pageX;
  let top = e.pageY;
  
  // Adjust horizontal position if menu would go off-screen
  if (left + menuRect.width > viewportWidth) {
    left = viewportWidth - menuRect.width - 10;
  }
  
  // Adjust vertical position if menu would go off-screen
  if (top + menuRect.height > viewportHeight) {
    top = viewportHeight - menuRect.height - 10;
  }
  
  contextMenu.style.left = left + "px";
  contextMenu.style.top = top + "px";
  
  // Store current bookmark for context actions
  contextMenu.dataset.bookmarkId = bookmark.id;
  contextMenu.dataset.folderId = ""; // Clear folder ID
}

function showFolderContextMenu(e, folder) {
  const contextMenu = document.getElementById("contextMenu");
  contextMenu.style.display = "block";
  
  // Calculate position with bounds checking
  const menuRect = contextMenu.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  let left = e.pageX;
  let top = e.pageY;
  
  // Adjust horizontal position if menu would go off-screen
  if (left + menuRect.width > viewportWidth) {
    left = viewportWidth - menuRect.width - 10;
  }
  
  // Adjust vertical position if menu would go off-screen
  if (top + menuRect.height > viewportHeight) {
    top = viewportHeight - menuRect.height - 10;
  }
  
  contextMenu.style.left = left + "px";
  contextMenu.style.top = top + "px";
  
  // Store current folder for context actions
  contextMenu.dataset.folderId = folder.id;
  contextMenu.dataset.bookmarkId = ""; // Clear bookmark ID
  
  // Store the clicked element to prioritize it in rename
  contextMenu.dataset.clickedElement = e.target.closest('.folder-item, .folder-item-display')?.className || '';
  
  // Update context menu items for folders
  updateContextMenuForFolder(folder);
  
  // Update paste option visibility
  updateFolderPasteOption();
}

function showBackgroundContextMenu(e) {
  const backgroundContextMenu = document.getElementById("backgroundContextMenu");
  backgroundContextMenu.style.display = "block";
  
  // Calculate position with bounds checking
  const menuRect = backgroundContextMenu.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  let left = e.pageX;
  let top = e.pageY;
  
  // Adjust horizontal position if menu would go off-screen
  if (left + menuRect.width > viewportWidth) {
    left = viewportWidth - menuRect.width - 10;
  }
  
  // Adjust vertical position if menu would go off-screen
  if (top + menuRect.height > viewportHeight) {
    top = viewportHeight - menuRect.height - 10;
  }
  
  backgroundContextMenu.style.left = left + "px";
  backgroundContextMenu.style.top = top + "px";
  
  // Update paste option visibility
  updatePasteOption();
  
  // Hide other context menus
  document.getElementById("contextMenu").style.display = "none";
}

function handleContextAction(action) {
  const bookmarkId = document.getElementById("contextMenu").dataset.bookmarkId;
  const folderId = document.getElementById("contextMenu").dataset.folderId;
  
  if (bookmarkId) {
    // Bookmark actions
    switch (action) {
      case "open":
        chrome.bookmarks.get(bookmarkId, (results) => {
          if (results.length > 0) {
            openBookmark(results[0].url);
          }
        });
        break;
      case "openNewWindow":
        chrome.bookmarks.get(bookmarkId, (results) => {
          if (results.length > 0) {
            chrome.windows.create({ url: results[0].url });
          }
        });
        break;
      case "edit":
        editBookmark(bookmarkId);
        break;
      case "rename":
        renameBookmark(bookmarkId);
        break;
      case "duplicate":
        duplicateBookmark(bookmarkId);
        break;
      case "cut":
        cutItem(bookmarkId, "bookmark");
        break;
      case "copy":
        copyItem(bookmarkId, "bookmark");
        break;
      case "properties":
        showBookmarkProperties(bookmarkId);
        break;
      case "delete":
        deleteBookmark(bookmarkId);
        break;
    }
  } else if (folderId) {
    // Folder actions
    switch (action) {
      case "open":
        loadBookmarks(folderId);
        break;
      case "createFolder":
        showNewFolderModal(folderId);
        break;
      case "rename":
        renameFolder(folderId);
        break;
      case "duplicate":
        duplicateFolder(folderId);
        break;
      case "cut":
        cutItem(folderId, "folder");
        break;
      case "copy":
        copyItem(folderId, "folder");
        break;
      case "properties":
        showFolderProperties(folderId);
        break;
      case "paste":
        pasteItemsIntoFolder(folderId);
        break;
      case "delete":
        deleteFolder(folderId);
        break;
    }
  }
}

function handleBackgroundContextAction(action) {
  switch (action) {
    case "newBookmark":
      showNewBookmarkModal();
      break;
    case "newFolder":
      showNewFolderModal();
      break;
    case "paste":
      // Handle paste functionality
      pasteItems();
      break;
    case "refresh":
      loadBookmarks(currentFolderId);
      break;
    case "viewOptions":
      // Toggle between grid and list view
      const currentView = document.getElementById("gridView").classList.contains("active") ? "grid" : "list";
      switchView(currentView === "grid" ? "list" : "grid");
      break;
  }
}

function handlePaste() {
  // Check if there's something in clipboard to paste
  if (navigator.clipboard && navigator.clipboard.readText) {
    navigator.clipboard.readText().then(text => {
      if (text && (text.startsWith('http://') || text.startsWith('https://'))) {
        // If clipboard contains a URL, create a bookmark
        document.getElementById("bookmarkTitle").value = "";
        document.getElementById("bookmarkUrl").value = text;
        showNewBookmarkModal();
      } else {
        showNotification("No valid URL found in clipboard", "info");
      }
    }).catch(err => {
      showNotification("Unable to access clipboard", "error");
    });
  } else {
    showNotification("Clipboard access not available", "error");
  }
}

// Helper functions for new context menu actions
function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text);
  } else {
    // Fallback for older browsers
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand("copy");
    document.body.removeChild(textArea);
  }
}

function duplicateBookmark(bookmarkId) {
  chrome.bookmarks.get(bookmarkId, (results) => {
    if (results.length > 0) {
      const bookmark = results[0];
      chrome.bookmarks.create({
        parentId: bookmark.parentId,
        title: bookmark.title + " (Copy)",
        url: bookmark.url
      }, (newBookmark) => {
        if (chrome.runtime.lastError) {
          showNotification("Failed to duplicate bookmark", "error");
        } else {
          showNotification("Bookmark duplicated successfully", "success");
          loadBookmarks(currentFolderId);
        }
      });
    }
  });
}

function duplicateFolder(folderId) {
  chrome.bookmarks.get(folderId, (results) => {
    if (results.length > 0) {
      const folder = results[0];
      chrome.bookmarks.create({
        parentId: folder.parentId,
        title: folder.title + " (Copy)"
      }, (newFolder) => {
        if (chrome.runtime.lastError) {
          showNotification("Failed to duplicate folder", "error");
        } else {
          showNotification("Folder duplicated successfully", "success");
          loadFolders();
          loadBookmarks(currentFolderId);
        }
      });
    }
  });
}

function showMoveDialog(itemId, type) {
  const title = type === "bookmark" ? "Move Bookmark" : "Move Folder";
  const newTitle = prompt(`${title} to which folder?`, "Enter folder name or ID");
  
  if (newTitle && newTitle.trim()) {
    // For now, just show a notification - you can implement folder search here
    showNotification(`Move ${type} functionality - search for folder: ${newTitle}`, "info");
  }
}

function showBookmarkProperties(bookmarkId) {
  chrome.bookmarks.get(bookmarkId, (results) => {
    if (results.length > 0) {
      const bookmark = results[0];
      const properties = `
Title: ${bookmark.title}
URL: ${bookmark.url}
ID: ${bookmark.id}
Parent ID: ${bookmark.parentId}
Date Added: ${new Date(bookmark.dateAdded).toLocaleString()}
      `;
      alert(properties);
    }
  });
}

function showFolderProperties(folderId) {
  chrome.bookmarks.get(folderId, (results) => {
    if (results.length > 0) {
      const folder = results[0];
      showPropertiesModal(folder, 'folder');
    }
  });
}

function showBookmarkProperties(bookmarkId) {
  chrome.bookmarks.get(bookmarkId, (results) => {
    if (results.length > 0) {
      const bookmark = results[0];
      showPropertiesModal(bookmark, 'bookmark');
    }
  });
}

// Properties Modal Functions
function showPropertiesModal(item, type) {
  const modal = document.getElementById("propertiesModal");
  const title = document.getElementById("propertiesTitle");
  const nameInput = document.getElementById("propertiesName");
  const urlInput = document.getElementById("propertiesUrl");
  const locationInput = document.getElementById("propertiesLocation");
  const idInput = document.getElementById("propertiesId");
  const parentIdInput = document.getElementById("propertiesParentId");
  const dateAddedInput = document.getElementById("propertiesDateAdded");
  const dateModifiedInput = document.getElementById("propertiesDateModified");
  const urlGroup = document.getElementById("urlGroup");
  const dateModifiedGroup = document.getElementById("dateModifiedGroup");
  
  // Set title
  title.textContent = `${type === 'bookmark' ? 'Bookmark' : 'Folder'} Properties`;
  
  // Set properties
  nameInput.value = item.title;
  idInput.value = item.id;
  parentIdInput.value = item.parentId;
  dateAddedInput.value = new Date(item.dateAdded).toLocaleString();
  
  if (type === 'bookmark') {
    urlInput.value = item.url;
    urlGroup.style.display = 'block';
    dateModifiedGroup.style.display = 'none';
    
    // Get parent folder name for location
    chrome.bookmarks.get(item.parentId, (parentResults) => {
      if (parentResults.length > 0) {
        locationInput.value = parentResults[0].title;
      }
    });
  } else {
    urlGroup.style.display = 'none';
    dateModifiedGroup.style.display = 'none';
    
    // Get parent folder name for location
    chrome.bookmarks.get(item.parentId, (parentResults) => {
      if (parentResults.length > 0) {
        locationInput.value = parentResults[0].title;
      }
    });
  }
  
  // Store current item for apply function
  modal.dataset.itemId = item.id;
  modal.dataset.itemType = type;
  
  modal.style.display = "flex";
}

function hidePropertiesModal() {
  document.getElementById("propertiesModal").style.display = "none";
}

function applyProperties() {
  const modal = document.getElementById("propertiesModal");
  const itemId = modal.dataset.itemId;
  const itemType = modal.dataset.itemType;
  const nameInput = document.getElementById("propertiesName");
  const urlInput = document.getElementById("propertiesUrl");
  
  const updates = {
    title: nameInput.value.trim()
  };
  
  if (itemType === 'bookmark') {
    updates.url = urlInput.value.trim();
  }
  
  chrome.bookmarks.update(itemId, updates, () => {
    if (chrome.runtime.lastError) {
      showNotification("Failed to update properties", "error");
    } else {
      showNotification("Properties updated successfully", "success");
      loadBookmarks(currentFolderId);
      loadFolders();
    }
  });
  
  hidePropertiesModal();
}

function switchPropertiesTab(tabName) {
  // Update tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  
  // Update tab panels
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === tabName + 'Tab');
  });
}

// Inline Rename Functions
function startInlineRename(element, itemId, type) {
  console.log('Starting inline rename:', { element, itemId, type });
  
  if (!element) {
    console.error('No element provided for rename');
    return;
  }
  
  const originalText = element.textContent;
  const input = document.createElement('input');
  input.type = 'text';
  input.value = originalText;
  input.className = 'inline-rename-input';
  
  // Enhanced styling to match the image
  input.style.cssText = `
    width: 100%;
    padding: 4px 8px;
    border: 2px solid #0078d4;
    border-radius: 4px;
    font-size: inherit;
    font-family: inherit;
    background: #0078d4;
    color: white;
    outline: none;
    box-shadow: 0 0 0 2px rgba(0, 120, 212, 0.3);
    font-weight: 500;
  `;
  
  // Add visual indicator to parent item
  const parentItem = element.closest('.folder-item, .bookmark-item, .bookmark-list-item, .folder-item-display');
  if (parentItem) {
    parentItem.classList.add('renaming');
  }
  
  // Special handling for content header
  if (element.id === 'folderName') {
    const headerElement = element.closest('h3');
    if (headerElement) {
      headerElement.classList.add('renaming');
    }
  }
  
  // Replace element with input
  element.style.display = 'none';
  element.parentNode.insertBefore(input, element);
  input.focus();
  input.select();
  
  function finishRename() {
    const newValue = input.value.trim();
    if (newValue && newValue !== originalText) {
      chrome.bookmarks.update(itemId, { title: newValue }, () => {
        if (chrome.runtime.lastError) {
          showNotification("Failed to rename", "error");
        } else {
          element.textContent = newValue;
          loadBookmarks(currentFolderId);
          loadFolders();
          showNotification(`${type === 'folder' ? 'Folder' : 'Bookmark'} renamed successfully`, "success");
        }
      });
    } else {
      element.textContent = originalText;
    }
    
    // Remove visual indicator
    if (parentItem) {
      parentItem.classList.remove('renaming');
    }
    
    // Special handling for content header
    if (element.id === 'folderName') {
      const headerElement = element.closest('h3');
      if (headerElement) {
        headerElement.classList.remove('renaming');
      }
    }
    
    // Restore element
    element.style.display = '';
    input.remove();
  }
  
  input.addEventListener('blur', finishRename);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      finishRename();
    } else if (e.key === 'Escape') {
      element.textContent = originalText;
      if (parentItem) {
        parentItem.classList.remove('renaming');
      }
      
      // Special handling for content header
      if (element.id === 'folderName') {
        const headerElement = element.closest('h3');
        if (headerElement) {
          headerElement.classList.remove('renaming');
        }
      }
      
      element.style.display = '';
      input.remove();
    }
  });
}

// Cut, Copy, Paste functionality
function cutItem(itemId, type) {
  clipboardItems = [{ id: itemId, type: type }];
  clipboardOperation = 'cut';
  updatePasteOption();
  
  // Apply visual feedback for cut items
  applyCutVisualFeedback(itemId, type);
  
  showNotification(`${type} cut to clipboard`, "success");
}

function copyItem(itemId, type) {
  clipboardItems = [{ id: itemId, type: type }];
  clipboardOperation = 'copy';
  updatePasteOption();
  
  // Clear any existing cut visual feedback when copying
  clearAllCutVisualFeedback();
  
  showNotification(`${type} copied to clipboard`, "success");
}

function applyCutVisualFeedback(itemId, type) {
  // Find the item element in both sidebar and main content
  const sidebarItem = document.querySelector(`.folder-item[data-folder-id="${itemId}"]`);
  const mainContentItem = document.querySelector(`.folder-item-display[data-folder-id="${itemId}"]`);
  const bookmarkItem = document.querySelector(`[data-bookmark-id="${itemId}"]`);
  
  // Apply cut styling to found elements
  if (sidebarItem) {
    sidebarItem.classList.add('cut-item');
  }
  if (mainContentItem) {
    mainContentItem.classList.add('cut-item');
  }
  if (bookmarkItem) {
    bookmarkItem.classList.add('cut-item');
  }
}

function removeCutVisualFeedback(itemId, type) {
  // Find the item element in both sidebar and main content
  const sidebarItem = document.querySelector(`.folder-item[data-folder-id="${itemId}"]`);
  const mainContentItem = document.querySelector(`.folder-item-display[data-folder-id="${itemId}"]`);
  const bookmarkItem = document.querySelector(`[data-bookmark-id="${itemId}"]`);
  
  // Remove cut styling from found elements
  if (sidebarItem) {
    sidebarItem.classList.remove('cut-item');
  }
  if (mainContentItem) {
    mainContentItem.classList.remove('cut-item');
  }
  if (bookmarkItem) {
    bookmarkItem.classList.remove('cut-item');
  }
}

function pasteItems() {
  if (clipboardItems.length === 0) return;
  
  clipboardItems.forEach(item => {
    if (clipboardOperation === 'cut') {
      // Move item to current folder
      chrome.bookmarks.move(item.id, { parentId: currentFolderId }, () => {
        if (chrome.runtime.lastError) {
          showNotification(`Failed to move ${item.type}`, "error");
        } else {
          showNotification(`${item.type} moved successfully`, "success");
        }
      });
    } else if (clipboardOperation === 'copy') {
      // Copy item to current folder
      if (item.type === 'folder') {
        copyFolderRecursively(item.id, currentFolderId);
      } else {
        // Copy bookmark
        chrome.bookmarks.get(item.id, (results) => {
          if (results.length > 0) {
            const original = results[0];
            const newItem = {
              parentId: currentFolderId,
              title: original.title + " (Copy)",
              url: original.url
            };
            
            chrome.bookmarks.create(newItem, (newBookmark) => {
              if (chrome.runtime.lastError) {
                showNotification(`Failed to copy ${item.type}`, "error");
              } else {
                showNotification(`${item.type} copied successfully`, "success");
              }
            });
          }
        });
      }
    }
  });
  
  // Remove cut visual feedback from all items
  clipboardItems.forEach(item => {
    removeCutVisualFeedback(item.id, item.type);
  });
  
  // Clear clipboard after paste
  clipboardItems = [];
  clipboardOperation = null;
  updatePasteOption();
  
  // Refresh the view
  loadBookmarks(currentFolderId);
  loadFolders();
}

function updatePasteOption() {
  const pasteOption = document.getElementById("pasteOption");
  const pasteSeparator = document.getElementById("pasteSeparator");
  
  if (clipboardItems.length > 0) {
    pasteOption.style.display = "block";
    pasteSeparator.style.display = "block";
  } else {
    pasteOption.style.display = "none";
    pasteSeparator.style.display = "none";
    
    // Clear all cut visual feedback when clipboard is empty
    clearAllCutVisualFeedback();
  }
}

function clearAllCutVisualFeedback() {
  // Remove cut styling from all elements
  document.querySelectorAll('.cut-item').forEach(element => {
    element.classList.remove('cut-item');
  });
}

function updateFolderPasteOption() {
  const folderPasteOption = document.getElementById("folderPasteOption");
  const folderPasteSeparator = document.getElementById("folderPasteSeparator");
  
  if (clipboardItems.length > 0) {
    folderPasteOption.style.display = "block";
    folderPasteSeparator.style.display = "block";
  } else {
    folderPasteOption.style.display = "none";
    folderPasteSeparator.style.display = "none";
  }
}

function pasteItemsIntoFolder(targetFolderId) {
  if (clipboardItems.length === 0) return;
  
  clipboardItems.forEach(item => {
    if (clipboardOperation === 'cut') {
      // Move item to target folder
      chrome.bookmarks.move(item.id, { parentId: targetFolderId }, () => {
        if (chrome.runtime.lastError) {
          showNotification(`Failed to move ${item.type}`, "error");
        } else {
          showNotification(`${item.type} moved successfully`, "success");
        }
      });
    } else if (clipboardOperation === 'copy') {
      // Copy item to target folder
      if (item.type === 'folder') {
        copyFolderRecursively(item.id, targetFolderId);
      } else {
        // Copy bookmark
        chrome.bookmarks.get(item.id, (results) => {
          if (results.length > 0) {
            const original = results[0];
            const newItem = {
              parentId: targetFolderId,
              title: original.title + " (Copy)",
              url: original.url
            };
            
            chrome.bookmarks.create(newItem, (newBookmark) => {
              if (chrome.runtime.lastError) {
                showNotification(`Failed to copy ${item.type}`, "error");
              } else {
                showNotification(`${item.type} copied successfully`, "success");
              }
            });
          }
        });
      }
    }
  });
  
  // Remove cut visual feedback from all items
  clipboardItems.forEach(item => {
    removeCutVisualFeedback(item.id, item.type);
  });
  
  // Clear clipboard after paste
  clipboardItems = [];
  clipboardOperation = null;
  updatePasteOption();
  updateFolderPasteOption();
  
  // Refresh the view
  loadBookmarks(currentFolderId);
  loadFolders();
}

// Recursive folder copying function
function copyFolderRecursively(folderId, destinationParentId) {
  chrome.bookmarks.get(folderId, (results) => {
    if (results.length > 0) {
      const originalFolder = results[0];
      
      // Create the new folder
      chrome.bookmarks.create({
        parentId: destinationParentId,
        title: originalFolder.title + " (Copy)"
      }, (newFolder) => {
        if (chrome.runtime.lastError) {
          showNotification("Failed to copy folder", "error");
          return;
        }
        
        // Get all children of the original folder
        chrome.bookmarks.getChildren(folderId, (children) => {
          if (children.length > 0) {
            copyFolderContents(children, newFolder.id, 0);
          } else {
            showNotification("Folder copied successfully", "success");
            // Refresh the view
            loadBookmarks(currentFolderId, false);
            loadFolders();
          }
        });
      });
    }
  });
}

function copyFolderContents(children, parentId, index) {
  if (index >= children.length) {
    showNotification("Folder copied successfully with all contents", "success");
    // Refresh the view
    loadBookmarks(currentFolderId, false);
    loadFolders();
    return;
  }
  
  const child = children[index];
  
  if (child.url) {
    // It's a bookmark
    chrome.bookmarks.create({
      parentId: parentId,
      title: child.title,
      url: child.url
    }, () => {
      if (chrome.runtime.lastError) {
        console.error("Failed to copy bookmark:", chrome.runtime.lastError);
      }
      // Continue with next item
      copyFolderContents(children, parentId, index + 1);
    });
  } else {
    // It's a subfolder
    chrome.bookmarks.create({
      parentId: parentId,
      title: child.title
    }, (newSubFolder) => {
      if (chrome.runtime.lastError) {
        console.error("Failed to copy subfolder:", chrome.runtime.lastError);
        copyFolderContents(children, parentId, index + 1);
        return;
      }
      
      // Get children of this subfolder and copy them recursively
      chrome.bookmarks.getChildren(child.id, (subChildren) => {
        if (subChildren.length > 0) {
          copyFolderContents(subChildren, newSubFolder.id, 0);
        }
        // Continue with next item at the same level
        copyFolderContents(children, parentId, index + 1);
      });
    });
  }
}

// Modal functions
function showNewBookmarkModal() {
  document.getElementById("modalTitle").textContent = "Add Bookmark";
  document.getElementById("bookmarkTitle").value = "";
  document.getElementById("bookmarkUrl").value = "";
  document.getElementById("bookmarkFolder").value = currentFolderId;
  document.getElementById("bookmarkModal").style.display = "flex";
}

function showNewFolderModal(parentFolderId = null) {
  document.getElementById("folderModalTitle").textContent = "New Folder";
  document.getElementById("folderNameInput").value = "";
  document.getElementById("parentFolder").value = parentFolderId || currentFolderId;
  document.getElementById("folderModal").style.display = "flex";
}

function hideBookmarkModal() {
  const modal = document.getElementById("bookmarkModal");
  modal.style.display = "none";
  
  // Remove visual indicator from any editing bookmark
  document.querySelectorAll('.bookmark-item.editing').forEach(item => {
    item.classList.remove('editing');
  });
  
  // Remove visual indicator from any renaming items
  document.querySelectorAll('.folder-item.renaming, .bookmark-item.renaming, .bookmark-list-item.renaming, .folder-item-display.renaming').forEach(item => {
    item.classList.remove('renaming');
  });
  
  // Remove visual indicator from content header
  document.querySelectorAll('.content-header h3.renaming').forEach(item => {
    item.classList.remove('renaming');
  });
  
  // Reset editing state
  delete modal.dataset.editingId;
  document.getElementById("modalTitle").textContent = "Add Bookmark";
  document.getElementById("saveBookmark").textContent = "Save";
  
  // Clear form
  document.getElementById("bookmarkTitle").value = "";
  document.getElementById("bookmarkUrl").value = "";
}

function hideFolderModal() {
  document.getElementById("folderModal").style.display = "none";
}

function saveBookmark() {
  const title = document.getElementById("bookmarkTitle").value.trim();
  const url = document.getElementById("bookmarkUrl").value.trim();
  const folderId = document.getElementById("bookmarkFolder").value;
  const modal = document.getElementById("bookmarkModal");
  const isEditing = modal.dataset.editingId;
  
  if (!title || !url) {
    showNotification(
      "Please fill in both title and URL fields.",
      "error",
      {
        title: "Missing Information",
        details: "Both bookmark title and URL are required to create a bookmark.",
        autoClose: 0, // Don't auto-close error messages
        preventBackdropClose: true // Prevent closing by clicking backdrop
      }
    );
    return;
  }

  // Validate URL
  try {
    new URL(url);
  } catch {
    showNotification("Please enter a valid URL.", "error", {
      title: "Invalid URL",
      details: "The URL format is not valid."
    });
    return;
  }
  
  if (isEditing) {
    // Update existing bookmark
    chrome.bookmarks.update(isEditing, {
      title: title,
      url: url,
      parentId: folderId
    }, () => {
      if (chrome.runtime.lastError) {
        showNotification("Failed to update bookmark", "error");
        return;
      }
      
      hideBookmarkModal();
      loadBookmarks(currentFolderId, false);
      loadFolders();
      
      showNotification(
        `Bookmark "${title}" has been updated successfully!`,
        "success",
        {
          title: "Bookmark Updated",
          details: "The bookmark has been updated with new information."
        }
      );
      
      // Clear editing state
      delete modal.dataset.editingId;
      document.getElementById("modalTitle").textContent = "Add Bookmark";
      document.getElementById("saveBookmark").textContent = "Save";
    });
  } else {
    // Create new bookmark
    chrome.bookmarks.create({
      title: title,
      url: url,
      parentId: folderId
    }, () => {
      hideBookmarkModal();
      loadBookmarks(currentFolderId, false);
      loadFolders();
      
      showNotification(
        `Bookmark "${title}" has been created successfully!`,
        "success",
        {
          title: "Bookmark Created",
          details: `Added to folder: ${document.getElementById("bookmarkFolder").selectedOptions[0].text}`,
          actions: [
            {
              text: "Add Another",
              icon: "plus",
              type: "secondary",
              handler: () => showNewBookmarkModal()
            }
          ]
        }
      );
    });
  }
}

function saveFolder() {
  const name = document.getElementById("folderNameInput").value.trim();
  const parentId = document.getElementById("parentFolder").value;
  
  if (!name) {
    showNotification(
      "Please enter a folder name.",
      "error",
      {
        title: "Missing Information",
        details: "Folder name is required to create a new folder.",
        autoClose: 0,
        preventBackdropClose: true // Prevent closing by clicking backdrop
      }
    );
    return;
  }
  
  chrome.bookmarks.create({
    title: name,
    parentId: parentId
  }, () => {
    hideFolderModal();
    loadFolders();
    loadBookmarks(currentFolderId, false); // Refresh current view
    
    showNotification(
      `Folder "${name}" has been created successfully!`,
      "success",
      {
        title: "Folder Created",
        details: `Created in: ${document.getElementById("parentFolder").selectedOptions[0].text}`,
        actions: [
          {
            text: "Create Another",
            icon: "folder-plus",
            type: "secondary",
            handler: () => showNewFolderModal()
          }
        ]
      }
    );
  });
}

function editBookmark(bookmarkId) {
  chrome.bookmarks.get(bookmarkId, (results) => {
    if (results.length > 0) {
      const bookmark = results[0];
      const modal = document.getElementById("bookmarkModal");
      
      // Add visual indicator to the bookmark item
      const bookmarkItem = document.querySelector(`[data-bookmark-id="${bookmarkId}"]`);
      if (bookmarkItem) {
        bookmarkItem.classList.add('editing');
      }
      
      // Set modal title and button text
      document.getElementById("modalTitle").textContent = "Edit Bookmark";
      document.getElementById("saveBookmark").textContent = "Update";
      
      // Pre-fill form with bookmark data
      document.getElementById("bookmarkTitle").value = bookmark.title;
      document.getElementById("bookmarkUrl").value = bookmark.url;
      document.getElementById("bookmarkFolder").value = bookmark.parentId;
      
      // Store editing state
      modal.dataset.editingId = bookmarkId;
      
      // Show the modal
      modal.style.display = "flex";
      
      // Focus on title field
      document.getElementById("bookmarkTitle").focus();
      document.getElementById("bookmarkTitle").select();
    }
  });
}

function renameBookmark(bookmarkId) {
  chrome.bookmarks.get(bookmarkId, (results) => {
    if (results.length > 0) {
      const bookmark = results[0];
      const item = document.querySelector(`[data-bookmark-id="${bookmarkId}"]`);
      
      if (item) {
        // For bookmarks, it's .bookmark-title or .bookmark-list-title
        const titleElement = item.querySelector('.bookmark-title, .bookmark-list-title');
        if (titleElement) {
          startInlineRename(titleElement, bookmarkId, 'bookmark');
        }
      }
    }
  });
}

function deleteBookmark(bookmarkId) {
  chrome.bookmarks.get(bookmarkId, (results) => {
    if (results.length > 0) {
      const bookmark = results[0];
      
        showNotification(
          `Are you sure you want to delete "${bookmark.title || bookmark.url}"?`,
          "error",
          {
            title: "Delete Bookmark",
            details: "This action cannot be undone. The bookmark will be permanently removed.",
            autoClose: 0, // Don't auto-close confirmation dialogs
            preventBackdropClose: true, // Prevent closing by clicking backdrop
            hideDefaultOk: true, // Hide the default OK button
            actions: [
              {
                text: "Cancel",
                icon: "times",
                type: "secondary",
                handler: () => {} // Just close the popup
              },
              {
                text: "Delete",
                icon: "trash",
                type: "danger",
                handler: () => confirmDeleteBookmark(bookmarkId)
              }
            ]
          }
        );
    }
  });
}

function confirmDeleteBookmark(bookmarkId) {
  chrome.bookmarks.remove(bookmarkId, () => {
    // Refresh current view
    if (isSearchMode) {
      renderSearchResults();
    } else {
      loadBookmarks(currentFolderId, false);
    }
    
    // Show success notification
    showNotification(
      "Bookmark has been deleted successfully!",
      "success",
      {
        title: "Bookmark Deleted",
        details: "The bookmark has been permanently removed from your collection.",
        actions: [
          {
            text: "Undo",
            icon: "undo",
            type: "secondary",
            handler: () => showNotification('Undo functionality is not available in this version.', 'info')
          }
        ]
      }
    );
  });
}

function updateContextMenuForFolder(folder) {
  const contextMenu = document.getElementById("contextMenu");
  
  // Check if this is a system folder that cannot be deleted
  const isSystemFolder = folder.id === "0" || folder.id === "1" || folder.id === "2" || 
                        folder.title === "Bookmarks Bar" || folder.title === "Other Bookmarks" || folder.title === "Mobile Bookmarks";
  
  // Update context menu items based on folder type
  const items = contextMenu.querySelectorAll(".context-item");
  items.forEach(item => {
    const action = item.dataset.action;
    
    // Show/hide items based on folder context
    if (action === "open") {
      item.innerHTML = '<i class="fas fa-folder-open"></i> Open';
    } else if (action === "openNewTab") {
      item.style.display = "none";
    } else if (action === "createFolder") {
      item.innerHTML = '<i class="fas fa-folder-plus"></i> Create Folder';
      item.style.display = "block";
    } else if (action === "edit") {
      item.style.display = "none";
    } else if (action === "rename") {
      if (isSystemFolder) {
        item.style.display = "none"; // Hide rename for system folders
      } else {
        item.innerHTML = '<i class="fas fa-tag"></i> Rename';
        item.style.display = "block";
      }
    } else if (action === "delete") {
      if (isSystemFolder) {
        item.style.display = "none"; // Hide delete for system folders
      } else {
        item.innerHTML = '<i class="fas fa-trash"></i> Delete';
        item.style.display = "block";
      }
    }
  });
}

function renameFolder(folderId) {
  console.log('renameFolder called with:', folderId);
  chrome.bookmarks.get(folderId, (results) => {
    if (results.length > 0) {
      const folder = results[0];
      
      // Get the context menu to see which element was clicked
      const contextMenu = document.getElementById("contextMenu");
      const clickedElementClass = contextMenu.dataset.clickedElement || '';
      
      let item = null;
      
      // Prioritize based on which element was right-clicked
      if (clickedElementClass.includes('folder-item-display')) {
        // Main content folder was clicked, prioritize it
        item = document.querySelector(`.folder-item-display[data-folder-id="${folderId}"]`);
        console.log('Found main content folder item (prioritized):', item);
        
        // Fallback to sidebar if not found
        if (!item) {
          item = document.querySelector(`.folder-item[data-folder-id="${folderId}"]`);
          console.log('Fallback to sidebar folder item:', item);
        }
      } else {
        // Sidebar folder was clicked or no specific element, try sidebar first
        item = document.querySelector(`.folder-item[data-folder-id="${folderId}"]`);
        console.log('Found sidebar folder item (prioritized):', item);
        
        // Fallback to main content if not found
        if (!item) {
          item = document.querySelector(`.folder-item-display[data-folder-id="${folderId}"]`);
          console.log('Fallback to main content folder item:', item);
        }
      }
      
      if (item) {
        // For sidebar folders, the title is a span element
        // For main content folders, it's .bookmark-title or .bookmark-list-title
        const titleElement = item.querySelector('.bookmark-title, .bookmark-list-title, span');
        console.log('Found title element:', titleElement);
        if (titleElement) {
          startInlineRename(titleElement, folderId, 'folder');
        } else {
          console.error('No title element found for folder:', folderId);
        }
      } else {
        console.error('No folder item found for ID:', folderId);
      }
    }
  });
}

function deleteFolder(folderId) {
  chrome.bookmarks.get(folderId, (results) => {
    if (results.length > 0) {
      const folder = results[0];
      
      // Check if this is a root folder that cannot be deleted
      if (folderId === "0" || folderId === "1" || folderId === "2" || 
          folder.title === "Bookmarks Bar" || folder.title === "Other Bookmarks" || folder.title === "Mobile Bookmarks") {
        showNotification(
          "Cannot delete system folders",
          "error",
          {
            title: "Delete Not Allowed",
            details: "System folders like 'Bookmarks Bar' and 'Other Bookmarks' cannot be deleted.",
            autoClose: 3000
          }
        );
        return;
      }
      
      // Check if folder has children
      chrome.bookmarks.getChildren(folderId, (children) => {
        const hasBookmarks = children.some(child => child.url);
        const hasSubfolders = children.some(child => !child.url);
        
        let details = "This action cannot be undone. The folder will be permanently removed.";
        if (hasBookmarks || hasSubfolders) {
          details += ` This folder contains ${children.length} item(s) that will also be deleted.`;
        }
        
        showNotification(
          `Are you sure you want to delete folder "${folder.title}"?`,
          "error",
          {
            title: "Delete Folder",
            details: details,
            autoClose: 0,
            preventBackdropClose: true, // Prevent closing by clicking backdrop
            hideDefaultOk: true, // Hide the default OK button
            actions: [
              {
                text: "Cancel",
                icon: "times",
                type: "secondary",
                handler: () => {} // Just close the popup
              },
              {
                text: "Delete Folder",
                icon: "trash",
                type: "danger",
                handler: () => confirmDeleteFolder(folderId)
              }
            ]
          }
        );
      });
    }
  });
}

function confirmDeleteFolder(folderId) {
  chrome.bookmarks.removeTree(folderId, () => {
    if (chrome.runtime.lastError) {
      console.error("Delete folder error:", chrome.runtime.lastError);
      showNotification(
        "Failed to delete folder",
        "error",
        {
          title: "Delete Error",
          details: chrome.runtime.lastError.message || "Cannot delete this folder. It may be a system folder.",
          autoClose: 5000
        }
      );
      return;
    }
    
    // Refresh folders and current view
    loadFolders();
    if (currentFolderId === folderId) {
      loadBookmarks("0"); // Go back to root if current folder was deleted
    } else {
      loadBookmarks(currentFolderId, false);
    }
    
    showNotification(
      "Folder has been deleted successfully!",
      "success",
      {
        title: "Folder Deleted",
        details: "The folder and all its contents have been permanently removed.",
        actions: [
          {
            text: "Undo",
            icon: "undo",
            type: "secondary",
            handler: () => showNotification('Undo functionality is not available in this version.', 'info')
          }
        ]
      }
    );
  });
}

function moveBookmarkToFolder(bookmarkId, targetFolderId) {
  chrome.bookmarks.move(bookmarkId, { parentId: targetFolderId }, () => {
    // Refresh current view
    if (isSearchMode) {
      renderSearchResults();
    } else {
      loadBookmarks(currentFolderId, false);
    }
    
    // Get bookmark and folder details for the popup
    chrome.bookmarks.get([bookmarkId, targetFolderId], (results) => {
      const bookmark = results.find(r => r.id === bookmarkId);
      const folder = results.find(r => r.id === targetFolderId);
      
        showNotification(
          `Bookmark "${bookmark?.title || 'Untitled'}" has been moved successfully!`,
          "success",
          {
            title: "Bookmark Moved",
            details: `Moved to folder: ${folder?.title || 'Unknown Folder'}`,
            actions: [
              {
                text: "View Folder",
                icon: "folder-open",
                type: "secondary",
                handler: () => loadBookmarks(targetFolderId)
              }
            ]
          }
        );
    });
  });
}

// Update UI functions
function updateAddressBar() {
  const pathElement = document.getElementById("currentPath");
  const folderNameElement = document.getElementById("folderName");
  
  if (currentFolderId === "0") {
    pathElement.textContent = "Bookmarks";
    folderNameElement.textContent = "Bookmarks";
  } else {
    chrome.bookmarks.get(currentFolderId, (results) => {
      if (results.length > 0) {
        const folderName = results[0].title;
        pathElement.textContent = `Bookmarks > ${folderName}`;
        folderNameElement.textContent = folderName;
      }
    });
  }
}

function updateToolbarButtons() {
  document.getElementById("backBtn").disabled = historyIndex <= 0;
  document.getElementById("forwardBtn").disabled = historyIndex >= navigationHistory.length - 1;
  document.getElementById("upBtn").disabled = currentFolderId === "0";
}

// Interactive Popup Notification System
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

// Theme management
function toggleTheme() {
  const newTheme = currentTheme === "light" ? "dark" : "light";
  setTheme(newTheme);
}

function setTheme(theme) {
  currentTheme = theme;
  document.body.className = `theme-${theme}`;
  
  // Update theme icon
  const themeIcon = document.getElementById("themeIcon");
  if (theme === "dark") {
    themeIcon.className = "fas fa-sun";
  } else {
    themeIcon.className = "fas fa-moon";
  }
  
  // Save theme preference
  localStorage.setItem('bookmarkManagerTheme', theme);
}

// Keyboard shortcuts
function handleKeyboardShortcuts(e) {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key) {
      case "f":
        e.preventDefault();
        document.getElementById("search").focus();
        break;
      case "n":
        e.preventDefault();
        showNewBookmarkModal();
        break;
      case "d":
        e.preventDefault();
        showNewFolderModal();
        break;
      case "t":
        e.preventDefault();
        toggleTheme();
        break;
    }
  }
  
  if (e.key === "Escape") {
    hideBookmarkModal();
    hideFolderModal();
    document.getElementById("contextMenu").style.display = "none";
  }
}

// Export Dropdown Functions
function toggleExportDropdown() {
  const exportDropdown = document.querySelector('.export-dropdown');
  exportDropdown.classList.toggle('open');
}

function closeExportDropdown() {
  const exportDropdown = document.querySelector('.export-dropdown');
  exportDropdown.classList.remove('open');
}

function handleExport(exportType) {
  if (exportType === 'json') {
    exportBookmarks();
  } else if (exportType === 'html') {
    exportBookmarksAsZip();
  }
}

// Export and Import Functions
async function exportBookmarks() {
  try {
    // Get all bookmarks from Chrome
    const bookmarkTree = await chrome.bookmarks.getTree();
    
    // Create export data with metadata
    const exportData = {
      version: "1.0",
      exportDate: new Date().toISOString(),
      bookmarks: bookmarkTree[0]
    };
    
    // Convert to JSON string
    const jsonString = JSON.stringify(exportData, null, 2);
    
    // Create and download file
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookmarks_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification("Bookmarks exported successfully!", "success", {
      title: "Export Complete",
      icon: "download",
      autoClose: 3000
    });
    
  } catch (error) {
    console.error("Export failed:", error);
    showNotification("Failed to export bookmarks. Please try again.", "error", {
      title: "Export Failed",
      icon: "exclamation-triangle",
      details: error.message
    });
  }
}

function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  if (!file.name.toLowerCase().endsWith('.json')) {
    showNotification("Please select a valid JSON file.", "error", {
      title: "Invalid File",
      icon: "exclamation-triangle"
    });
    return;
  }
  
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const importData = JSON.parse(e.target.result);
      validateAndImportBookmarks(importData);
    } catch (error) {
      console.error("Import failed:", error);
      showNotification("Invalid JSON file. Please check the file format.", "error", {
        title: "Import Failed",
        icon: "exclamation-triangle",
        details: error.message
      });
    }
  };
  
  reader.readAsText(file);
  
  // Reset file input
  event.target.value = '';
}

function validateAndImportBookmarks(importData) {
  // Validate import data structure
  if (!importData.bookmarks || !importData.bookmarks.children) {
    showNotification("Invalid bookmark file format.", "error", {
      title: "Import Failed",
      icon: "exclamation-triangle"
    });
    return;
  }
  
  // Show confirmation dialog
  const bookmarkCount = countBookmarks(importData.bookmarks);
  const folderCount = countFolders(importData.bookmarks);
  
  showNotification(
    `Import ${bookmarkCount} bookmarks and ${folderCount} folders? This will add them to your current bookmarks.`,
    "info",
    {
      title: "Confirm Import",
      icon: "upload",
      actions: [
        {
          text: "Cancel",
          type: "secondary",
          icon: "times",
          handler: () => {}
        },
        {
          text: "Import",
          type: "primary",
          icon: "upload",
          handler: () => performImport(importData.bookmarks)
        }
      ],
      hideDefaultOk: true,
      preventBackdropClose: true
    }
  );
}

function countBookmarks(node) {
  let count = 0;
  if (node.children) {
    for (const child of node.children) {
      if (child.url) {
        count++;
      } else {
        count += countBookmarks(child);
      }
    }
  }
  return count;
}

function countFolders(node) {
  let count = 0;
  if (node.children) {
    for (const child of node.children) {
      if (!child.url) {
        count++;
        count += countFolders(child);
      }
    }
  }
  return count;
}

async function performImport(bookmarkData) {
  try {
    showNotification("Importing bookmarks...", "info", {
      title: "Import in Progress",
      icon: "spinner",
      autoClose: 0,
      preventBackdropClose: true
    });
    
    let importedCount = 0;
    let errorCount = 0;
    
    // Import bookmarks recursively
    await importBookmarkNode(bookmarkData, "0", importedCount, errorCount);
    
    // Refresh the display
    loadFolders();
    loadBookmarks(currentFolderId);
    
    // Show completion message
    closePopup(document.querySelector(".popup-notification"));
    
    if (errorCount === 0) {
      showNotification(`Successfully imported ${importedCount} items!`, "success", {
        title: "Import Complete",
        icon: "check-circle",
        autoClose: 3000
      });
    } else {
      showNotification(`Imported ${importedCount} items with ${errorCount} errors.`, "warning", {
        title: "Import Complete with Warnings",
        icon: "exclamation-triangle",
        autoClose: 5000
      });
    }
    
  } catch (error) {
    console.error("Import failed:", error);
    closePopup(document.querySelector(".popup-notification"));
    showNotification("Import failed. Please try again.", "error", {
      title: "Import Failed",
      icon: "exclamation-triangle",
      details: error.message
    });
  }
}

async function importBookmarkNode(node, parentId, importedCount, errorCount) {
  if (!node.children) return;
  
  for (const child of node.children) {
    try {
      if (child.url) {
        // Import bookmark
        await chrome.bookmarks.create({
          parentId: parentId,
          title: child.title,
          url: child.url
        });
        importedCount++;
      } else {
        // Import folder
        const newFolder = await chrome.bookmarks.create({
          parentId: parentId,
          title: child.title
        });
        importedCount++;
        
        // Recursively import children
        if (child.children && child.children.length > 0) {
          await importBookmarkNode(child, newFolder.id, importedCount, errorCount);
        }
      }
    } catch (error) {
      console.error("Failed to import item:", child.title, error);
      errorCount++;
    }
  }
}

// HTML Export Functions
async function exportBookmarksAsZip() {
  try {
    showNotification("Creating HTML file...", "info", {
      title: "Export in Progress",
      icon: "spinner",
      autoClose: 0,
      preventBackdropClose: true
    });

    // Get all bookmarks from Chrome
    const bookmarkTree = await chrome.bookmarks.getTree();
    
    // Create comprehensive HTML file
    const htmlContent = createOfflineHtml(bookmarkTree[0]);
    
    // Create and download file
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookmarks_offline_${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Close progress popup
    closePopup(document.querySelector(".popup-notification"));
    
    showNotification("HTML file exported successfully!", "success", {
      title: "Export Complete",
      icon: "file-archive",
      autoClose: 3000
    });
    
  } catch (error) {
    console.error("HTML export failed:", error);
    closePopup(document.querySelector(".popup-notification"));
    showNotification("Failed to export HTML file. Please try again.", "error", {
      title: "Export Failed",
      icon: "exclamation-triangle",
      details: error.message
    });
  }
}

function createOfflineHtml(bookmarkTree) {
  const currentDate = new Date().toLocaleDateString();
  const currentTime = new Date().toLocaleTimeString();
  const bookmarkCount = countBookmarks(bookmarkTree);
  const folderCount = countFolders(bookmarkTree);
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bookmark Manager - Professional Export</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        :root {
            --primary-color: #0078d4;
            --primary-dark: #106ebe;
            --secondary-color: #667eea;
            --accent-color: #764ba2;
            --success-color: #10b981;
            --warning-color: #f59e0b;
            --danger-color: #ef4444;
            --text-primary: #1f2937;
            --text-secondary: #6b7280;
            --bg-primary: #ffffff;
            --bg-secondary: #f8fafc;
            --border-color: #e5e7eb;
            --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
            --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, var(--secondary-color) 0%, var(--accent-color) 100%);
            min-height: 100vh;
            padding: 20px;
            line-height: 1.6;
        }
        
        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: rgba(255, 255, 255, 0.98);
            backdrop-filter: blur(20px);
            border-radius: 24px;
            box-shadow: var(--shadow-xl);
            overflow: hidden;
            border: 1px solid rgba(255, 255, 255, 0.2);
        }
        
        .header {
            background: linear-gradient(135deg, var(--primary-color), var(--primary-dark));
            color: white;
            padding: 40px;
            text-align: center;
            position: relative;
            overflow: hidden;
        }
        
        .header::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><pattern id="grain" width="100" height="100" patternUnits="userSpaceOnUse"><circle cx="25" cy="25" r="1" fill="white" opacity="0.1"/><circle cx="75" cy="75" r="1" fill="white" opacity="0.1"/><circle cx="50" cy="10" r="0.5" fill="white" opacity="0.1"/><circle cx="10" cy="60" r="0.5" fill="white" opacity="0.1"/><circle cx="90" cy="40" r="0.5" fill="white" opacity="0.1"/></pattern></defs><rect width="100" height="100" fill="url(%23grain)"/></svg>');
            opacity: 0.3;
        }
        
        .header-content {
            position: relative;
            z-index: 1;
        }
        
        .header h1 {
            font-size: 3em;
            margin-bottom: 15px;
            font-weight: 700;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        
        .header p {
            font-size: 1.2em;
            opacity: 0.9;
            margin-bottom: 30px;
        }
        
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 30px;
            margin-top: 30px;
        }
        
        .stat {
            text-align: center;
            padding: 20px;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 16px;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.2);
            transition: all 0.3s ease;
        }
        
        .stat:hover {
            transform: translateY(-5px);
            background: rgba(255, 255, 255, 0.15);
        }
        
        .stat-number {
            font-size: 2.5em;
            font-weight: 800;
            display: block;
            margin-bottom: 5px;
        }
        
        .stat-label {
            font-size: 0.9em;
            opacity: 0.8;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .controls {
            padding: 30px 40px;
            background: var(--bg-secondary);
            border-bottom: 1px solid var(--border-color);
            display: flex;
            flex-wrap: wrap;
            gap: 20px;
            align-items: center;
            justify-content: space-between;
        }
        
        .search-container {
            position: relative;
            flex: 1;
            max-width: 400px;
        }
        
        .search-input {
            width: 100%;
            padding: 15px 20px 15px 50px;
            border: 2px solid var(--border-color);
            border-radius: 25px;
            font-size: 16px;
            outline: none;
            transition: all 0.3s ease;
            background: white;
        }
        
        .search-input:focus {
            border-color: var(--primary-color);
            box-shadow: 0 0 0 3px rgba(0, 120, 212, 0.1);
        }
        
        .search-icon {
            position: absolute;
            left: 18px;
            top: 50%;
            transform: translateY(-50%);
            color: var(--text-secondary);
            font-size: 18px;
        }
        
        .view-controls {
            display: flex;
            gap: 10px;
        }
        
        .view-btn {
            padding: 12px 16px;
            border: 2px solid var(--border-color);
            background: white;
            border-radius: 12px;
            cursor: pointer;
            transition: all 0.3s ease;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .view-btn.active {
            background: var(--primary-color);
            color: white;
            border-color: var(--primary-color);
        }
        
        .view-btn:hover {
            border-color: var(--primary-color);
            transform: translateY(-2px);
        }
        
        .content {
            padding: 40px;
        }
        
        .folder-section {
            margin-bottom: 30px;
            background: white;
            border-radius: 16px;
            padding: 20px;
            box-shadow: var(--shadow-md);
            border: 1px solid var(--border-color);
            transition: all 0.3s ease;
            width: 100%;
            max-width: 100%;
        }
        
        .folder-section:hover {
            box-shadow: var(--shadow-lg);
            transform: translateY(-2px);
        }
        
        .folder-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 25px;
            padding-bottom: 15px;
            border-bottom: 2px solid var(--border-color);
        }
        
        .folder-title {
            font-size: 1.8em;
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: 12px;
            font-weight: 600;
        }
        
        .folder-count {
            background: var(--primary-color);
            color: white;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 0.8em;
            font-weight: 600;
        }
        
        .bookmark-grid {
            display: none;
        }
        
        .bookmark-list {
            display: block;
        }
        
        .bookmark-list.active {
            display: block;
        }
        
        .bookmark-item {
            display: none;
        }
        
        
        .bookmark-item-list {
            display: flex;
            align-items: center;
            padding: 12px 16px;
            border: 1px solid var(--border-color);
            border-radius: 8px;
            margin-bottom: 8px;
            transition: all 0.3s ease;
            text-decoration: none;
            color: inherit;
            min-height: 60px;
            background: white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        .bookmark-item-list:hover {
            background: var(--bg-secondary);
            border-color: var(--primary-color);
            transform: translateX(3px);
            box-shadow: 0 4px 8px rgba(0,0,0,0.15);
        }
        
        .bookmark-icon-list {
            width: 40px;
            height: 40px;
            background: var(--primary-color);
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            margin-right: 15px;
            font-size: 16px;
            flex-shrink: 0;
        }
        
        .bookmark-content-list {
            flex: 1;
        }
        
        .bookmark-title-list {
            font-weight: 600;
            color: var(--text-primary);
            margin-bottom: 4px;
            line-height: 1.3;
            font-size: 1em;
        }
        
        .footer {
            background: var(--bg-secondary);
            padding: 30px;
            text-align: center;
            color: var(--text-secondary);
            border-top: 1px solid var(--border-color);
        }
        
        .footer-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 20px;
        }
        
        .footer-info {
            display: flex;
            align-items: center;
            gap: 20px;
        }
        
        .footer-actions {
            display: flex;
            gap: 15px;
        }
        
        .footer-btn {
            padding: 10px 20px;
            border: 2px solid var(--border-color);
            background: white;
            border-radius: 25px;
            cursor: pointer;
            transition: all 0.3s ease;
            text-decoration: none;
            color: var(--text-primary);
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .footer-btn:hover {
            border-color: var(--primary-color);
            color: var(--primary-color);
            transform: translateY(-2px);
        }
        
        .loading {
            display: none;
            text-align: center;
            padding: 40px;
        }
        
        .spinner {
            width: 40px;
            height: 40px;
            border: 4px solid var(--border-color);
            border-top: 4px solid var(--primary-color);
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 20px;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        
        .no-results {
            text-align: center;
            padding: 60px 20px;
            color: var(--text-secondary);
        }
        
        .no-results i {
            font-size: 4em;
            margin-bottom: 20px;
            opacity: 0.5;
        }
        
        @media (max-width: 1200px) {
            .container {
                margin: 10px;
            }
            
            .content {
                padding: 20px;
            }
            
            .folder-section {
                padding: 15px;
                margin-bottom: 20px;
            }
            
            .bookmark-item-list {
                padding: 10px 14px;
                min-height: 55px;
            }
            
            .bookmark-icon-list {
                width: 36px;
                height: 36px;
                font-size: 14px;
            }
            
            .bookmark-title-list {
                font-size: 0.95em;
            }
        }
        
        @media (max-width: 1024px) {
            .folder-section {
                padding: 12px;
            }
            
            .bookmark-item-list {
                padding: 8px 12px;
                min-height: 50px;
            }
            
            .bookmark-icon-list {
                width: 32px;
                height: 32px;
                font-size: 13px;
            }
            
            .bookmark-title-list {
                font-size: 0.9em;
            }
        }
        
        @media (max-width: 768px) {
            .container {
                margin: 5px;
                border-radius: 8px;
            }
            
            .header {
                padding: 20px 12px;
            }
            
            .header h1 {
                font-size: 1.6em;
            }
            
            .header p {
                font-size: 0.9em;
            }
            
            .stats {
                grid-template-columns: repeat(2, 1fr);
                gap: 10px;
            }
            
            .stat {
                padding: 10px;
            }
            
            .stat-number {
                font-size: 1.4em;
            }
            
            .stat-label {
                font-size: 0.7em;
            }
            
            .controls {
                flex-direction: column;
                align-items: stretch;
                padding: 12px;
                gap: 10px;
            }
            
            .search-container {
                max-width: none;
            }
            
            .search-input {
                padding: 8px 12px 8px 35px;
                font-size: 16px;
            }
            
            .view-controls {
                justify-content: center;
            }
            
            .view-btn {
                padding: 6px 10px;
                font-size: 12px;
            }
            
            .content {
                padding: 12px;
            }
            
            .folder-section {
                padding: 12px;
                margin-bottom: 15px;
                border-radius: 8px;
            }
            
            .folder-title {
                font-size: 1.2em;
            }
            
            .bookmark-item-list {
                padding: 6px 10px;
                min-height: 45px;
                border-radius: 6px;
            }
            
            .bookmark-icon-list {
                width: 28px;
                height: 28px;
                font-size: 12px;
            }
            
            .bookmark-title-list {
                font-size: 0.85em;
            }
            
            
            .footer {
                padding: 12px;
            }
            
            .footer-content {
                flex-direction: column;
                text-align: center;
                gap: 10px;
            }
            
            .footer-info {
                flex-direction: column;
                gap: 6px;
            }
            
            .footer-btn {
                padding: 6px 12px;
                font-size: 12px;
            }
        }
        
        @media (max-width: 480px) {
            body {
                padding: 3px;
            }
            
            .container {
                margin: 0;
                border-radius: 6px;
            }
            
            .header {
                padding: 15px 10px;
            }
            
            .header h1 {
                font-size: 1.3em;
            }
            
            .header p {
                font-size: 0.8em;
            }
            
            .stats {
                grid-template-columns: 1fr;
                gap: 6px;
            }
            
            .stat {
                padding: 8px;
            }
            
            .stat-number {
                font-size: 1.2em;
            }
            
            .stat-label {
                font-size: 0.6em;
            }
            
            .controls {
                padding: 10px;
            }
            
            .search-input {
                padding: 6px 10px 6px 30px;
                font-size: 16px;
            }
            
            .view-btn {
                padding: 5px 8px;
                font-size: 11px;
            }
            
            .content {
                padding: 10px;
            }
            
            .folder-section {
                padding: 10px;
                margin-bottom: 12px;
                border-radius: 6px;
            }
            
            .folder-title {
                font-size: 1em;
            }
            
            .bookmark-item-list {
                padding: 5px 8px;
                min-height: 40px;
                border-radius: 4px;
            }
            
            .bookmark-icon-list {
                width: 24px;
                height: 24px;
                font-size: 10px;
            }
            
            .bookmark-title-list {
                font-size: 0.75em;
            }
            
            
            .footer {
                padding: 10px;
            }
            
            .footer-btn {
                padding: 5px 10px;
                font-size: 11px;
            }
        }
        
        @media (max-width: 360px) {
            .bookmark-item-list {
                padding: 4px 6px;
                min-height: 35px;
            }
            
            .bookmark-icon-list {
                width: 20px;
                height: 20px;
                font-size: 9px;
            }
            
            .bookmark-title-list {
                font-size: 0.7em;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="header-content">
                <h1><i class="fas fa-bookmark"></i> Bookmark Manager</h1>
                <p>Professional Offline Export • ${currentDate} at ${currentTime}</p>
                <div class="stats">
                    <div class="stat">
                        <span class="stat-number">${bookmarkCount}</span>
                        <span class="stat-label">Bookmarks</span>
                    </div>
                    <div class="stat">
                        <span class="stat-number">${folderCount}</span>
                        <span class="stat-label">Folders</span>
                    </div>
                    <div class="stat">
                        <span class="stat-number">${new Date().getFullYear()}</span>
                        <span class="stat-label">Export Year</span>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="controls">
            <div class="search-container">
                <i class="fas fa-search search-icon"></i>
                <input type="text" class="search-input" placeholder="Search bookmarks, URLs, or domains..." id="searchInput">
            </div>
            <div class="view-controls">
                <button class="view-btn active" data-view="list">
                    <i class="fas fa-list"></i> List View
                </button>
            </div>
        </div>
        
        <div class="content">
            <div class="loading" id="loading">
                <div class="spinner"></div>
                <p>Loading bookmarks...</p>
            </div>
            
            <div id="bookmarksContainer">
                ${generateBookmarkSections(bookmarkTree)}
            </div>
            
            <div class="no-results" id="noResults" style="display: none;">
                <i class="fas fa-search"></i>
                <h3>No bookmarks found</h3>
                <p>Try adjusting your search terms or clear the search to see all bookmarks.</p>
            </div>
        </div>
        
        <div class="footer">
            <div class="footer-content">
                <div class="footer-info">
                    <span><i class="fas fa-calendar"></i> Exported on ${currentDate}</span>
                    <span><i class="fas fa-clock"></i> ${currentTime}</span>
                    <span><i class="fas fa-user"></i> Bookmark Manager</span>
                </div>
                <div class="footer-actions">
                    <button class="footer-btn" onclick="window.print()">
                        <i class="fas fa-print"></i> Print
                    </button>
                    <button class="footer-btn" onclick="exportToJSON()">
                        <i class="fas fa-download"></i> Export JSON
                    </button>
                </div>
            </div>
        </div>
    </div>
    
    <script>
        // Advanced search and view functionality
        let currentView = 'list';
        let allBookmarks = [];
        let filteredBookmarks = [];
        
        // Initialize
        document.addEventListener('DOMContentLoaded', function() {
            collectAllBookmarks();
            setupEventListeners();
            showLoading(false);
        });
        
        function collectAllBookmarks() {
            const bookmarkItems = document.querySelectorAll('.bookmark-item-list');
            allBookmarks = Array.from(bookmarkItems).map(item => ({
                element: item,
                title: item.querySelector('.bookmark-title-list')?.textContent.toLowerCase() || '',
                domain: item.querySelector('.bookmark-domain')?.textContent.toLowerCase() || ''
            }));
            filteredBookmarks = [...allBookmarks];
        }
        
        function extractDomain(url) {
            try {
                return new URL(url).hostname.replace('www.', '');
            } catch {
                return url.split('/')[0];
            }
        }
        
        function setupEventListeners() {
            // Search functionality
            const searchInput = document.getElementById('searchInput');
            searchInput.addEventListener('input', debounce(handleSearch, 300));
            
            // View controls
            document.querySelectorAll('.view-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const view = this.dataset.view;
                    switchView(view);
                });
            });
            
            // Keyboard shortcuts
            document.addEventListener('keydown', function(e) {
                if (e.ctrlKey || e.metaKey) {
                    switch(e.key) {
                        case 'f':
                            e.preventDefault();
                            searchInput.focus();
                            break;
                        case '1':
                            e.preventDefault();
                            switchView('grid');
                            break;
                        case '2':
                            e.preventDefault();
                            switchView('list');
                            break;
                    }
                }
            });
        }
        
        function handleSearch(e) {
            const searchTerm = e.target.value.toLowerCase().trim();
            
            if (searchTerm === '') {
                filteredBookmarks = [...allBookmarks];
            } else {
                filteredBookmarks = allBookmarks.filter(bookmark => 
                    bookmark.title.includes(searchTerm) || 
                    bookmark.domain.includes(searchTerm)
                );
            }
            
            updateDisplay();
        }
        
        function switchView(view) {
            currentView = view;
            
            // Update button states
            document.querySelectorAll('.view-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.view === view);
            });
            
            // Update display
            updateDisplay();
        }
        
        function updateDisplay() {
            const container = document.getElementById('bookmarksContainer');
            const noResults = document.getElementById('noResults');
            
            // Hide all bookmarks first
            allBookmarks.forEach(bookmark => {
                bookmark.element.style.display = 'none';
            });
            
            // Show filtered bookmarks
            if (filteredBookmarks.length === 0) {
                container.style.display = 'none';
                noResults.style.display = 'block';
            } else {
                container.style.display = 'block';
                noResults.style.display = 'none';
                
                filteredBookmarks.forEach(bookmark => {
                    bookmark.element.style.display = 'block';
                });
                
                // Update folder sections visibility
                updateFolderSections();
            }
        }
        
        function updateFolderSections() {
            const folderSections = document.querySelectorAll('.folder-section');
            folderSections.forEach(section => {
                const visibleBookmarks = section.querySelectorAll('.bookmark-item[style*="block"], .bookmark-item-list[style*="block"]');
                if (visibleBookmarks.length > 0) {
                    section.style.display = 'block';
                } else {
                    section.style.display = 'none';
                }
            });
        }
        
        function showLoading(show) {
            document.getElementById('loading').style.display = show ? 'block' : 'none';
        }
        
        function debounce(func, wait) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        }
        
        function exportToJSON() {
            const data = {
                exportDate: '${new Date().toISOString()}',
                bookmarkCount: ${bookmarkCount},
                folderCount: ${folderCount},
                bookmarks: filteredBookmarks.map(b => ({
                    title: b.title,
                    domain: b.domain
                }))
            };
            
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'bookmarks_export_${new Date().toISOString().split('T')[0]}.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
        
        // Add smooth animations
        document.querySelectorAll('.bookmark-item, .bookmark-item-list').forEach((item, index) => {
            item.style.animationDelay = (index * 0.05) + 's';
            item.style.animation = 'fadeInUp 0.6s ease forwards';
        });
        
        // Add CSS animation
        const style = document.createElement('style');
        style.textContent = \`
            @keyframes fadeInUp {
                from {
                    opacity: 0;
                    transform: translateY(30px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
        \`;
        document.head.appendChild(style);
    </script>
</body>
</html>`;
}

function generateBookmarkSections(node) {
  let html = "";
  
  if (node.children) {
    for (const child of node.children) {
      if (child.url) {
        // Create bookmark item for both grid and list views
        const domain = extractDomainFromUrl(child.url);
        html += `
          <a href="${escapeHtml(child.url)}" target="_blank" class="bookmark-item">
            <div class="bookmark-title">
              <i class="fas fa-globe"></i> ${escapeHtml(child.title)}
            </div>
            <div class="bookmark-meta">
              <span class="bookmark-domain">${escapeHtml(domain)}</span>
            </div>
          </a>
          <a href="${escapeHtml(child.url)}" target="_blank" class="bookmark-item-list">
            <div class="bookmark-icon-list">
              <i class="fas fa-globe"></i>
            </div>
            <div class="bookmark-content-list">
              <div class="bookmark-title-list">${escapeHtml(child.title)}</div>
            </div>
          </a>
        `;
      } else if (child.title && child.title !== "Bookmarks Bar" && child.title !== "Other Bookmarks") {
        // Create folder section
        const folderBookmarks = countBookmarksInFolder(child);
        html += `
          <div class="folder-section">
            <div class="folder-header">
              <h2 class="folder-title">
                <i class="fas fa-folder"></i> ${escapeHtml(child.title)}
              </h2>
              <span class="folder-count">${folderBookmarks} bookmarks</span>
            </div>
            <div class="bookmark-grid">
              ${generateBookmarkSections(child)}
            </div>
            <div class="bookmark-list">
              ${generateBookmarkSections(child)}
            </div>
          </div>
        `;
      } else {
        // Process children without creating a folder section
        html += generateBookmarkSections(child);
      }
    }
  }
  
  return html;
}

function extractDomainFromUrl(url) {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url.split('/')[0];
  }
}

function countBookmarksInFolder(node) {
  let count = 0;
  if (node.children) {
    for (const child of node.children) {
      if (child.url) {
        count++;
      } else {
        count += countBookmarksInFolder(child);
      }
    }
  }
  return count;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// URL Validation Functions
let brokenUrls = [];
let allBookmarksForValidation = [];
let validationCancelled = false;
let currentValidationUrl = '';

async function validateAllUrls() {
  // Show selection modal first
  showUrlValidationSelectionModal();
}

async function startUrlValidation() {
  // Get validation scope
  const scope = document.querySelector('input[name="validationScope"]:checked').value;
  const folderId = scope === 'folder' ? document.getElementById('validationFolderSelect').value : null;
  
  // Show loading state
  const startBtn = document.getElementById('startValidation');
  const btnContent = startBtn.querySelector('.btn-content');
  const btnLoading = startBtn.querySelector('.btn-loading');
  
  btnContent.style.display = 'none';
  btnLoading.style.display = 'flex';
  startBtn.disabled = true;
  
  // Small delay for loading animation
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Hide selection modal
  hideUrlValidationSelectionModal();
  
  // Reset validation state
  validationCancelled = false;
  brokenUrls = [];
  
  // Show progress modal
  showUrlValidationModal();

  try {
    // Get bookmarks based on scope
    const bookmarkTree = await chrome.bookmarks.getTree();
    allBookmarksForValidation = [];
    
    if (scope === 'all') {
      collectAllBookmarksForValidation(bookmarkTree[0]);
    } else if (scope === 'folder' && folderId) {
      await collectBookmarksFromFolder(folderId);
    }
    
    let checkedCount = 0;
    const totalCount = allBookmarksForValidation.length;

    if (totalCount === 0) {
      hideUrlValidationModal();
      showNotification("No bookmarks found to validate.", "info", {
        title: "No Bookmarks",
        autoClose: 3000
      });
      return;
    }

    // Update initial progress
    const scopeText = scope === 'all' ? 'all URLs' : 'selected folder';
    updateValidationProgress(0, 0, totalCount, 0, `Starting validation of ${scopeText}...`);

    // Validate URLs one by one for better progress tracking
    for (let i = 0; i < allBookmarksForValidation.length; i++) {
      if (validationCancelled) {
        hideUrlValidationModal();
        showNotification("URL validation cancelled.", "info", {
          title: "Validation Cancelled",
          autoClose: 3000
        });
        return;
      }

      const bookmark = allBookmarksForValidation[i];
      currentValidationUrl = bookmark.url;
      
      // Update current URL being checked
      updateCurrentUrl(bookmark.title, bookmark.url);
      
      // Validate the URL
      await validateSingleUrl(bookmark);
      checkedCount++;
      
      // Update progress
      const progress = Math.round((checkedCount / totalCount) * 100);
      updateValidationProgress(progress, checkedCount, totalCount, brokenUrls.length, "Validating URLs...");
      
      // Small delay to allow UI updates
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // Hide progress modal
    hideUrlValidationModal();

    if (brokenUrls.length === 0) {
      showNotification("All URLs passed validation! No broken links found.", "success", {
        title: "URL Validation Complete",
        details: `Successfully validated ${totalCount} bookmarks.`,
        autoClose: 3000
      });
    } else {
      showBrokenUrlsModal();
    }
  } catch (error) {
    console.error("URL validation failed:", error);
    hideUrlValidationModal();
    showNotification("URL validation failed. Please try again.", "error", {
      title: "Validation Error",
      details: error.message
    });
  }
}

function showUrlValidationSelectionModal() {
  const modal = document.getElementById("urlValidationSelectionModal");
  modal.style.display = "flex";
  
  // Populate folder dropdown
  populateValidationFolderDropdown();
  
  // Reset to "all" option
  document.querySelector('input[name="validationScope"][value="all"]').checked = true;
  document.querySelector('.folder-selection').style.display = 'none';
  
  // Update card selection
  updateCardSelection();
  
  // Calculate and update summary
  updateValidationSummary();
  
  // Add click handlers for cards
  addCardClickHandlers();
}

function hideUrlValidationSelectionModal() {
  const modal = document.getElementById("urlValidationSelectionModal");
  modal.style.display = "none";
}

function handleValidationScopeChange() {
  const folderSelection = document.querySelector('.folder-selection');
  const folderRadio = document.querySelector('input[name="validationScope"][value="folder"]');
  
  if (folderRadio.checked) {
    folderSelection.style.display = 'block';
  } else {
    folderSelection.style.display = 'none';
  }
  
  // Update card selection
  updateCardSelection();
  
  // Update summary
  updateValidationSummary();
}

function addCardClickHandlers() {
  const cards = document.querySelectorAll('.selection-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const option = card.dataset.option;
      const radio = card.querySelector(`input[value="${option}"]`);
      radio.checked = true;
      handleValidationScopeChange();
    });
  });
}

function updateCardSelection() {
  const cards = document.querySelectorAll('.selection-card');
  const checkedRadio = document.querySelector('input[name="validationScope"]:checked');
  
  cards.forEach(card => {
    card.classList.remove('selected');
    const radio = card.querySelector('input[name="validationScope"]');
    if (radio === checkedRadio) {
      card.classList.add('selected');
    }
  });
}

async function updateValidationSummary() {
  const scope = document.querySelector('input[name="validationScope"]:checked').value;
  const scopeElement = document.getElementById('summaryScope');
  const timeElement = document.getElementById('summaryTime');
  const countElement = document.getElementById('summaryCount');
  
  // Update scope
  scopeElement.textContent = scope === 'all' ? 'All URLs' : 'Selected Folder';
  
  // Calculate bookmark count
  let bookmarkCount = 0;
  if (scope === 'all') {
    const bookmarkTree = await chrome.bookmarks.getTree();
    bookmarkCount = countAllBookmarks(bookmarkTree[0]);
  } else {
    const folderId = document.getElementById('validationFolderSelect').value;
    bookmarkCount = await countBookmarksInFolder(folderId);
  }
  
  // Update count
  countElement.textContent = `${bookmarkCount} bookmarks`;
  
  // Estimate time (roughly 2 seconds per bookmark)
  const estimatedSeconds = Math.max(5, bookmarkCount * 2);
  const minutes = Math.floor(estimatedSeconds / 60);
  const seconds = estimatedSeconds % 60;
  
  if (minutes > 0) {
    timeElement.textContent = `${minutes}m ${seconds}s`;
  } else {
    timeElement.textContent = `${seconds}s`;
  }
}

function countAllBookmarks(node) {
  let count = 0;
  if (node.children) {
    node.children.forEach(child => {
      if (child.url) {
        count++;
      } else {
        count += countAllBookmarks(child);
      }
    });
  }
  return count;
}

async function countBookmarksInFolder(folderId) {
  return new Promise((resolve) => {
    let count = 0;
    
    function countRecursive(id) {
      chrome.bookmarks.getChildren(id, (children) => {
        children.forEach(child => {
          if (child.url) {
            count++;
          } else if (child.children) {
            countRecursive(child.id);
          }
        });
        
        // If this is the root call, resolve
        if (id === folderId) {
          resolve(count);
        }
      });
    }
    
    countRecursive(folderId);
  });
}

function populateValidationFolderDropdown() {
  const dropdown = document.getElementById('validationFolderSelect');
  dropdown.innerHTML = '<option value="0">Bookmarks Bar</option>';
  
  chrome.bookmarks.getTree((tree) => {
    const root = tree[0].children;
    addFoldersToDropdown(root, dropdown, 0);
    
    // Add change handler for folder selection
    dropdown.addEventListener('change', updateFolderPreview);
    
    // Initial preview update
    updateFolderPreview();
  });
}

async function updateFolderPreview() {
  const folderId = document.getElementById('validationFolderSelect').value;
  const folderName = document.getElementById('validationFolderSelect').selectedOptions[0].text;
  const previewElement = document.getElementById('folderPreview');
  const previewName = previewElement.querySelector('.preview-name');
  const previewCount = previewElement.querySelector('.preview-count');
  
  // Update folder name
  previewName.textContent = folderName;
  
  // Count bookmarks in folder
  const bookmarkCount = await countBookmarksInFolder(folderId);
  previewCount.textContent = `${bookmarkCount} bookmarks`;
  
  // Update summary
  updateValidationSummary();
}

async function collectBookmarksFromFolder(folderId) {
  return new Promise((resolve) => {
    chrome.bookmarks.getChildren(folderId, async (children) => {
      const promises = [];
      
      for (const child of children) {
        if (child.url) {
          allBookmarksForValidation.push({
            id: child.id,
            title: child.title,
            url: child.url,
            parentId: child.parentId
          });
        } else if (child.children) {
          // Recursively collect from subfolders
          promises.push(collectBookmarksFromFolder(child.id));
        }
      }
      
      // Wait for all recursive calls to complete
      await Promise.all(promises);
      resolve();
    });
  });
}

function showUrlValidationModal() {
  const modal = document.getElementById("urlValidationModal");
  modal.style.display = "flex";
  
  // Reset progress
  updateValidationProgress(0, 0, 0, 0, "Preparing validation...");
  updateCurrentUrl("", "");
}

function hideUrlValidationModal() {
  const modal = document.getElementById("urlValidationModal");
  modal.style.display = "none";
}

// Info Modal Functions
function showInfoModal() {
  const modal = document.getElementById("infoModal");
  modal.style.display = "flex";
  
  // Populate system information
  populateSystemInfo();
  
  // Populate application stats
  populateAppStats();
}

function hideInfoModal() {
  document.getElementById("infoModal").style.display = "none";
}

async function populateSystemInfo() {
  try {
    // Get system information
    const platform = navigator.platform || "Unknown";
    const language = navigator.language || "Unknown";
    const screenWidth = screen.width || "Unknown";
    const screenHeight = screen.height || "Unknown";
    
    // Update DOM elements
    document.getElementById("platformInfo").textContent = platform;
    document.getElementById("languageInfo").textContent = language;
    document.getElementById("screenInfo").textContent = `${screenWidth} x ${screenHeight}`;
    
    // Set build date
    document.getElementById("buildDate").textContent = new Date().getFullYear().toString();
    
  } catch (error) {
    console.error("Error populating system info:", error);
  }
}

async function populateAppStats() {
  try {
    // Get bookmark tree
    const bookmarkTree = await chrome.bookmarks.getTree();
    
    // Count bookmarks and folders
    let totalBookmarks = 0;
    let totalFolders = 0;
    
    function countItems(node) {
      if (node.children) {
        for (const child of node.children) {
          if (child.url) {
            totalBookmarks++;
          } else {
            totalFolders++;
            countItems(child);
          }
        }
      }
    }
    
    countItems(bookmarkTree[0]);
    
    // Update stats
    document.getElementById("totalBookmarks").textContent = totalBookmarks;
    document.getElementById("totalFolders").textContent = totalFolders;
    document.getElementById("brokenLinks").textContent = brokenUrls ? brokenUrls.length : 0;
    
  } catch (error) {
    console.error("Error populating app stats:", error);
    document.getElementById("totalBookmarks").textContent = "Error";
    document.getElementById("totalFolders").textContent = "Error";
    document.getElementById("brokenLinks").textContent = "Error";
  }
}

function cancelUrlValidation() {
  validationCancelled = true;
}

function updateValidationProgress(progress, checkedCount, totalCount, brokenCount, status) {
  const statusElement = document.getElementById("validationStatus");
  const countElement = document.getElementById("validationCount");
  const brokenElement = document.getElementById("validationBroken");
  const progressFill = document.getElementById("validationProgressFill");
  const percentageElement = document.getElementById("validationPercentage");
  
  if (statusElement) statusElement.textContent = status;
  if (countElement) countElement.textContent = `${checkedCount} / ${totalCount} URLs checked`;
  if (brokenElement) brokenElement.textContent = `${brokenCount} broken URLs found`;
  if (progressFill) progressFill.style.width = `${progress}%`;
  if (percentageElement) percentageElement.textContent = `${progress}%`;
}

function updateCurrentUrl(title, url) {
  const currentUrlElement = document.getElementById("validationCurrentUrl");
  if (currentUrlElement) {
    if (title && url) {
      currentUrlElement.textContent = `Checking: ${title}\n${url}`;
    } else {
      currentUrlElement.textContent = "Preparing...";
    }
  }
}

function collectAllBookmarksForValidation(node) {
  if (node.children) {
    for (const child of node.children) {
      if (child.url) {
        allBookmarksForValidation.push({
          id: child.id,
          title: child.title,
          url: child.url,
          parentId: child.parentId
        });
      } else {
        collectAllBookmarksForValidation(child);
      }
    }
  }
}

async function validateSingleUrl(bookmark) {
  try {
    // First, validate URL format
    try {
      new URL(bookmark.url);
    } catch {
      brokenUrls.push({
        ...bookmark,
        error: 'Invalid URL format'
      });
      return false;
    }

    // For Chrome extensions, we'll use a more reliable approach
    // Check for common broken URL patterns and basic validation
    const url = new URL(bookmark.url);
    
    // Check for common issues
    if (url.protocol === 'javascript:' || url.protocol === 'data:' || url.protocol === 'file:') {
      brokenUrls.push({
        ...bookmark,
        error: 'Unsupported protocol'
      });
      return false;
    }

    // Check for localhost/private IPs (might be inaccessible)
    if (url.hostname === 'localhost' || url.hostname.startsWith('127.') || url.hostname.startsWith('192.168.') || url.hostname.startsWith('10.')) {
      brokenUrls.push({
        ...bookmark,
        error: 'Local/private network URL'
      });
      return false;
    }

    // For external URLs, we'll use a simple fetch with no-cors mode
    // This will work for most cases without CSP issues
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout for content check
      
      const response = await fetch(bookmark.url, {
        method: 'GET',
        mode: 'cors',
        signal: controller.signal,
        cache: 'no-cache'
      });
      
      clearTimeout(timeoutId);
      
      // Check if response is successful
      if (!response.ok) {
        brokenUrls.push({
          ...bookmark,
          error: `HTTP ${response.status}: ${response.statusText}`
        });
        return false;
      }
      
      // Check content for common error messages
      const text = await response.text();
      console.log('URL validation - checking content for:', bookmark.url);
      console.log('Content length:', text.length);
      console.log('Content preview:', text.substring(0, 200) + '...');
      const errorPatterns = [
        // Google Drive specific errors
        'sorry, the file you have requested has been deleted',
        'make sure that you have the correct url',
        'owner of the file hasn\'t deleted it',
        'get stuff done with google drive',
        'apps in google drive make it easy',
        'learn more at drive.google.com',
        
        // Common 404 and not found errors
        'file not found',
        '404 not found',
        'page not found',
        'the requested resource was not found',
        'this page does not exist',
        'resource not found',
        'document not found',
        'item not found',
        'content not found',
        'link not found',
        'url not found',
        'path not found',
        'directory not found',
        'folder not found',
        
        // Access and permission errors
        'access denied',
        'forbidden',
        'unauthorized',
        'permission denied',
        'you don\'t have permission',
        'access restricted',
        'private content',
        'login required',
        'authentication required',
        
        // Server errors
        'server error',
        'internal server error',
        'service unavailable',
        'temporarily unavailable',
        'under maintenance',
        'server is down',
        'service temporarily unavailable',
        'maintenance mode',
        
        // Account and content errors
        'account suspended',
        'account deleted',
        'account disabled',
        'content removed',
        'content deleted',
        'content unavailable',
        'video unavailable',
        'this video is not available',
        'channel deleted',
        'user not found',
        'profile not found',
        'page has been removed',
        'content has been removed',
        'this content is no longer available',
        'content is not available',
        'link is broken',
        'broken link',
        'invalid link',
        'expired link',
        'link has expired',
        
        // Additional common error patterns
        'error 404',
        'error 403',
        'error 500',
        'not available',
        'unavailable',
        'does not exist',
        'cannot be found',
        'no longer exists',
        'has been moved',
        'has been deleted',
        'was deleted',
        'has expired',
        'expired',
        'invalid',
        'broken',
        'unreachable'
      ];
      
      const lowerText = text.toLowerCase();
      
      // Check for error patterns
      for (const pattern of errorPatterns) {
        if (lowerText.includes(pattern)) {
          console.log('Error pattern found:', pattern, 'in URL:', bookmark.url);
          brokenUrls.push({
            ...bookmark,
            error: `Page contains error message: "${pattern}"`
          });
          return false;
        }
      }
      
      // Additional checks for common error indicators
      // Check for very short content (likely error pages)
      if (text.length < 200 && (
        lowerText.includes('error') || 
        lowerText.includes('not found') || 
        lowerText.includes('unavailable') ||
        lowerText.includes('deleted') ||
        lowerText.includes('removed')
      )) {
        brokenUrls.push({
          ...bookmark,
          error: 'Page appears to be an error page (short content with error keywords)'
        });
        return false;
      }
      
      // Check for common error page titles
      const titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleMatch) {
        const title = titleMatch[1].toLowerCase();
        const errorTitlePatterns = [
          'error',
          'not found',
          'page not found',
          'file not found',
          '404',
          '403',
          '500',
          'unavailable',
          'deleted',
          'removed',
          'expired',
          'broken',
          'invalid'
        ];
        
        for (const pattern of errorTitlePatterns) {
          if (title.includes(pattern)) {
            brokenUrls.push({
              ...bookmark,
              error: `Page title indicates error: "${titleMatch[1]}"`
            });
            return false;
          }
        }
      }
      
      // If we get here without error, the URL is accessible and content looks valid
      return true;
    } catch (fetchError) {
      // If CORS blocks the request, try with no-cors mode for basic connectivity check
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        const response = await fetch(bookmark.url, {
          method: 'HEAD',
          mode: 'no-cors',
          signal: controller.signal,
          cache: 'no-cache'
        });
        
        clearTimeout(timeoutId);
        
        // With no-cors, we can't read the response, but if no error occurred,
        // the URL is at least reachable
        return true;
      } catch (noCorsError) {
        // If both CORS and no-cors fail, the URL is likely broken
        brokenUrls.push({
          ...bookmark,
          error: 'Network error or site unreachable'
        });
        return false;
      }
    }
  } catch (error) {
    // URL is broken or inaccessible
    brokenUrls.push({
      ...bookmark,
      error: getErrorMessage(error)
    });
    return false;
  }
}

function getErrorMessage(error) {
  if (error.name === 'AbortError') {
    return 'Request timeout (3s)';
  } else if (error.message.includes('CORS')) {
    return 'CORS policy blocked';
  } else if (error.message.includes('Failed to fetch')) {
    return 'Network error or site unreachable';
  } else if (error.message.includes('TypeError')) {
    return 'Invalid URL or network error';
  } else {
    return 'Connection failed';
  }
}

function showBrokenUrlsModal() {
  const modal = document.getElementById("brokenUrlsModal");
  const title = document.getElementById("brokenUrlsTitle");
  const list = document.getElementById("brokenUrlsList");
  
  title.textContent = `Potentially Broken URLs Found (${brokenUrls.length})`;
  list.innerHTML = '';
  
  // Add informational note
  const infoNote = document.createElement('div');
  infoNote.className = 'broken-url-info';
  infoNote.innerHTML = `
    <div style="background: #e3f2fd; border: 1px solid #2196f3; border-radius: 8px; padding: 12px; margin-bottom: 16px; font-size: 14px; color: #1976d2;">
      <i class="fas fa-info-circle" style="margin-right: 8px;"></i>
      <strong>Note:</strong> Some URLs may appear as "broken" due to browser security policies (CORS) or network restrictions. 
      These URLs might still be accessible when opened directly in a browser.
    </div>
  `;
  list.appendChild(infoNote);
  
  brokenUrls.forEach((bookmark, index) => {
    const item = document.createElement('div');
    item.className = 'broken-url-item';
    item.innerHTML = `
      <input type="checkbox" class="broken-url-checkbox" data-index="${index}">
      <div class="broken-url-content">
        <div class="broken-url-title">${escapeHtml(bookmark.title)}</div>
        <div class="broken-url-url">${escapeHtml(bookmark.url)}</div>
        <div class="broken-url-error">Error: ${escapeHtml(bookmark.error)}</div>
      </div>
      <div class="broken-url-actions">
        <button class="broken-url-open" data-url="${escapeHtml(bookmark.url)}" title="Open URL in new tab">
          <i class="fas fa-external-link-alt"></i> Open
        </button>
        <button class="broken-url-edit" data-id="${bookmark.id}">
          <i class="fas fa-edit"></i> Edit
        </button>
        <button class="broken-url-delete" data-id="${bookmark.id}">
          <i class="fas fa-trash"></i> Delete
        </button>
      </div>
    `;
    
    // Add event listeners
    const checkbox = item.querySelector('.broken-url-checkbox');
    const openBtn = item.querySelector('.broken-url-open');
    const editBtn = item.querySelector('.broken-url-edit');
    const deleteBtn = item.querySelector('.broken-url-delete');
    
    checkbox.addEventListener('change', () => {
      item.classList.toggle('selected', checkbox.checked);
    });
    
    openBtn.addEventListener('click', () => {
      const url = openBtn.dataset.url;
      chrome.tabs.create({ url: url });
    });
    
    editBtn.addEventListener('click', () => editBrokenUrl(bookmark.id));
    deleteBtn.addEventListener('click', () => deleteBrokenUrl(bookmark.id));
    
    list.appendChild(item);
  });
  
  modal.style.display = 'flex';
}

function hideBrokenUrlsModal() {
  document.getElementById("brokenUrlsModal").style.display = 'none';
}

function selectAllBrokenUrls() {
  const checkboxes = document.querySelectorAll('.broken-url-checkbox');
  const allChecked = Array.from(checkboxes).every(cb => cb.checked);
  
  checkboxes.forEach(checkbox => {
    checkbox.checked = !allChecked;
    checkbox.dispatchEvent(new Event('change'));
  });
  
  const button = document.getElementById("selectAllBroken");
  button.innerHTML = allChecked ? 
    '<i class="fas fa-check-square"></i> Select All' : 
    '<i class="fas fa-square"></i> Deselect All';
}

function deleteSelectedBrokenUrls() {
  const selectedCheckboxes = document.querySelectorAll('.broken-url-checkbox:checked');
  
  if (selectedCheckboxes.length === 0) {
    showNotification("Please select bookmarks to delete.", "info", {
      title: "No Selection",
      autoClose: 3000
    });
    return;
  }
  
  const selectedIds = Array.from(selectedCheckboxes).map(cb => {
    const index = parseInt(cb.dataset.index);
    return brokenUrls[index].id;
  });
  
  showNotification(
    `Delete ${selectedIds.length} selected broken bookmark(s)?`,
    "error",
    {
      title: "Confirm Deletion",
      details: "This action cannot be undone.",
      autoClose: 0,
      preventBackdropClose: true,
      hideDefaultOk: true,
      actions: [
        {
          text: "Cancel",
          icon: "times",
          type: "secondary",
          handler: () => {}
        },
        {
          text: "Delete",
          icon: "trash",
          type: "danger",
          handler: () => performBulkDelete(selectedIds)
        }
      ]
    }
  );
}

async function performBulkDelete(bookmarkIds) {
  try {
    let deletedCount = 0;
    
    for (const id of bookmarkIds) {
      try {
        await chrome.bookmarks.remove(id);
        deletedCount++;
      } catch (error) {
        console.error(`Failed to delete bookmark ${id}:`, error);
      }
    }
    
    // Refresh the broken URLs list
    brokenUrls = brokenUrls.filter(bookmark => !bookmarkIds.includes(bookmark.id));
    
    if (brokenUrls.length === 0) {
      hideBrokenUrlsModal();
      showNotification("All selected broken bookmarks have been deleted.", "success", {
        title: "Deletion Complete",
        autoClose: 3000
      });
    } else {
      showBrokenUrlsModal(); // Refresh the modal
      showNotification(`${deletedCount} broken bookmark(s) deleted successfully.`, "success", {
        title: "Deletion Complete",
        autoClose: 3000
      });
    }
    
    // Refresh the main bookmark view
    loadFolders();
    loadBookmarks(currentFolderId);
    
  } catch (error) {
    console.error("Bulk delete failed:", error);
    showNotification("Failed to delete some bookmarks. Please try again.", "error", {
      title: "Deletion Error",
      details: error.message
    });
  }
}

function editBrokenUrl(bookmarkId) {
  // Find the bookmark in the broken URLs list
  const bookmark = brokenUrls.find(b => b.id === bookmarkId);
  if (!bookmark) return;
  
  // Pre-fill the edit modal with the bookmark data
  document.getElementById("bookmarkTitle").value = bookmark.title;
  document.getElementById("bookmarkUrl").value = bookmark.url;
  document.getElementById("bookmarkFolder").value = bookmark.parentId;
  
  // Store the bookmark ID for updating
  document.getElementById("bookmarkModal").dataset.editingId = bookmarkId;
  document.getElementById("modalTitle").textContent = "Edit Bookmark";
  document.getElementById("saveBookmark").textContent = "Update";
  
  // Hide broken URLs modal and show edit modal
  hideBrokenUrlsModal();
  showBookmarkModal();
}

function deleteBrokenUrl(bookmarkId) {
  const bookmark = brokenUrls.find(b => b.id === bookmarkId);
  if (!bookmark) return;
  
  showNotification(
    `Delete bookmark "${bookmark.title}"?`,
    "error",
    {
      title: "Confirm Deletion",
      details: "This action cannot be undone.",
      autoClose: 0,
      preventBackdropClose: true,
      hideDefaultOk: true,
      actions: [
        {
          text: "Cancel",
          icon: "times",
          type: "secondary",
          handler: () => {}
        },
        {
          text: "Delete",
          icon: "trash",
          type: "danger",
          handler: () => performSingleDelete(bookmarkId)
        }
      ]
    }
  );
}

async function performSingleDelete(bookmarkId) {
  try {
    await chrome.bookmarks.remove(bookmarkId);
    
    // Remove from broken URLs list
    brokenUrls = brokenUrls.filter(bookmark => bookmark.id !== bookmarkId);
    
    if (brokenUrls.length === 0) {
      hideBrokenUrlsModal();
      showNotification("Broken bookmark deleted successfully.", "success", {
        title: "Deletion Complete",
        autoClose: 3000
      });
    } else {
      showBrokenUrlsModal(); // Refresh the modal
      showNotification("Broken bookmark deleted successfully.", "success", {
        title: "Deletion Complete",
        autoClose: 3000
      });
    }
    
    // Refresh the main bookmark view
    loadFolders();
    loadBookmarks(currentFolderId);
    
  } catch (error) {
    console.error("Delete failed:", error);
    showNotification("Failed to delete bookmark. Please try again.", "error", {
      title: "Deletion Error",
      details: error.message
    });
  }
}