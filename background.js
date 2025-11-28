// Auto Complete Extension - Background Service Worker

// Initialize default settings on install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Set default enabled state
    chrome.storage.sync.set({ enabled: true });
    
    console.log('Auto Complete extension installed');
  }
});

// Handle messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'getEnabled') {
    chrome.storage.sync.get(['enabled'], (result) => {
      sendResponse({ enabled: result.enabled !== false });
    });
    return true; // Keep channel open for async response
  }
});

