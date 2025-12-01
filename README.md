# Auto Complete Chrome Extension

A Chrome extension that provides inline autocomplete suggestions as you type in any text field. Shows up to 3 suggestions ranked by word frequency, with keyboard shortcuts to quickly select.

## Features

- **3 Smart Suggestions**: See up to 3 word completions ranked by frequency (most common first)
- **Quick Selection**: Press `Tab`/`1` for first, `2` for second, `3` for third suggestion
- **370,000+ Word Dictionary**: Comprehensive English dictionary with frequency ranking
- **Works Everywhere**: Supports `<input>`, `<textarea>`, and `contenteditable` elements
- **Standalone Library**: Core logic can be used independently without Chrome extension
- **Fast Lookups**: Prefix index for instant suggestions even with 370k words

## Installation

### As Chrome Extension

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top right corner)
3. Click **Load unpacked**
4. Select the `autocomplete_extension` folder
5. The extension icon should appear in your toolbar

### Standalone Testing (No Extension)

```bash
cd autocomplete_extension
python3 -m http.server 8765
# Open http://localhost:8765/test.html
```

## Usage

1. Start typing in any text field
2. After 3+ characters, up to 3 suggestions appear
3. Press **Tab** or **1** for the first suggestion
4. Press **2** for the second suggestion
5. Press **3** for the third suggestion
6. Press **Escape** to dismiss
7. Click the extension icon to enable/disable

## File Structure

```
autocomplete_extension/
├── lib/
│   └── autocomplete-core.js   # Core library (reusable, no Chrome dependencies)
├── scripts/
│   └── generate_frequencies.py # Script to regenerate word frequencies
├── dicts/
│   └── en/
│       └── words_alpha.txt    # Source dictionary (370k words)
├── icons/                      # Extension icons (16, 32, 48, 128px)
├── manifest.json               # Chrome extension manifest (v3)
├── content.js                  # Chrome extension wrapper
├── dictionary.js               # Frequency-sorted dictionary (generated)
├── word-frequencies.json       # Raw frequency data (generated)
├── autocomplete.css            # Suggestion styling
├── popup.html/js               # Extension popup UI
├── background.js               # Service worker
├── test.html                   # Standalone test page
└── description.md              # Chrome Web Store listing
```

## Library API

The core autocomplete logic is in `lib/autocomplete-core.js` and can be used independently:

```javascript
// Create instance
const autocomplete = new AutoCompleteEngine({
  dictionary: DICTIONARY,       // Array of words (sorted by frequency)
  minPrefixLength: 3,           // Min chars before suggestions
  maxSuggestions: 3,            // Number of suggestions to show
  debounceDelay: 50,            // Input debounce (ms)
  onSuggestionAccepted: (word, index) => { ... }
});

// Initialize (attaches event listeners)
autocomplete.init();

// Control methods
autocomplete.setEnabled(true);        // Enable/disable
autocomplete.setDictionary(words);    // Update dictionary
autocomplete.destroy();               // Clean up
```

## Dictionary & Frequency Data

- **Source**: `dicts/en/words_alpha.txt` (370,079 unique words)
- **Frequency**: Generated using [wordfreq](https://github.com/rspeer/wordfreq) library
- **Coverage**: 110,399 words (29.8%) have frequency data
- **Sorting**: Words sorted by frequency (most common first)

### Regenerating Frequencies

```bash
cd autocomplete_extension
python3 -m venv venv
source venv/bin/activate
pip install wordfreq
python scripts/generate_frequencies.py
```

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension format)
- **Minimum Prefix Length**: 3 characters
- **Max Suggestions**: 3
- **Debounce Delay**: 50ms
- **Lookup Speed**: O(1) using prefix index

## Limitations

- Word-level completion only (not sentence prediction)
- Static dictionary (doesn't learn from your typing)
- May conflict with native browser autocomplete on some sites
- Does not work on Chrome internal pages (chrome://, etc.)

## Publishing to Chrome Web Store

See `description.md` for store listing content. To publish:

1. Create a developer account at [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) ($5 one-time fee)
2. Create ZIP: `zip -r extension.zip . -x "*.git*" -x "venv/*" -x "*.txt" -x "scripts/*"`
3. Upload and submit for review

## License

MIT License
