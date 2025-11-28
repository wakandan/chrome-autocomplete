# Auto Complete Chrome Extension

A Chrome extension that provides inline ghost text autocomplete suggestions as you type in any text field. Suggestions are drawn from Google's 10,000 most common English words.

## Features

- **Inline Ghost Text**: Suggestions appear as semi-transparent text after your cursor (like GitHub Copilot)
- **Smart Word Completion**: Uses frequency-ranked dictionary for better suggestions
- **Works Everywhere**: Supports `<input>`, `<textarea>`, and `contenteditable` elements
- **Simple Controls**: Tab to accept, Escape to dismiss
- **Enable/Disable Toggle**: Click the extension icon to toggle on/off

## Installation

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top right corner)
3. Click **Load unpacked**
4. Select the `autocomplete_extension` folder
5. The extension icon should appear in your toolbar

## Usage

1. Start typing in any text field on any website
2. After typing 3+ characters of a word, a ghost suggestion will appear
3. Press **Tab** to accept the suggestion
4. Press **Escape** to dismiss the suggestion
5. Click the extension icon to enable/disable

## Files

- `manifest.json` - Extension configuration (Manifest V3)
- `content.js` - Main content script with autocomplete logic
- `dictionary.js` - 10,000 most common English words
- `autocomplete.css` - Ghost text styling
- `popup.html/js` - Extension popup UI
- `background.js` - Service worker for state management
- `test.html` - Local test page

## Dictionary Source

The word dictionary is sourced from [first20hours/google-10000-english](https://github.com/first20hours/google-10000-english), which contains the 10,000 most common English words from Google's Trillion Word Corpus, sorted by frequency.

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension format)
- **Minimum Prefix Length**: 3 characters
- **Debounce Delay**: 50ms (for smooth typing experience)

## Limitations

- Word-level completion only (not sentence prediction)
- Static dictionary (doesn't learn from your typing)
- May conflict with native browser autocomplete on some sites
- Does not work on Chrome internal pages (chrome://, etc.)

## License

MIT License

