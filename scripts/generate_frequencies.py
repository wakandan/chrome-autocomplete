#!/usr/bin/env python3
"""
Generate word frequency data from the dictionary using wordfreq library.
Outputs a JSON file with word frequencies for use in the autocomplete extension.
"""

import json
import os
from wordfreq import word_frequency

# Paths
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(SCRIPT_DIR)
DICT_FILE = os.path.join(ROOT_DIR, 'dicts/en/words_alpha.txt')
OUTPUT_FILE = os.path.join(ROOT_DIR, 'word-frequencies.json')
OUTPUT_JS_FILE = os.path.join(ROOT_DIR, 'dictionary.js')


def load_words(filepath):
    """Load words from dictionary file."""
    with open(filepath, 'r') as f:
        words = [line.strip().lower() for line in f if line.strip()]
    # Filter valid words
    words = list(set(w for w in words if len(w) >= 2 and w.isalpha()))
    return words


def get_frequencies(words):
    """Get frequency for each word using wordfreq library."""
    frequencies = {}
    total = len(words)
    
    print(f"Processing {total} words...")
    
    for i, word in enumerate(words):
        if i % 50000 == 0:
            print(f"  Progress: {i}/{total} ({100*i/total:.1f}%)")
        
        # Get frequency from wordfreq (returns 0 for unknown words)
        freq = word_frequency(word, 'en')
        frequencies[word] = freq
    
    print(f"  Progress: {total}/{total} (100%)")
    return frequencies


def generate_js_dictionary(words, frequencies):
    """Generate JavaScript dictionary file sorted by frequency."""
    # Sort words by frequency (highest first), then alphabetically for ties
    sorted_words = sorted(words, key=lambda w: (-frequencies.get(w, 0), w))
    
    # Create JavaScript content
    js_content = '// English dictionary sorted by word frequency (most common first)\n'
    js_content += f'// Total words: {len(sorted_words)}\n'
    js_content += '// Generated using wordfreq library\n'
    js_content += 'const DICTIONARY = ' + json.dumps(sorted_words) + ';\n'
    
    return js_content, sorted_words


def main():
    print("=== Word Frequency Generator ===\n")
    
    # Load words
    print(f"Loading words from: {DICT_FILE}")
    words = load_words(DICT_FILE)
    print(f"Loaded {len(words)} unique words\n")
    
    # Get frequencies
    print("Getting word frequencies from wordfreq...")
    frequencies = get_frequencies(words)
    
    # Count words with frequency data
    words_with_freq = sum(1 for f in frequencies.values() if f > 0)
    print(f"\nWords with frequency data: {words_with_freq} ({100*words_with_freq/len(words):.1f}%)")
    
    # Save frequency data as JSON (for reference/debugging)
    print(f"\nSaving frequency data to: {OUTPUT_FILE}")
    with open(OUTPUT_FILE, 'w') as f:
        json.dump(frequencies, f)
    print(f"  File size: {os.path.getsize(OUTPUT_FILE) / 1024 / 1024:.2f} MB")
    
    # Generate and save sorted JavaScript dictionary
    print(f"\nGenerating sorted dictionary: {OUTPUT_JS_FILE}")
    js_content, sorted_words = generate_js_dictionary(words, frequencies)
    with open(OUTPUT_JS_FILE, 'w') as f:
        f.write(js_content)
    print(f"  File size: {os.path.getsize(OUTPUT_JS_FILE) / 1024 / 1024:.2f} MB")
    
    # Show top 20 most frequent words
    print("\nTop 20 most frequent words:")
    for i, word in enumerate(sorted_words[:20], 1):
        freq = frequencies[word]
        print(f"  {i:2}. {word:<15} (freq: {freq:.6f})")
    
    print("\n=== Done! ===")


if __name__ == '__main__':
    main()

