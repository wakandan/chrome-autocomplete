/**
 * AutoComplete Core Library
 * A standalone autocomplete library that can be used in any web context
 */

class AutoCompleteEngine {
  constructor(options = {}) {
    this.dictionary = options.dictionary || [];
    this.minPrefixLength = options.minPrefixLength || 3;
    this.maxSuggestions = options.maxSuggestions || 3;
    this.debounceDelay = options.debounceDelay || 50;
    this.enabled = true;
    
    // State
    this.currentSuggestions = null;
    this.activeElement = null;
    this.suggestionOverlay = null;
    this.debouncedHandleInput = this._debounce(this._handleInput.bind(this), this.debounceDelay);
    
    // Prefix index for fast lookups
    this.prefixIndex = null;
    this._buildPrefixIndex();
    
    // Flag to prevent re-triggering during acceptance
    this._isAccepting = false;
    
    // Callbacks
    this.onSuggestionAccepted = options.onSuggestionAccepted || null;
    
    console.log('[AutoComplete] Engine initialized with', this.dictionary.length, 'words');
  }

  /**
   * Initialize the autocomplete on the document
   */
  init() {
    this._createSuggestionOverlay();
    this._setupEventListeners();
    console.log('[AutoComplete] Event listeners attached');
  }

  /**
   * Set the dictionary
   */
  setDictionary(words) {
    this.dictionary = words;
    this._buildPrefixIndex();
    console.log('[AutoComplete] Dictionary updated with', words.length, 'words');
  }

  /**
   * Build prefix index for fast lookups
   * Groups words by their first 2-3 characters
   */
  _buildPrefixIndex() {
    this.prefixIndex = new Map();
    
    for (let i = 0; i < this.dictionary.length; i++) {
      const word = this.dictionary[i].toLowerCase();
      
      // Index by 2-char and 3-char prefixes
      for (let len = 2; len <= Math.min(3, word.length); len++) {
        const prefix = word.substring(0, len);
        if (!this.prefixIndex.has(prefix)) {
          this.prefixIndex.set(prefix, []);
        }
        this.prefixIndex.get(prefix).push(i);
      }
    }
    
    console.log('[AutoComplete] Built prefix index with', this.prefixIndex.size, 'prefixes');
  }

