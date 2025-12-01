/**
 * Chrome Extension Content Script
 * Wraps AutoCompleteEngine with Chrome extension-specific functionality
 */

(function() {
  'use strict';

  // Mark that extension is loaded (for test page detection)
  window.__autocompleteExtensionLoaded = true;

  // Create autocomplete instance with the loaded dictionary
  const autocomplete = new AutoCompleteEngine({
    dictionary: typeof DICTIONARY !== 'undefined' ? DICTIONARY : [],
    minPrefixLength: 3,
    maxSuggestions: 3,
    debounceDelay: 50
  });

  // Initialize
  autocomplete.init();

  // Load enabled state from Chrome storage
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.sync.get(['enabled'], (result) => {
      autocomplete.setEnabled(result.enabled !== false);
    });

    // Listen for enable/disable messages from popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === 'setEnabled') {
        autocomplete.setEnabled(message.enabled);
      }
    });
  }

  console.log('[AutoComplete] Chrome extension content script loaded');
})();
