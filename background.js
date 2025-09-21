// Background script for Bookmark Manager Extension
chrome.action.onClicked.addListener((tab) => {
  // Open the extension dashboard in a new tab
  chrome.tabs.create({
    url: chrome.runtime.getURL('dashboard.html'),
    active: true
  });
});
