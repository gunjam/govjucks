'use strict';

// Character codes of characters we care about
const LEFT_CHEVRON = 0x3C;
const RIGHT_CHEVRON = 0x3E;
const DASH = 0x2D;
const DOUBLE_QUOTE = 0x22;
const SINGLE_QUOTE = 0x27;
const EXCLAMATION = 0x21;
const SPACE = 0x20;
const TAB = 0x09;
const NEW_LINE = 0x0A;
const RETURN = 0x0D;

// White space codes to pull out prebuilt strings (cheaper than "\n".repeat(n)).
const WS_NONE = 0;
const WS_SPACE = 1;
const WS_BREAK = 2;
const WS_DOUBLE_BREAK = 3;
const WHITE_SPACE = ['', ' ', '\n', '\n\n'];

/**
 * True if the character code is a whitespace character (space, tab, LF or CR).
 * @param {number} code
 * @returns {boolean}
 */
function isWhitespace (code) {
  return code === SPACE || code === TAB || code === NEW_LINE || code === RETURN;
}

/**
 * Strip tags from a string of HTML.
 * @param {string} html
 * @param {boolean} preserveLinebreaks
 * @returns {string} tag stripped text
 */
module.exports = function striptags (html, preserveLinebreaks) {
  const length = html.length;
  let output = '';
  let textStart = 0;
  let idx = 0;
  let code = 0;
  let ws = WS_NONE;

  // Scan string
  while (idx < length) {
    code = html.charCodeAt(idx);

    // Standard text, continue
    if (code > SPACE && code !== LEFT_CHEVRON) {
      idx++;
      continue;
    }

    // If there's only one space we don't need to collapse it or slice around it
    // so bump the index past it and keep going.
    if (code === SPACE && idx !== textStart) {
      const next = html.charCodeAt(idx + 1);
      if (next > SPACE && next !== LEFT_CHEVRON) {
        idx += 2;
        continue;
      }
    }

    // Potential opening tag
    if (code === LEFT_CHEVRON) {
      const next = html.charCodeAt(idx + 1);

      // '<' followed by whitespace or the end of input is not a tag, so don't
      // slice, keep scanning.
      if (idx + 1 === length || isWhitespace(next)) {
        idx++;
        continue;
      }

      // We must be in a tag, so add any accumulated whitespace to the output
      // (unless the output is empty as we want a trimmed result), then slice
      // out everything we've scanned so far and add it to the output.
      if (idx !== textStart) {
        if (ws !== WS_NONE) {
          if (output.length !== 0) output += WHITE_SPACE[ws];
          ws = WS_NONE;
        }
        output += html.slice(textStart, idx);
      }

      // Find the index of the closing chevron, whether we're in a comment or a
      // standard tag.
      let end = -1;
      if (next === EXCLAMATION &&
        html.charCodeAt(idx + 2) === DASH &&
        html.charCodeAt(idx + 3) === DASH) {
        // Find closing comment tag
        end = html.indexOf('-->', idx + 4);
        if (end !== -1) end += 2;
      } else {
        // The tag only ends at the first '>' outside a quoted attribute value.
        let j = idx + 1;
        while (j < length) {
          const c = html.charCodeAt(j);
          if (c === RIGHT_CHEVRON) {
            end = j;
            break;
          }
          if (c === DOUBLE_QUOTE || c === SINGLE_QUOTE) {
            j = html.indexOf(c === DOUBLE_QUOTE ? '"' : '\'', j + 1);
            if (j === -1) break;
          }
          j++;
        }
      }

      // No closing '>' found, keep everything as text.
      if (end === -1) {
        textStart = idx;
        break;
      }

      // End of tag, move textStart beyond it and continue scanning.
      idx = textStart = end + 1;
      continue;
    }

    // Handle whitespace (can't be a single space due to previous check)
    if (isWhitespace(code)) {
      // Slice out the text we've scanned so far, while we determine how to
      // handle the whitespace.
      if (idx !== textStart) {
        if (ws !== WS_NONE) {
          if (output.length !== 0) output += WHITE_SPACE[ws];
          ws = WS_NONE;
        }
        output += html.slice(textStart, idx);
      }

      // Scan consecutive whitespace and collapse:
      // If preserving line breaks:
      //  * Multiple spaces and tabs become a single space
      //  * Multiple spaces, tabs and a single return becomes a single return
      //  * Multiple spaces, tabs and returns becomes a maximum of two returns
      // else
      //  * Multiple spaces, tabs and returns become a single space
      do {
        if (code === SPACE || code === TAB) {
          if (ws === WS_NONE) ws = WS_SPACE;
        } else if (!preserveLinebreaks) {
          ws = WS_SPACE;
        } else {
          // Count CRLF as a single line break.
          if (code === RETURN && html.charCodeAt(idx + 1) === NEW_LINE) idx++;
          ws = ws === WS_BREAK || ws === WS_DOUBLE_BREAK ? WS_DOUBLE_BREAK : WS_BREAK;
        }
        idx++;
        code = html.charCodeAt(idx);
      } while (isWhitespace(code));

      textStart = idx;
      continue;
    }

    // Other control characters are treated as text.
    idx++;
  }

  // Slice out the final lot of text, There can be whitespace left if there
  // was a tag or comment without a closing '>', so slide end back over it.
  let end = length;
  while (end > textStart && isWhitespace(html.charCodeAt(end - 1))) end--;

  // Still not at the end of the string, output any remaining whitespace
  // followed by the last slice of text.
  if (end > textStart) {
    if (ws !== WS_NONE && output.length !== 0) output += WHITE_SPACE[ws];
    output += html.slice(textStart, end);
  }

  return output;
};
