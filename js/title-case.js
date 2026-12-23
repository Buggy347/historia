// title-case.js - part of Historia (see DESIGN.md for how the files fit together).
//  Title case for everything on screen that stands on its own: buttons, tabs,
//  headings, names, tooltips, status lines, alerts ("Going to Chop (Blocked by
//  Ada)"). It's done when a text is drawn, so the tables and the code can keep
//  writing words the normal way, ready to be used inside a sentence too.
//  Loaded before ui-kit.js, whose makers (uiText, uiButton) use it by themselves.
//
//  The rule, line by line: a line that ends in a period (or has a sentence
//  ending inside it) is a sentence and stays as it is; any other line gets
//  title case. So a full sentence needs its period, and a label must not
//  have one.

// Words that stay small, unless they're the first or last of a line or of a
// part of it (after a colon, inside brackets...).
const TITLE_SMALL_WORDS = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'nor', 'of', 'in', 'on', 'at', 'to', 'by', 'as',
  'for', 'from', 'with', 'into', 'per', 'vs']);
// Words that never change: units (and "3:45 pm"), and the small words inside French, Spanish
// and African names ("Bois-le-Roi", "Usman dan Fodio").
const TITLE_KEEP_WORDS = new Set(['ms', 'fps', 's', 'am', 'pm', 'de', 'du', 'des', 'la', 'le', 'les', 'sur', 'sous', 'en', 'el', 'y', 'dan']);

// Is this line a sentence? It ends in a period (brackets or quotes may close
// after it), or a sentence ends inside it ("Free. Costs nothing").
function isSentence(line) {
  return /\.[)"'”’\s]*$/.test(line) || /[^.\s]\.[)"'”’]* +\S/.test(line);
}

// "text" in title case (see the rule above).
function titleCase(text) {
  return String(text).split('\n').map((line) => (isSentence(line) ? line : titleLine(line))).join('\n');
}

function titleLine(line) {
  // A word: letters and digits, with apostrophes inside it ("isn't").
  const words = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
  return line.replace(words, (word, at) => {
    // (A capital or a digit in it already: a name, "AD", "3rd", "d'Arc".)
    if (/[\p{Lu}\p{N}]/u.test(word) || TITLE_KEEP_WORDS.has(word)) {
      return word;
    }
    if (TITLE_SMALL_WORDS.has(word)) {
      // The first or last word of its part? Parts end at : ( ) [ ] · • " ; or + =.
      const before = line.slice(0, at);
      const after = line.slice(at + word.length);
      // (Not "or" and "and" in brackets: "Click (or N)".)
      const first = /(^|[:()[\]·•"“”;+=])[^\p{L}\p{N}]*$/u.test(before) && !(/\($/.test(before) && /^(or|and)$/.test(word));
      const last = /^[^\p{L}\p{N}]*($|[:()[\]·•"“”;+=])/u.test(after);
      if (!first && !last) {
        return word;
      }
    }
    return word[0].toUpperCase() + word.slice(1);
  });
}

// A short message (an alert, a note) of one sentence: without its period, so
// it gets title case like the others. Longer ones stay sentences.
function shortMessage(text) {
  const bare = String(text).replace(/([^.])\.$/, '$1');
  return isSentence(bare) || /[!?] +\S/.test(bare) || bare.includes('\n') ? text : bare;
}

// Make a Phaser text show whatever it's given in title case, now and at
// every setText. label.setPlain(text) shows a text exactly as it is, and
// label.rawText is what setText was last given (label.text is what shows).
function titled(label) {
  const setText = label.setText;
  label.setPlain = (text) => {
    label.rawText = null;
    return setText.call(label, text);
  };
  label.setText = (text) => {
    // (Many texts are set every frame: only work when it changes.)
    if (text !== label.rawText) {
      setText.call(label, titleCase(Array.isArray(text) ? text.join('\n') : text === undefined || text === null ? '' : text));
      label.rawText = text;
    }
    return label;
  };
  return label.setText(label.text);
}
