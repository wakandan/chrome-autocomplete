// Auto Complete Extension - Popup Script

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('enableToggle');
  const status = document.getElementById('status');

  // Load current state
  chrome.storage.sync.get(['enabled'], (result) => {
    const isEnabled = result.enabled !== false; // Default to true
    toggle.checked = isEnabled;
    updateStatus(isEnabled);
  });

  // Handle toggle change
  toggle.addEventListener('change', () => {
    const isEnabled = toggle.checked;
    
    // Save state
    chrome.storage.sync.set({ enabled: isEnabled });
    
    // Update UI
    updateStatus(isEnabled);
    
    // Notify all tabs
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          type: 'setEnabled',
          enabled: isEnabled
        }).catch(() => {
          // Ignore errors for tabs where content script isn't loaded
        });
      });
    });
  });

  function updateStatus(isEnabled) {
    if (isEnabled) {
      status.textContent = 'Extension is active';
      status.className = 'status enabled';
    } else {
      status.textContent = 'Extension is disabled';
      status.className = 'status disabled';
    }
  }
});

