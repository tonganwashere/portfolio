(function () {
  'use strict';

  const chat = window.TonganChat;
  if (!chat) return;

  const CURSOR_HTML = '<span class="chat-cursor" aria-hidden="true"></span>';
  const TYPING_HTML = '<div class="chat-typing" role="status" aria-label="Thinking"><span class="chat-typing-dot"></span><span class="chat-typing-dot"></span><span class="chat-typing-dot"></span></div>';
  const COPY_CODE_HTML =
    '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg><span>Copy</span>';
  const COPIED_CODE_HTML =
    '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="text-emerald-500"><polyline points="20 6 9 17 4 12"/></svg><span class="text-emerald-500 font-medium">Copied!</span>';
  const COPY_MSG_HTML =
    '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg><span>Copy</span>';
  const COPIED_MSG_HTML =
    '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="text-emerald-500"><polyline points="20 6 9 17 4 12"/></svg><span class="text-emerald-500 font-medium">Copied!</span>';

  let isGenerating = false;
  let messages = chat.loadHistory();
  let autoScrollEnabled = true;
  let isProgrammaticScroll = false;
  let smoothScrollTimer = null;
  let activeStream = null;

  function renderMd(text) {
    return chat.renderMarkdown(text, 'page');
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function flashCopied(btn, copiedHtml, resetHtml) {
    if (btn._copyTimer) clearTimeout(btn._copyTimer);
    btn.innerHTML = copiedHtml;
    btn._copyTimer = setTimeout(() => {
      btn.innerHTML = resetHtml;
      btn._copyTimer = null;
    }, 2000);
  }

  function bindCodeBlockCopyButtons(container) {
    if (!container) return;
    container.querySelectorAll('.copy-code-btn').forEach((btn) => {
      if (btn._bound) return;
      btn._bound = true;
      btn.addEventListener('click', async () => {
        const codeEl = btn.closest('.code-block-wrapper')?.querySelector('code');
        if (!codeEl) return;
        const ok = await copyToClipboard(codeEl.textContent || '');
        if (ok) flashCopied(btn, COPIED_CODE_HTML, COPY_CODE_HTML);
      });
    });
  }

  function createCopyButton(textToCopy) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-msg-btn text-xs text-muted hover:text-primary transition-colors flex items-center gap-1.5 cursor-pointer self-start py-1 px-2 rounded hover:bg-canvas border border-transparent hover:border-line';
    btn.title = 'Copy response';
    btn.innerHTML = COPY_MSG_HTML;
    btn.addEventListener('click', async () => {
      const ok = await copyToClipboard(textToCopy);
      if (ok) flashCopied(btn, COPIED_MSG_HTML, COPY_MSG_HTML);
    });
    return btn;
  }

  function cancelSmoothScroll() {
    if (smoothScrollTimer) {
      clearTimeout(smoothScrollTimer);
      smoothScrollTimer = null;
    }
  }

  function isUserAtBottom() {
    const feed = document.getElementById('chat-page-feed');
    if (!feed) return true;
    return (feed.scrollHeight - feed.scrollTop - feed.clientHeight) <= 60;
  }

  function updateScrollButton() {
    const btn = document.getElementById('chat-scroll-btn');
    if (!btn) return;
    const show = !autoScrollEnabled && !isUserAtBottom();
    btn.classList.toggle('hidden', !show);
    btn.classList.toggle('flex', show);
  }

  function scrollToBottom(force) {
    const feed = document.getElementById('chat-page-feed');
    if (!feed) return;
    if (force) {
      cancelSmoothScroll();
      autoScrollEnabled = true;
    }
    if (autoScrollEnabled) {
      isProgrammaticScroll = true;
      feed.scrollTop = feed.scrollHeight;
      if (!smoothScrollTimer) {
        requestAnimationFrame(() => {
          if (!smoothScrollTimer) isProgrammaticScroll = false;
        });
      }
    }
    updateScrollButton();
  }

  function assistantAvatarMarkup() {
    return '<div class="shrink-0 w-8 h-8 rounded-lg bg-canvas border border-line p-1 aspect-square flex items-center justify-center"><img src="/assets/icons/tongan-pixelart.png" width="32" height="32" alt="" class="w-full h-full object-contain [image-rendering:pixelated]" /></div>';
  }

  function renderMessageUI(role, text, shouldScroll) {
    const feed = document.getElementById('chat-page-feed');
    if (!feed) return null;

    const wrap = document.createElement('div');
    if (role === 'user') {
      wrap.className = 'flex justify-end message-fade-in';
      wrap.innerHTML = `
        <div class="max-w-[85%] sm:max-w-[75%] px-4 py-2.5 rounded-2xl rounded-tr-xs bg-primary text-canvas border border-primary dark:bg-[#272727] dark:text-primary dark:border-[#383838] text-sm sm:text-base leading-relaxed break-words shadow-xs">
          ${chat.escapeHtml(text).replace(/\r?\n/g, '<br>')}
        </div>
      `;
      feed.appendChild(wrap);
    } else {
      wrap.className = 'flex items-start gap-3 message-fade-in';
      wrap.innerHTML = `
        ${assistantAvatarMarkup()}
        <div class="chat-bubble-container flex-1 min-w-0 max-w-[92%] sm:max-w-[88%] flex flex-col gap-1.5">
          <div class="chat-bubble-content w-fit max-w-full px-4 py-3 rounded-lg bg-canvas border border-line text-primary text-sm sm:text-base leading-relaxed break-words shadow-xs">
            ${renderMd(text)}
          </div>
          <div class="msg-action-bar px-0.5"></div>
        </div>
      `;
      const actionBar = wrap.querySelector('.msg-action-bar');
      if (actionBar && text && text !== chat.WELCOME_MESSAGE) {
        actionBar.appendChild(createCopyButton(text));
      }
      feed.appendChild(wrap);
      bindCodeBlockCopyButtons(wrap);
    }

    if (shouldScroll !== false) scrollToBottom(true);
    return wrap.querySelector('.chat-bubble-content');
  }

  function renderChips() {
    const chipsBox = document.getElementById('chat-page-chips');
    if (!chipsBox) return;

    if (messages.length > 0) {
      chipsBox.classList.add('hidden');
      chipsBox.innerHTML = '';
      return;
    }

    chipsBox.classList.remove('hidden');
    chipsBox.innerHTML = `
      <p class="text-[11px] text-muted mb-1.5 font-medium select-none">Suggested questions</p>
      <div class="flex flex-wrap gap-2">
        ${chat.SUGGESTED_QUESTIONS.map((q) => `
          <button type="button" class="chat-chip cursor-pointer text-xs sm:text-sm min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-md border border-line bg-surface hover:border-muted text-sub hover:text-primary transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed">
            ${chat.escapeHtml(q)}
          </button>
        `).join('')}
      </div>
    `;

    chipsBox.querySelectorAll('.chat-chip').forEach((btn) => {
      btn.addEventListener('click', function () {
        if (!isGenerating) handleSend(this.textContent.trim());
      });
    });
  }

  function rebuildFeed() {
    const feed = document.getElementById('chat-page-feed');
    if (!feed) return;
    feed.innerHTML = '';

    renderMessageUI('assistant', chat.WELCOME_MESSAGE, false);
    for (let i = 0; i < messages.length; i++) {
      renderMessageUI(messages[i].role, messages[i].content, false);
    }

    renderChips();
    scrollToBottom(true);
  }

  function updateSendButtonState() {
    const sendBtn = document.getElementById('chat-page-send');
    const input = document.getElementById('chat-page-input');
    if (!sendBtn) return;

    if (isGenerating) {
      sendBtn.disabled = false;
      return;
    }
    if (input) sendBtn.disabled = !input.value.trim();
  }

  function setGeneratingState(generating) {
    isGenerating = generating;
    const sendBtn = document.getElementById('chat-page-send');
    const sendIcon = document.getElementById('chat-send-icon');
    const stopIcon = document.getElementById('chat-stop-icon');

    document.querySelectorAll('.chat-chip').forEach((btn) => {
      btn.disabled = generating;
    });

    if (!sendBtn) return;

    if (generating) {
      sendBtn.disabled = false;
      sendBtn.setAttribute('aria-label', 'Stop generating');
      sendBtn.setAttribute('title', 'Stop generating');
      sendBtn.classList.remove('bg-primary', 'text-canvas');
      sendBtn.classList.add('bg-surface', 'border', 'border-line', 'text-primary', 'hover:border-muted');
      if (sendIcon) sendIcon.classList.add('hidden');
      if (stopIcon) stopIcon.classList.remove('hidden');
    } else {
      sendBtn.setAttribute('aria-label', 'Send message');
      sendBtn.removeAttribute('title');
      sendBtn.classList.remove('bg-surface', 'border', 'border-line', 'text-primary', 'hover:border-muted');
      sendBtn.classList.add('bg-primary', 'text-canvas');
      if (sendIcon) sendIcon.classList.remove('hidden');
      if (stopIcon) stopIcon.classList.add('hidden');
      updateSendButtonState();
    }
  }

  function stopGeneration(discard) {
    if (!activeStream) {
      if (isGenerating) setGeneratingState(false);
      return;
    }

    const stream = activeStream;
    activeStream = null;

    if (discard) stream.discardedByReset = true;
    else stream.abortedByUser = true;

    if (stream.renderRafId) {
      cancelAnimationFrame(stream.renderRafId);
      stream.renderRafId = null;
    }

    stream.controller.abort();
    if (!discard) stream.finalizeOnStop();
    setGeneratingState(false);
  }

  function autoResizeInput() {
    const input = document.getElementById('chat-page-input');
    if (!input) return;
    input.style.height = '';
    if (!input.value) {
      input.style.overflowY = 'hidden';
      return;
    }
    const borderH = input.offsetHeight - input.clientHeight;
    const targetH = input.scrollHeight + borderH;
    input.style.height = Math.min(targetH, 144) + 'px';
    input.style.overflowY = targetH > 144 ? 'auto' : 'hidden';
  }

  async function handleSend(rawText) {
    if (isGenerating) {
      stopGeneration(false);
      return;
    }
    const text = rawText.slice(0, chat.MAX_INPUT_LENGTH).trim();
    if (!text) return;

    const input = document.getElementById('chat-page-input');
    if (input) {
      input.value = '';
      autoResizeInput();
      updateSendButtonState();
    }

    autoScrollEnabled = true;

    const userMsg = { role: 'user', content: text };
    messages.push(userMsg);
    renderMessageUI('user', text);
    renderChips();
    setGeneratingState(true);

    const feed = document.getElementById('chat-page-feed');
    const wrap = document.createElement('div');
    wrap.className = 'flex items-start gap-3 message-fade-in';
    wrap.innerHTML = `
      ${assistantAvatarMarkup()}
      <div class="chat-bubble-container flex-1 min-w-0 max-w-[92%] sm:max-w-[88%] flex flex-col gap-1.5">
        <div class="chat-bubble-content w-fit max-w-full px-4 py-3 rounded-lg bg-canvas border border-line text-primary text-sm sm:text-base leading-relaxed break-words shadow-xs">
          ${TYPING_HTML}
        </div>
        <div class="msg-action-bar px-0.5"></div>
      </div>
    `;
    feed.appendChild(wrap);
    const bubble = wrap.querySelector('.chat-bubble-content');
    const actionBar = wrap.querySelector('.msg-action-bar');
    scrollToBottom(true);

    let fullResponse = '';
    const stream = {
      controller: new AbortController(),
      abortedByUser: false,
      discardedByReset: false,
      finalized: false,
      renderRafId: null,
      finalizeOnStop: null
    };
    activeStream = stream;

    function dropPendingUserTurn() {
      if (messages[messages.length - 1] === userMsg) {
        messages.pop();
      }
    }

    function finalizeOnce(fallbackOnEmpty) {
      if (stream.finalized || stream.discardedByReset) return;
      stream.finalized = true;

      if (stream.renderRafId) {
        cancelAnimationFrame(stream.renderRafId);
        stream.renderRafId = null;
      }

      if (fullResponse) {
        bubble.innerHTML = renderMd(fullResponse);
        bindCodeBlockCopyButtons(wrap);
        if (actionBar) {
          actionBar.innerHTML = '';
          actionBar.appendChild(createCopyButton(fullResponse));
        }
        messages.push({ role: 'assistant', content: fullResponse });
        chat.saveHistory(messages);
      } else if (fallbackOnEmpty) {
        bubble.innerHTML = renderMd(chat.FALLBACK_EMPTY_REPLY);
        messages.push({ role: 'assistant', content: chat.FALLBACK_EMPTY_REPLY });
        chat.saveHistory(messages);
      } else {
        dropPendingUserTurn();
        wrap.remove();
        renderChips();
      }
      scrollToBottom(false);
    }

    stream.finalizeOnStop = () => finalizeOnce(false);

    function scheduleRender() {
      if (stream.renderRafId || stream.finalized || stream.discardedByReset) return;
      stream.renderRafId = requestAnimationFrame(() => {
        stream.renderRafId = null;
        if (stream.finalized || stream.discardedByReset) return;
        bubble.innerHTML = chat.attachCursor(renderMd(fullResponse), CURSOR_HTML);
        scrollToBottom(false);
      });
    }

    try {
      await chat.streamChat(messages, {
        signal: stream.controller.signal,
        onChunk: (chunk) => {
          if (stream.discardedByReset || stream.abortedByUser) return;
          fullResponse += chunk;
          scheduleRender();
        }
      });

      if (stream.abortedByUser || stream.discardedByReset) return;

      finalizeOnce(true);
      if (activeStream === stream) {
        activeStream = null;
        setGeneratingState(false);
      }
    } catch (err) {
      if (stream.discardedByReset || stream.abortedByUser) return;

      if (activeStream === stream) {
        activeStream = null;
        setGeneratingState(false);
      }

      if (fullResponse) {
        finalizeOnce(false);
        return;
      }

      if (stream.renderRafId) {
        cancelAnimationFrame(stream.renderRafId);
        stream.renderRafId = null;
      }
      stream.finalized = true;
      dropPendingUserTurn();
      bubble.innerHTML = renderMd(chat.formatError(err));
      scrollToBottom(false);
    }
  }

  function init() {
    rebuildFeed();

    const feed = document.getElementById('chat-page-feed');
    const scrollBtn = document.getElementById('chat-scroll-btn');

    if (feed) {
      feed.addEventListener('wheel', function (e) {
        if (e.deltaY < 0) {
          cancelSmoothScroll();
          isProgrammaticScroll = false;
          autoScrollEnabled = false;
        } else if (isUserAtBottom()) {
          autoScrollEnabled = true;
        }
        updateScrollButton();
      }, { passive: true });

      let touchStartY = 0;
      feed.addEventListener('touchstart', function (e) {
        if (e.touches && e.touches[0]) touchStartY = e.touches[0].clientY;
      }, { passive: true });

      feed.addEventListener('touchmove', function (e) {
        if (e.touches && e.touches[0]) {
          if (e.touches[0].clientY > touchStartY + 8) {
            cancelSmoothScroll();
            isProgrammaticScroll = false;
            autoScrollEnabled = false;
          } else if (isUserAtBottom()) {
            autoScrollEnabled = true;
          }
        }
        updateScrollButton();
      }, { passive: true });

      feed.addEventListener('scroll', function () {
        if (isProgrammaticScroll) return;
        autoScrollEnabled = isUserAtBottom();
        updateScrollButton();
      }, { passive: true });
    }

    if (scrollBtn) {
      scrollBtn.addEventListener('click', function () {
        autoScrollEnabled = true;
        updateScrollButton();
        if (feed) {
          cancelSmoothScroll();
          isProgrammaticScroll = true;
          feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
          smoothScrollTimer = setTimeout(() => {
            smoothScrollTimer = null;
            isProgrammaticScroll = false;
            if (autoScrollEnabled) feed.scrollTop = feed.scrollHeight;
            updateScrollButton();
          }, 450);
        }
      });
    }

    const form = document.getElementById('chat-page-form');
    const input = document.getElementById('chat-page-input');
    const clearBtn = document.getElementById('chat-page-clear');

    if (input) {
      autoResizeInput();
      updateSendButtonState();

      input.addEventListener('input', function () {
        autoResizeInput();
        updateSendButtonState();
      });

      input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && isGenerating) {
          e.preventDefault();
          stopGeneration(false);
          return;
        }
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          const text = input.value.trim();
          if (text && !isGenerating) handleSend(text);
        }
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (isGenerating) {
          stopGeneration(false);
          return;
        }
        if (input) {
          const text = input.value.trim();
          if (text) handleSend(text);
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (isGenerating || activeStream) stopGeneration(true);
        messages = [];
        chat.saveHistory(messages);
        autoScrollEnabled = true;
        rebuildFeed();
        if (input) {
          input.value = '';
          autoResizeInput();
          updateSendButtonState();
          input.focus();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();