  /**
   * Enable/disable the autocomplete
   */
  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.hideSuggestions();
    }
  }

  /**
   * Destroy the autocomplete instance
   */
  destroy() {
    document.removeEventListener('focusin', this._boundHandleFocusIn, true);
    document.removeEventListener('focusout', this._boundHandleFocusOut, true);
    document.removeEventListener('input', this._boundHandleInputEvent, true);
    document.removeEventListener('keydown', this._boundHandleKeyDown, true);
    document.removeEventListener('scroll', this._boundHideSuggestions, true);
    window.removeEventListener('resize', this._boundHideSuggestions);
    
    if (this.suggestionOverlay && this.suggestionOverlay.parentNode) {
      this.suggestionOverlay.parentNode.removeChild(this.suggestionOverlay);
    }
  }

  // ============ Private Methods ============

  _createSuggestionOverlay() {
    this.suggestionOverlay = document.createElement('div');
    this.suggestionOverlay.id = 'autocomplete-suggestion-overlay';
    this.suggestionOverlay.style.cssText = `
      position: absolute;
      pointer-events: none;
      z-index: 2147483647;
      display: none;
      flex-direction: row;
      gap: 12px;
      align-items: center;
      white-space: nowrap;
    `;
    document.body.appendChild(this.suggestionOverlay);
  }

  _setupEventListeners() {
    // Store bound functions for cleanup
    this._boundHandleFocusIn = this._handleFocusIn.bind(this);
    this._boundHandleFocusOut = this._handleFocusOut.bind(this);
    this._boundHandleInputEvent = (e) => this.debouncedHandleInput(e);
    this._boundHandleKeyDown = this._handleKeyDown.bind(this);
    this._boundHideSuggestions = this.hideSuggestions.bind(this);

    document.addEventListener('focusin', this._boundHandleFocusIn, true);
    document.addEventListener('focusout', this._boundHandleFocusOut, true);
    document.addEventListener('input', this._boundHandleInputEvent, true);
    document.addEventListener('keydown', this._boundHandleKeyDown, true);
    document.addEventListener('scroll', this._boundHideSuggestions, true);
    window.addEventListener('resize', this._boundHideSuggestions);
  }

  _handleFocusIn(e) {
    if (this._isTextInput(e.target)) {
      this.activeElement = e.target;
    }
  }

  _handleFocusOut(e) {
    setTimeout(() => {
      if (document.activeElement !== this.activeElement) {
        this.hideSuggestions();
        this.activeElement = null;
      }
    }, 100);
  }

  _handleInput(e) {
    if (!this.enabled || !this._isTextInput(e.target)) return;
    
    // Skip if we're in the middle of accepting a suggestion
    if (this._isAccepting) return;

    this.activeElement = e.target;
    const { word, wordStart, wordEnd } = this._getCurrentWord(e.target);

    if (word.length >= this.minPrefixLength) {
      const suggestions = this._findSuggestions(word, this.maxSuggestions);
      if (suggestions.length > 0) {
        this._showSuggestions(e.target, suggestions, word, wordStart, wordEnd);
      } else {
        this.hideSuggestions();
      }
    } else {
      this.hideSuggestions();
    }
  }

  _handleKeyDown(e) {
    if (!this.currentSuggestions || !this.activeElement) return;

    const { suggestions } = this.currentSuggestions;

    // Tab or 1 = first suggestion
    if ((e.key === 'Tab' && !e.shiftKey) || e.key === '1') {
      if (suggestions.length >= 1) {
        e.preventDefault();
        e.stopPropagation();
        this.acceptSuggestion(0);
      }
    }
    // 2 = second suggestion
    else if (e.key === '2') {
      if (suggestions.length >= 2) {
        e.preventDefault();
        e.stopPropagation();
        this.acceptSuggestion(1);
      }
    }
    // 3 = third suggestion
    else if (e.key === '3') {
      if (suggestions.length >= 3) {
        e.preventDefault();
        e.stopPropagation();
        this.acceptSuggestion(2);
      }
    }
    // Escape = dismiss
    else if (e.key === 'Escape') {
      e.preventDefault();
      this.hideSuggestions();
    }
  }

  _isTextInput(element) {
    if (!element) return false;

    const tagName = element.tagName.toLowerCase();
    
    if (tagName === 'input') {
      const type = (element.type || 'text').toLowerCase();
      const textTypes = ['text', 'search', 'email', 'url', 'tel', 'password'];
      return textTypes.includes(type) && !element.readOnly && !element.disabled;
    }

    if (tagName === 'textarea') {
      return !element.readOnly && !element.disabled;
    }

    if (element.isContentEditable) {
      return true;
    }

    return false;
  }

  _getCurrentWord(element) {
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

    let wordStart = cursorPos;
    while (wordStart > 0 && /[a-zA-Z]/.test(text[wordStart - 1])) {
      wordStart--;
    }

    const word = text.substring(wordStart, cursorPos);
    return { word, wordStart, wordEnd: cursorPos };
  }

  _findSuggestions(prefix, maxCount) {
    const lowerPrefix = prefix.toLowerCase();
    const results = [];
    
    // Use prefix index for fast lookups
    // Try 3-char prefix first, fall back to 2-char
    const indexKey = lowerPrefix.substring(0, Math.min(3, lowerPrefix.length));
    const candidates = this.prefixIndex.get(indexKey) || [];
    
    // Candidates are already in frequency order (dictionary is sorted by frequency)
    for (const idx of candidates) {
      if (results.length >= maxCount) break;
      
      const word = this.dictionary[idx];
      if (word.toLowerCase().startsWith(lowerPrefix) && word.length > prefix.length) {
        // Preserve the case of the typed prefix
        results.push(prefix + word.substring(prefix.length));
      }
    }
    
    return results;
  }

  _showSuggestions(element, suggestions, typedWord, wordStart, wordEnd) {
    this.currentSuggestions = {
      suggestions,
      typedWord,
      wordStart,
      wordEnd,
      element
    };

    const position = this._getCaretPosition(element);
    
    if (!position) {
      this.hideSuggestions();
      return;
    }

    const styles = window.getComputedStyle(element);
    const elementRect = element.getBoundingClientRect();
    const inputHeight = elementRect.height;
    const paddingTop = parseFloat(styles.paddingTop) || 0;
    const paddingBottom = parseFloat(styles.paddingBottom) || 0;
    const borderTop = parseFloat(styles.borderTopWidth) || 0;
    const contentHeight = inputHeight - paddingTop - paddingBottom - borderTop * 2;

    // Build suggestion HTML
    this.suggestionOverlay.innerHTML = '';
    
    suggestions.forEach((suggestion, index) => {
      const item = document.createElement('span');
      item.className = 'autocomplete-suggestion-item';
      
      const keyHint = document.createElement('span');
      keyHint.className = 'autocomplete-key-hint';
      keyHint.textContent = index === 0 ? 'Tab' : String(index + 1);
      
      const textSpan = document.createElement('span');
      textSpan.className = 'autocomplete-suggestion-text';
      textSpan.textContent = suggestion;
      
      item.appendChild(keyHint);
      item.appendChild(textSpan);
      this.suggestionOverlay.appendChild(item);
    });

    this.suggestionOverlay.style.display = 'flex';
    this.suggestionOverlay.style.left = `${position.left}px`;
    this.suggestionOverlay.style.top = `${position.top}px`;
    this.suggestionOverlay.style.height = `${contentHeight}px`;
    this.suggestionOverlay.style.fontFamily = styles.fontFamily;
    this.suggestionOverlay.style.fontSize = styles.fontSize;
    this.suggestionOverlay.style.fontWeight = styles.fontWeight;
    this.suggestionOverlay.style.letterSpacing = styles.letterSpacing;
  }

  hideSuggestions() {
    this.currentSuggestions = null;
    if (this.suggestionOverlay) {
      this.suggestionOverlay.style.display = 'none';
      this.suggestionOverlay.innerHTML = '';
    }
  }

  acceptSuggestion(index) {
    // Guard against double-acceptance
    if (this._isAccepting) return;
    
    if (!this.currentSuggestions || !this.activeElement) return;

    const { suggestions, element } = this.currentSuggestions;
    const fullWord = suggestions[index];

    if (!fullWord) return;

    // Set flag and clear suggestions IMMEDIATELY to prevent double-acceptance
    this._isAccepting = true;
    const savedSuggestions = this.currentSuggestions;
    this.currentSuggestions = null; // Clear immediately!
    
    // Hide the overlay
    if (this.suggestionOverlay) {
      this.suggestionOverlay.style.display = 'none';
      this.suggestionOverlay.innerHTML = '';
    }

    // Get FRESH word positions at the time of acceptance
    const { word: currentWord, wordStart, wordEnd } = this._getCurrentWord(element);

    if (element.isContentEditable) {
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const currentWord = this._getCurrentWord(element);
        
        // Delete the current word
        range.setStart(range.startContainer, range.startOffset - currentWord.word.length);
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
      // Calculate remaining characters to insert (suffix + space)
      const remainingChars = fullWord.substring(currentWord.length) + ' ';
      
      // Insert remaining characters at cursor position
      const cursorPos = element.selectionEnd;
      const before = element.value.substring(0, cursorPos);
      const after = element.value.substring(cursorPos);
      
      element.value = before + remainingChars + after;
      
      // Position cursor after the inserted text
      const newCursorPos = cursorPos + remainingChars.length;
      element.setSelectionRange(newCursorPos, newCursorPos);
      
      // Dispatch input event to notify frameworks
      element.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
    }

    if (this.onSuggestionAccepted) {
      this.onSuggestionAccepted(fullWord, index);
    }
    
    // Clear the accepting flag after a short delay
    setTimeout(() => {
      this._isAccepting = false;
    }, 100);
  }

  _getCaretPosition(element) {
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
      const styles = window.getComputedStyle(element);
      const elementRect = element.getBoundingClientRect();
      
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
      
      const paddingLeft = parseFloat(styles.paddingLeft) || 0;
      const paddingTop = parseFloat(styles.paddingTop) || 0;
      const borderLeft = parseFloat(styles.borderLeftWidth) || 0;
      const borderTop = parseFloat(styles.borderTopWidth) || 0;
      const scrollLeft = element.scrollLeft || 0;
      
      return {
        left: elementRect.left + borderLeft + paddingLeft + textWidth - scrollLeft + window.scrollX,
        top: elementRect.top + borderTop + paddingTop + window.scrollY
      };
    }
  }

  _debounce(func, wait) {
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
}

// Export for different module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AutoCompleteEngine;
} else if (typeof window !== 'undefined') {
  window.AutoCompleteEngine = AutoCompleteEngine;
}

