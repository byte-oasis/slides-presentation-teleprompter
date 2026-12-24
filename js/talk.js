/* Reads scripts/talk.md. Same format as the Teleprompter iOS app, so one file works in both.
   "# title", "## slide", "> cue", "## Notes: ..." for pages that are only for the speaker. */
(function (root) {
  const SLIDE_CHANGE = 1.5; // seconds to change the slide and breathe
  const plain = (s) => s.replace(/\*\*|`/g, '');
  const countWords = (s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

  function parse(source) {
    const talk = { title: '', sections: [] };
    let section = null, paragraph = [];
    const endParagraph = () => {
      if (paragraph.length && section) section.blocks.push({ type: 'text', text: plain(paragraph.join(' ')) });
      paragraph = [];
    };
    for (const raw of source.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
      const line = raw.trim();
      if (!line) endParagraph();
      else if (line.startsWith('## ')) {
        endParagraph();
        const heading = plain(line.slice(3)), notes = /^notes:/i.test(heading);
        section = { title: notes ? heading.slice(6).trim() : heading, notes, blocks: [] };
        talk.sections.push(section);
      } else if (line.startsWith('# ')) talk.title ||= plain(line.slice(2));
      else if (!section) continue;
      else if (line.startsWith('>')) { endParagraph(); section.blocks.push({ type: 'cue', text: plain(line.slice(1).trim()) }); }
      else if (/^[-*] /.test(line)) { endParagraph(); section.blocks.push({ type: 'item', text: plain(line.slice(2)) }); }
      else paragraph.push(line);
    }
    endParagraph();
    talk.slides = talk.sections.filter((s) => !s.notes);
    // One step per spoken paragraph. A step reveals the matching part of the slide.
    talk.steps = talk.slides.flatMap((s, slide) => {
      const spoken = s.blocks.filter((b) => b.type !== 'cue');
      return (spoken.length ? spoken : [{ text: '' }]).map((b, step) => ({ slide, step, words: countWords(b.text) }));
    });
    return talk;
  }
  const seconds = (step, wpm) => (step.words / wpm) * 60 + (step.step === 0 ? SLIDE_CHANGE : 0.4);
  const secondsLeft = (steps, at, fraction, wpm) =>
    steps.slice(at).reduce((sum, s, i) => sum + seconds(s, wpm) * (i ? 1 : 1 - fraction), 0);
  root.Talk = { parse, seconds, secondsLeft };
})(globalThis);
