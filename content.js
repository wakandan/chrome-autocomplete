// Auto Complete Extension - Content Script
// Provides inline ghost text suggestions for text fields

(function() {
  'use strict';

  console.log('[AutoComplete] Content script loaded');
  console.log('[AutoComplete] Dictionary has', typeof DICTIONARY !== 'undefined' ? DICTIONARY.length : 0, 'words');

  // State
  let currentSuggestion = null;
  let activeElement = null;
  let ghostOverlay = null;
  let isEnabled = true;

  // Configuration
  const MIN_PREFIX_LENGTH = 3;
  const DEBOUNCE_DELAY = 50;

  // Initialize on load
  init();

  function init() {
    // Check if extension is enabled
    chrome.storage.sync.get(['enabled'], (result) => {
      isEnabled = result.enabled !== false; // Default to enabled
    });

    // Listen for enable/disable messages from popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === 'setEnabled') {
        isEnabled = message.enabled;
        if (!isEnabled) {
          hideSuggestion();
        }
      }
    });

    // Create ghost overlay element
    createGhostOverlay();

    // Set up event listeners
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', handleFocusOut, true);
    document.addEventListener('input', debounce(handleInput, DEBOUNCE_DELAY), true);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('scroll', hideSuggestion, true);
    window.addEventListener('resize', hideSuggestion);
  }

  function createGhostOverlay() {
    ghostOverlay = document.createElement('div');
    ghostOverlay.id = 'autocomplete-ghost-overlay';
    ghostOverlay.style.cssText = `
      position: absolute;
      pointer-events: none;
      z-index: 2147483647;
      display: none;
      white-space: pre;
      overflow: hidden;
    `;
    document.body.appendChild(ghostOverlay);
  }

  function handleFocusIn(e) {
    if (isTextInput(e.target)) {
      activeElement = e.target;
    }
  }

  function handleFocusOut(e) {
    // Small delay to allow Tab key handling before hiding
    setTimeout(() => {
      if (document.activeElement !== activeElement) {
        hideSuggestion();
        activeElement = null;
      }
    }, 100);
  }

  function handleInput(e) {
    if (!isEnabled || !isTextInput(e.target)) return;

    activeElement = e.target;
    const { word, wordStart, wordEnd } = getCurrentWord(e.target);

    console.log('[AutoComplete] Input detected, word:', word, 'length:', word.length);

    if (word.length >= MIN_PREFIX_LENGTH) {
      const suggestion = findSuggestion(word);
      console.log('[AutoComplete] Suggestion for "' + word + '":', suggestion);
      if (suggestion && suggestion.toLowerCase() !== word.toLowerCase()) {
        showSuggestion(e.target, suggestion, word, wordStart, wordEnd);
      } else {
        hideSuggestion();
      }
    } else {
      hideSuggestion();
    }
  }

  function handleKeyDown(e) {
    if (!currentSuggestion || !activeElement) return;

    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      acceptSuggestion();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      hideSuggestion();
    }
  }

  function isTextInput(element) {
    if (!element) return false;

    const tagName = element.tagName.toLowerCase();
    
    // Standard input types that accept text
    if (tagName === 'input') {
      const type = (element.type || 'text').toLowerCase();
      const textTypes = ['text', 'search', 'email', 'url', 'tel', 'password'];
      return textTypes.includes(type) && !element.readOnly && !element.disabled;
    }

    // Textarea
    if (tagName === 'textarea') {
      return !element.readOnly && !element.disabled;
    }

    // Contenteditable
    if (element.isContentEditable) {
      return true;
    }

    return false;
  }

  function getCurrentWord(element) {
    let text, cursorPos;

    if (element.isContentEditable) {
      const selection = window.getSelection();
      if (!selection.rangeCount) return { word: '', wordStart: 0, wordEnd: 0 };
      
      const range = selection.getRangeAt(0);
      const preCaretRange = range.cloneRange();
      preCaretRange.selectNodeContents(element);
      preCaretRange.setEnd(range.endContainer, range.endOffset);
      text = preCaretRange.toString();
      cursorPos = text.length;
    } else {
      text = element.value.substring(0, element.selectionEnd);
      cursorPos = element.selectionEnd;
    }

    // Find the start of the current word (after last space or punctuation)
    let wordStart = cursorPos;
    while (wordStart > 0 && /[a-zA-Z]/.test(text[wordStart - 1])) {
      wordStart--;
    }

    const word = text.substring(wordStart, cursorPos);
    return { word, wordStart, wordEnd: cursorPos };
  }

  function findSuggestion(prefix) {
    const lowerPrefix = prefix.toLowerCase();
    
    // Find first word that starts with the prefix
    for (const word of DICTIONARY) {
      if (word.toLowerCase().startsWith(lowerPrefix) && word.length > prefix.length) {
        // Preserve the case of the typed prefix
        return prefix + word.substring(prefix.length);
      }
    }
    return null;
  }

  function showSuggestion(element, suggestion, typedWord, wordStart, wordEnd) {
    currentSuggestion = {
      fullWord: suggestion,
      typedWord: typedWord,
      wordStart: wordStart,
      wordEnd: wordEnd,
      element: element
    };

    const remainingText = suggestion.substring(typedWord.length);
    
    // Get position to show ghost text
    const position = getCaretPosition(element);
    
    if (!position) {
      hideSuggestion();
      return;
    }

    // Get computed styles from the input
    const styles = window.getComputedStyle(element);
    const lineHeight = styles.lineHeight === 'normal' 
      ? parseFloat(styles.fontSize) * 1.2 
      : parseFloat(styles.lineHeight);
    
    // Calculate vertical center of the input text
    const elementRect = element.getBoundingClientRect();
    const inputHeight = elementRect.height;
    const paddingTop = parseFloat(styles.paddingTop) || 0;
    const paddingBottom = parseFloat(styles.paddingBottom) || 0;
    const borderTop = parseFloat(styles.borderTopWidth) || 0;
    const contentHeight = inputHeight - paddingTop - paddingBottom - borderTop * 2;
    
    ghostOverlay.textContent = remainingText;
    ghostOverlay.style.display = 'block';
    ghostOverlay.style.left = `${position.left}px`;
    ghostOverlay.style.top = `${position.top}px`;
    ghostOverlay.style.height = `${contentHeight}px`;
    ghostOverlay.style.lineHeight = `${contentHeight}px`;
    ghostOverlay.style.fontFamily = styles.fontFamily;
    ghostOverlay.style.fontSize = styles.fontSize;
    ghostOverlay.style.fontWeight = styles.fontWeight;
    ghostOverlay.style.letterSpacing = styles.letterSpacing;
  }

  function hideSuggestion() {
    currentSuggestion = null;
    if (ghostOverlay) {
      ghostOverlay.style.display = 'none';
      ghostOverlay.textContent = '';
    }
  }

  function acceptSuggestion() {
    if (!currentSuggestion || !activeElement) return;

    const { fullWord, wordStart, wordEnd, element } = currentSuggestion;

    if (element.isContentEditable) {
      // For contenteditable, use execCommand
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        
        // Select the current word
        range.setStart(range.startContainer, range.startOffset - currentSuggestion.typedWord.length);
        range.deleteContents();
        
        // Insert the full word
        const textNode = document.createTextNode(fullWord + ' ');
        range.insertNode(textNode);
        
        // Move cursor to end
        range.setStartAfter(textNode);
        range.setEndAfter(textNode);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } else {
      // For input/textarea
      const beforeWord = element.value.substring(0, wordStart);
      const afterWord = element.value.substring(wordEnd);
      element.value = beforeWord + fullWord + ' ' + afterWord;
      
      // Position cursor after the inserted word
      const newCursorPos = wordStart + fullWord.length + 1;
      element.setSelectionRange(newCursorPos, newCursorPos);
      
      // Trigger input event for frameworks that listen to it
      element.dispatchEvent(new Event('input', { bubbles: true }));
    }

    hideSuggestion();
  }

  function getCaretPosition(element) {
    if (element.isContentEditable) {
      const selection = window.getSelection();
      if (!selection.rangeCount) return null;

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      return {
        left: rect.right + window.scrollX,
        top: rect.top + window.scrollY
      };
    } else {
      // For input/textarea, create a mirror to measure text width
      const styles = window.getComputedStyle(element);
      const elementRect = element.getBoundingClientRect();
      
      // Create a hidden span to measure text width
      const measure = document.createElement('span');
      measure.style.cssText = `
        position: absolute;
        visibility: hidden;
        white-space: pre;
        font-family: ${styles.fontFamily};
        font-size: ${styles.fontSize};
        font-weight: ${styles.fontWeight};
        font-style: ${styles.fontStyle};
        letter-spacing: ${styles.letterSpacing};
        text-transform: ${styles.textTransform};
      `;
      
      const textBeforeCursor = element.value.substring(0, element.selectionEnd);
      measure.textContent = textBeforeCursor;
      document.body.appendChild(measure);
      
      const textWidth = measure.offsetWidth;
      document.body.removeChild(measure);
      
      // Calculate position
      const paddingLeft = parseFloat(styles.paddingLeft) || 0;
      const paddingTop = parseFloat(styles.paddingTop) || 0;
      const borderLeft = parseFloat(styles.borderLeftWidth) || 0;
      const borderTop = parseFloat(styles.borderTopWidth) || 0;
      
      // Account for scroll within the input
      const scrollLeft = element.scrollLeft || 0;
      
      let left = elementRect.left + borderLeft + paddingLeft + textWidth - scrollLeft + window.scrollX;
      let top = elementRect.top + borderTop + paddingTop + window.scrollY;

      return { left, top };
    }
  }

  function createMirrorElement(element) {
    const mirror = document.createElement('div');
    const styles = window.getComputedStyle(element);

    // Copy relevant styles
    const stylesToCopy = [
      'fontFamily', 'fontSize', 'fontWeight', 'fontStyle',
      'letterSpacing', 'wordSpacing', 'textTransform',
      'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
      'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
      'boxSizing', 'lineHeight', 'textIndent', 'whiteSpace', 'wordWrap'
    ];

    mirror.style.cssText = `
      position: absolute;
      visibility: hidden;
      white-space: pre-wrap;
      word-wrap: break-word;
    `;

    stylesToCopy.forEach(prop => {
      mirror.style[prop] = styles[prop];
    });

    // Match dimensions for proper wrapping
    if (element.tagName.toLowerCase() === 'textarea') {
      mirror.style.width = styles.width;
    } else {
      mirror.style.whiteSpace = 'pre';
    }

    return mirror;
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
})();

