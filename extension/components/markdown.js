'use strict';

/**
 * Safe Markdown & Code Block Renderer for Manu Coding Chat
 * Uses DOM node construction (no untrusted innerHTML) to prevent XSS.
 */
(function (root) {
  const KEYWORDS = new Set([
    'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
    'default', 'def', 'delete', 'do', 'elif', 'else', 'export', 'extends',
    'false', 'finally', 'for', 'from', 'function', 'if', 'import', 'in',
    'interface', 'let', 'new', 'null', 'of', 'pass', 'return', 'static',
    'struct', 'switch', 'this', 'throw', 'true', 'try', 'type', 'typeof',
    'undefined', 'var', 'void', 'while', 'with', 'yield',
  ]);

  /**
   * Split message content into ordered text and fenced code blocks.
   * @param {string} text
   * @returns {Array<{ type: 'text'|'code', content: string, lang?: string }>}
   */
  function parseMarkdownBlocks(text) {
    const source = String(text || '').replace(/\r\n/g, '\n');
    const lines = source.split('\n');
    const blocks = [];
    let textBuffer = [];
    let codeBuffer = [];
    let inCode = false;
    let codeLang = '';

    const flushText = () => {
      const joined = textBuffer.join('\n').trim();
      if (joined) {
        blocks.push({ type: 'text', content: joined });
      }
      textBuffer = [];
    };

    for (const line of lines) {
      const fenceMatch = line.match(/^```([a-zA-Z0-9_+-]*)\s*$/);
      if (fenceMatch) {
        if (!inCode) {
          flushText();
          inCode = true;
          codeLang = fenceMatch[1] || 'code';
          codeBuffer = [];
        } else {
          blocks.push({ type: 'code', lang: codeLang, content: codeBuffer.join('\n') });
          inCode = false;
          codeLang = '';
          codeBuffer = [];
        }
        continue;
      }

      if (inCode) {
        codeBuffer.push(line);
      } else {
        textBuffer.push(line);
      }
    }

    if (inCode) {
      blocks.push({ type: 'code', lang: codeLang || 'code', content: codeBuffer.join('\n') });
    } else {
      flushText();
    }

    return blocks;
  }

  /**
   * Tokenize inline bold (**text**) and inline code (`code`).
   * @param {string} text
   * @returns {Array<{ type: 'text'|'bold'|'code', value: string }>}
   */
  function tokenizeInline(text) {
    const tokens = [];
    const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      const raw = match[0];
      if (raw.startsWith('`')) {
        tokens.push({ type: 'code', value: raw.slice(1, -1) });
      } else {
        tokens.push({ type: 'bold', value: raw.slice(2, -2) });
      }
      lastIndex = pattern.lastIndex;
    }

    if (lastIndex < text.length) {
      tokens.push({ type: 'text', value: text.slice(lastIndex) });
    }

    return tokens;
  }

  /**
   * Lightweight syntax tokenizer for fenced code blocks.
   * @param {string} code
   * @returns {Array<{ type: 'plain'|'comment'|'string'|'keyword'|'number', value: string }>}
   */
  function highlightCodeTokens(code) {
    const tokens = [];
    const tokenRegex = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g;
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(code)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ type: 'plain', value: code.slice(lastIndex, match.index) });
      }
      const value = match[0];
      let type = 'plain';
      if (value.startsWith('//') || value.startsWith('#') || value.startsWith('/*')) {
        type = 'comment';
      } else if (value.startsWith('"') || value.startsWith("'") || value.startsWith('`')) {
        type = 'string';
      } else if (/^\d/.test(value)) {
        type = 'number';
      } else if (KEYWORDS.has(value)) {
        type = 'keyword';
      }
      tokens.push({ type, value });
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < code.length) {
      tokens.push({ type: 'plain', value: code.slice(lastIndex) });
    }
    return tokens;
  }

  function appendInlineNodes(parent, lineText, doc) {
    const tokens = tokenizeInline(lineText);
    for (const token of tokens) {
      if (token.type === 'code') {
        const codeEl = doc.createElement('code');
        codeEl.className = 'manu-inline-code';
        codeEl.textContent = token.value;
        parent.appendChild(codeEl);
      } else if (token.type === 'bold') {
        const strong = doc.createElement('strong');
        strong.textContent = token.value;
        parent.appendChild(strong);
      } else {
        parent.appendChild(doc.createTextNode(token.value));
      }
    }
  }

  /**
   * Render safe formatted markdown + copyable code blocks into a container element.
   * @param {HTMLElement} container
   * @param {string} rawText
   * @param {Document} [doc]
   */
  function renderMessageContent(container, rawText, doc = document) {
    container.textContent = '';
    const blocks = parseMarkdownBlocks(rawText);

    if (blocks.length === 0) {
      container.textContent = String(rawText || '');
      return;
    }

    for (const block of blocks) {
      if (block.type === 'code') {
        const wrapper = doc.createElement('div');
        wrapper.className = 'manu-code-block';

        const header = doc.createElement('div');
        header.className = 'manu-code-header';

        const langBadge = doc.createElement('span');
        langBadge.className = 'manu-code-lang';
        langBadge.textContent = block.lang || 'code';

        const copyBtn = doc.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'manu-copy-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', async () => {
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(block.content);
            }
            copyBtn.textContent = 'Copied';
            copyBtn.classList.add('manu-copied');
            setTimeout(() => {
              copyBtn.textContent = 'Copy';
              copyBtn.classList.remove('manu-copied');
            }, 1500);
          } catch (_err) {
            copyBtn.textContent = 'Failed';
            setTimeout(() => {
              copyBtn.textContent = 'Copy';
            }, 1500);
          }
        });

        header.appendChild(langBadge);
        header.appendChild(copyBtn);

        const pre = doc.createElement('pre');
        pre.className = 'manu-code-pre';
        const codeEl = doc.createElement('code');

        for (const tok of highlightCodeTokens(block.content)) {
          if (tok.type === 'plain') {
            codeEl.appendChild(doc.createTextNode(tok.value));
          } else {
            const span = doc.createElement('span');
            span.className = `tok-${tok.type}`;
            span.textContent = tok.value;
            codeEl.appendChild(span);
          }
        }

        pre.appendChild(codeEl);
        wrapper.appendChild(header);
        wrapper.appendChild(pre);
        container.appendChild(wrapper);
        continue;
      }

      const lines = block.content.split('\n');
      let listEl = null;

      const flushList = () => {
        if (listEl) {
          container.appendChild(listEl);
          listEl = null;
        }
      };

      for (const line of lines) {
        const listMatch = line.match(/^\s*[-*]\s+(.+)$/);
        if (listMatch) {
          if (!listEl) {
            listEl = doc.createElement('ul');
            listEl.className = 'manu-md-list';
          }
          const li = doc.createElement('li');
          appendInlineNodes(li, listMatch[1], doc);
          listEl.appendChild(li);
        } else {
          flushList();
          if (line.trim() === '') continue;
          const p = doc.createElement('p');
          p.className = 'manu-md-p';
          appendInlineNodes(p, line, doc);
          container.appendChild(p);
        }
      }
      flushList();
    }
  }

  const exported = {
    parseMarkdownBlocks,
    tokenizeInline,
    highlightCodeTokens,
    renderMessageContent,
  };

  root.ManuMarkdown = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
