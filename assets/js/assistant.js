(function () {
  'use strict';

  if (window.location.pathname.startsWith('/chat')) return;

  const chat = window.TonganChat;
  if (!chat) return;

  const CURSOR_HTML = '<span class="tongan-cursor"></span>';
  const SEND_ICON = '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
  const STOP_ICON = '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>';

  let isOpen = false;
  let isGenerating = false;
  let messages = chat.loadHistory();
  let autoScrollEnabled = true;
  let isProgrammaticScroll = false;
  let activeStream = null;
  let lockedBodyScroll = false;
  let prevBodyOverflow = '';

  function renderMd(text) {
    return chat.renderMarkdown(text, 'widget');
  }

  function injectStyles() {
    if (document.getElementById('tongan-assistant-styles')) return;

    const style = document.createElement('style');
    style.id = 'tongan-assistant-styles';
    style.textContent = `
      #tongan-assistant-root {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        font-family: var(--font-sans, "Inter", -apple-system, sans-serif);
      }
      @media (max-width: 640px) {
        #tongan-assistant-root {
          bottom: 16px;
          right: 16px;
        }
      }

      .tongan-trigger-btn {
        position: relative;
        display: flex;
        align-items: center;
        gap: 9px;
        background-color: var(--color-surface);
        border: 1px solid var(--color-line);
        border-radius: 14px;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.08);
        cursor: pointer;
        transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
        user-select: none;
        color: var(--color-primary);
        padding: 7px 16px 7px 8px;
      }
      .dark .tongan-trigger-btn {
        box-shadow: 0 4px 22px rgba(0, 0, 0, 0.45);
      }
      .tongan-trigger-btn:hover {
        border-color: var(--color-muted);
        transform: translateY(-1px);
      }
      .tongan-trigger-btn::after {
        content: "";
        position: absolute;
        bottom: -5px;
        right: 18px;
        width: 8px;
        height: 8px;
        background-color: var(--color-surface);
        border-right: 1px solid var(--color-line);
        border-bottom: 1px solid var(--color-line);
        transform: rotate(45deg);
        transition: border-color 0.15s ease;
      }
      .tongan-trigger-btn:hover::after {
        border-color: var(--color-muted);
      }
      .tongan-avatar-box {
        position: relative;
        width: 32px;
        height: 32px;
        flex-shrink: 0;
      }
      .tongan-trigger-avatar {
        width: 100%;
        height: 100%;
        border-radius: 9999px;
        background-color: var(--color-canvas);
        border: 1px solid var(--color-line);
        padding: 1.5px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .tongan-status-dot {
        position: absolute;
        bottom: -1px;
        right: -1px;
        width: 8.5px;
        height: 8.5px;
        border-radius: 9999px;
        background-color: #10b981;
        border: 1.5px solid var(--color-surface);
        z-index: 2;
      }
      .tongan-trigger-label {
        font-size: 13.5px;
        font-weight: 500;
        line-height: 1;
      }

      .tongan-chat-window {
        display: none;
        flex-direction: column;
        position: fixed;
        bottom: 24px;
        right: 24px;
        width: 400px;
        max-width: calc(100vw - 32px);
        height: 590px;
        max-height: calc(100vh - 48px);
        background-color: var(--color-surface);
        border: 1px solid var(--color-line);
        border-radius: 18px;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.14);
        overflow: hidden;
        z-index: 10000;
        animation: tonganFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .dark .tongan-chat-window {
        box-shadow: 0 14px 50px rgba(0, 0, 0, 0.65);
      }
      @media (max-width: 640px) {
        .tongan-chat-window {
          top: 12px;
          bottom: 12px;
          left: 12px;
          right: 12px;
          width: auto;
          max-width: none;
          height: auto;
          max-height: none;
          border-radius: 16px;
        }
      }
      @keyframes tonganFadeIn {
        from { opacity: 0; transform: scale(0.96) translateY(8px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }

      .tongan-chat-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        background-color: var(--color-canvas);
        border-bottom: 1px solid var(--color-line);
        user-select: none;
        flex-shrink: 0;
      }
      .tongan-chat-header-title {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .tongan-header-avatar-box {
        position: relative;
        width: 34px;
        height: 34px;
        flex-shrink: 0;
      }
      .tongan-header-avatar {
        width: 100%;
        height: 100%;
        border-radius: 8px;
        border: 1px solid var(--color-line);
        background-color: var(--color-surface);
        padding: 2px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .tongan-header-title-text {
        font-size: 18px;
        font-weight: 600;
        color: var(--color-primary);
        line-height: 1;
      }
      .tongan-header-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .tongan-icon-btn {
        background: none;
        border: none;
        padding: 8px;
        border-radius: 6px;
        color: var(--color-sub);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.15s, background-color 0.15s;
      }
      .tongan-icon-btn:hover {
        color: var(--color-primary);
        background-color: var(--color-surface);
      }

      .tongan-chat-feed {
        flex: 1 1 0%;
        min-height: 0;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        overscroll-behavior-y: contain;
        scrollbar-width: thin;
        scrollbar-color: var(--color-line) transparent;
      }
      .tongan-chat-feed::-webkit-scrollbar { width: 5px; }
      .tongan-chat-feed::-webkit-scrollbar-track { background: transparent; }
      .tongan-chat-feed::-webkit-scrollbar-thumb {
        background-color: var(--color-line);
        border-radius: 9999px;
      }

      .tongan-msg-user-wrap {
        display: flex;
        justify-content: flex-end;
      }
      .tongan-msg-user {
        max-width: 82%;
        background-color: #141414;
        color: #f8f7f4;
        border: 1px solid #141414;
        padding: 10px 14px;
        border-radius: 14px 14px 2px 14px;
        font-size: 13.5px;
        line-height: 1.5;
        word-break: break-word;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
      }
      .dark .tongan-msg-user {
        background-color: #272727;
        color: #f0eeea;
        border-color: #383838;
      }

      .tongan-msg-assistant {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        align-self: flex-start;
        max-width: 95%;
      }
      .tongan-msg-assistant-avatar {
        width: 26px;
        height: 26px;
        border-radius: 6px;
        border: 1px solid var(--color-line);
        background-color: var(--color-surface);
        padding: 2px;
        flex-shrink: 0;
        margin-top: 2px;
        overflow: hidden;
      }
      .tongan-msg-assistant-bubble {
        flex: 1;
        min-width: 0;
        background-color: var(--color-canvas);
        border: 1px solid var(--color-line);
        color: var(--color-primary);
        padding: 12px 14px;
        border-radius: 2px 14px 14px 14px;
        font-size: 13.5px;
        line-height: 1.55;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
        overflow-wrap: anywhere;
      }

      .tongan-msg-assistant-bubble p { margin: 0 0 10px 0; }
      .tongan-msg-assistant-bubble p:last-child { margin-bottom: 0; }
      .tongan-h2, .tongan-h3, .tongan-h4 {
        font-weight: 600;
        color: var(--color-primary);
        margin: 10px 0 6px 0;
        line-height: 1.3;
      }
      .tongan-h2 { font-size: 15px; }
      .tongan-h3 { font-size: 14px; }
      .tongan-h4 { font-size: 13.5px; }
      .tongan-h2:first-child, .tongan-h3:first-child, .tongan-h4:first-child { margin-top: 0; }
      .tongan-bold { font-weight: 600; color: var(--color-primary); }
      .tongan-msg-assistant-bubble a {
        color: var(--color-primary);
        text-decoration: underline;
        text-underline-offset: 3px;
        transition: opacity 0.15s;
      }
      .tongan-msg-assistant-bubble a:hover { opacity: 0.75; }
      .tongan-list {
        margin: 6px 0 10px 0;
        padding-left: 20px;
        list-style-type: disc;
      }
      .tongan-list.tongan-ol { list-style-type: decimal; }
      .tongan-list:last-child { margin-bottom: 0; }
      .tongan-list li { margin-bottom: 4px; line-height: 1.5; }
      .tongan-list li:last-child { margin-bottom: 0; }
      .tongan-code-inline {
        background-color: var(--color-surface);
        border: 1px solid var(--color-line);
        padding: 1px 5px;
        border-radius: 4px;
        font-family: monospace;
        font-size: 12px;
      }
      .tongan-code-block {
        background-color: var(--color-surface);
        border: 1px solid var(--color-line);
        padding: 10px;
        border-radius: 6px;
        font-family: monospace;
        font-size: 12px;
        overflow-x: auto;
        margin: 8px 0;
      }
      .tongan-blockquote {
        margin: 8px 0;
        padding: 4px 10px;
        border-left: 3px solid var(--color-muted);
        color: var(--color-sub);
        font-style: italic;
        background-color: var(--color-surface);
        border-radius: 0 6px 6px 0;
      }
      .tongan-hr {
        border: none;
        border-top: 1px solid var(--color-line);
        margin: 10px 0;
      }

      .tongan-chips-section {
        padding: 4px 0 6px 36px;
      }
      .tongan-chips-title {
        font-size: 11px;
        color: var(--color-muted);
        margin: 0 0 6px 0;
        font-weight: 500;
      }
      .tongan-chips-wrap {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 7px;
      }
      .tongan-chip-btn {
        background-color: var(--color-canvas);
        border: 1px solid var(--color-line);
        color: var(--color-sub);
        font-size: 12.5px;
        padding: 8px 12px;
        border-radius: 6px;
        cursor: pointer;
        text-align: left;
        transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
        line-height: 1.3;
        font-family: inherit;
        width: fit-content;
      }
      .tongan-chip-btn:hover {
        color: var(--color-primary);
        border-color: var(--color-muted);
        background-color: var(--color-surface);
      }

      .tongan-chat-input-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px;
        background-color: var(--color-canvas);
        border-top: 1px solid var(--color-line);
        flex-shrink: 0;
      }
      .tongan-chat-input {
        flex: 1;
        min-width: 0;
        background-color: var(--color-surface);
        border: 1px solid var(--color-line);
        color: var(--color-primary);
        border-radius: 10px;
        padding: 9px 12px;
        font-size: 13.5px;
        font-family: inherit;
        transition: border-color 0.15s;
      }
      @media (max-width: 640px) {
        .tongan-chat-input { font-size: 16px; }
      }
      .tongan-chat-input::placeholder { color: var(--color-muted); }
      .tongan-chat-input:focus {
        outline: none;
        border-color: var(--color-primary);
      }
      .tongan-send-btn {
        background-color: var(--color-surface);
        border: 1px solid var(--color-line);
        color: var(--color-sub);
        border-radius: 10px;
        padding: 9px 12px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.15s, border-color 0.15s;
        flex-shrink: 0;
      }
      .tongan-send-btn:hover:not(:disabled) {
        color: var(--color-primary);
        border-color: var(--color-muted);
      }
      .tongan-send-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .tongan-chat-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 6px 12px;
        font-size: 10px;
        color: var(--color-muted);
        background-color: var(--color-surface);
        border-top: 1px solid var(--color-line);
        user-select: none;
        flex-shrink: 0;
      }
      @media (max-width: 640px), (hover: none) {
        .tongan-footer-hint { display: none; }
      }

      .tongan-loading-dots {
        display: inline-flex;
        gap: 5px;
        align-items: center;
        padding: 5px 2px;
      }
      .tongan-dot {
        width: 7px;
        height: 7px;
        border-radius: 9999px;
        background-color: var(--color-primary);
        animation: tonganBounce 1.1s infinite ease-in-out;
      }
      .tongan-dot:nth-child(2) { animation-delay: 0.16s; }
      .tongan-dot:nth-child(3) { animation-delay: 0.32s; }
      @keyframes tonganBounce {
        0%, 80%, 100% { transform: translateY(0); opacity: 0.35; }
        40% { transform: translateY(-4px); opacity: 1; }
      }

      .tongan-cursor {
        display: inline-block;
        width: 6px;
        height: 1.05em;
        border-radius: 1.5px;
        background-color: var(--color-primary);
        margin-left: 3px;
        vertical-align: -0.15em;
        animation: tonganCursorBlink 0.8s infinite;
      }
      @keyframes tonganCursorBlink {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0.15; }
      }

      @media (prefers-reduced-motion: reduce) {
        .tongan-chat-window,
        .tongan-dot,
        .tongan-cursor {
          animation: none !important;
        }
        .tongan-trigger-btn {
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function welcomeMarkup() {
    return `
      <div class="tongan-msg-assistant">
        <div class="tongan-msg-assistant-avatar">
          <img src="/assets/icons/tongan-pixelart.png" width="26" height="26" alt="" style="width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated;" />
        </div>
        <div class="tongan-msg-assistant-bubble">
          ${renderMd(chat.WELCOME_MESSAGE)}
        </div>
      </div>
      <div id="tongan-chips-container" class="tongan-chips-section">
        <p class="tongan-chips-title">Suggested Questions</p>
        <div class="tongan-chips-wrap">
          ${chat.SUGGESTED_QUESTIONS.map((q) => `<button type="button" class="tongan-chip-btn">${chat.escapeHtml(q)}</button>`).join('')}
        </div>
      </div>
    `;
  }

  function syncBodyScrollLock() {
    const mobile = window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
    if (isOpen && mobile && !lockedBodyScroll) {
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      lockedBodyScroll = true;
    } else if ((!isOpen || !mobile) && lockedBodyScroll) {
      document.body.style.overflow = prevBodyOverflow;
      lockedBodyScroll = false;
    }
  }

  function setGeneratingState(generating) {
    isGenerating = generating;
    const sendBtn = document.getElementById('tongan-send-btn');
    if (!sendBtn) return;
    if (generating) {
      sendBtn.disabled = false;
      sendBtn.innerHTML = STOP_ICON;
      sendBtn.setAttribute('aria-label', 'Stop generating');
      sendBtn.setAttribute('title', 'Stop generating');
    } else {
      sendBtn.disabled = false;
      sendBtn.innerHTML = SEND_ICON;
      sendBtn.setAttribute('aria-label', 'Send message');
      sendBtn.removeAttribute('title');
    }
  }

  function stopGeneration(discard) {
    if (!activeStream) {
      if (isGenerating) setGeneratingState(false);
      return;
    }
    const stream = activeStream;
    activeStream = null;

    if (discard) {
      stream.discarded = true;
    } else {
      stream.abortedByUser = true;
    }

    if (stream.rafId) {
      cancelAnimationFrame(stream.rafId);
      stream.rafId = null;
    }
    stream.controller.abort();

    if (!discard) {
      stream.finalize(false);
    }
    setGeneratingState(false);
  }

  function scrollToBottom(force) {
    const feed = document.getElementById('tongan-messages-feed');
    if (!feed) return;
    if (force) autoScrollEnabled = true;
    if (autoScrollEnabled) {
      isProgrammaticScroll = true;
      feed.scrollTop = feed.scrollHeight;
      requestAnimationFrame(() => {
        isProgrammaticScroll = false;
      });
    }
  }

  function appendMessageUI(role, content) {
    const feed = document.getElementById('tongan-messages-feed');
    if (!feed) return null;

    const wrapper = document.createElement('div');
    if (role === 'user') {
      wrapper.className = 'tongan-msg-user-wrap';
      wrapper.innerHTML = `<div class="tongan-msg-user">${chat.escapeHtml(content).replace(/\r?\n/g, '<br>')}</div>`;
    } else {
      wrapper.className = 'tongan-msg-assistant';
      wrapper.innerHTML = `
        <div class="tongan-msg-assistant-avatar">
          <img src="/assets/icons/tongan-pixelart.png" width="26" height="26" alt="" style="width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated;" />
        </div>
        <div class="tongan-msg-assistant-bubble">${renderMd(content)}</div>
      `;
    }

    feed.appendChild(wrapper);
    scrollToBottom(true);
    return wrapper;
  }

  function bindChipButtons(parent) {
    const btns = (parent || document).querySelectorAll('.tongan-chip-btn');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isGenerating) handleUserInput(btn.textContent.trim());
      });
    });
  }

  async function handleUserInput(rawQuery) {
    const query = rawQuery.slice(0, chat.MAX_INPUT_LENGTH).trim();
    if (!query || isGenerating) return;

    const chipsContainer = document.getElementById('tongan-chips-container');
    if (chipsContainer) chipsContainer.style.display = 'none';

    const userMsg = { role: 'user', content: query };
    messages.push(userMsg);
    appendMessageUI('user', query);

    setGeneratingState(true);

    const feed = document.getElementById('tongan-messages-feed');
    const assistantBubble = document.createElement('div');
    assistantBubble.className = 'tongan-msg-assistant';
    assistantBubble.innerHTML = `
      <div class="tongan-msg-assistant-avatar">
        <img src="/assets/icons/tongan-pixelart.png" width="26" height="26" alt="" style="width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated;" />
      </div>
      <div class="tongan-msg-assistant-bubble">
        <div class="tongan-loading-dots" aria-label="Loading response">
          <span class="tongan-dot"></span>
          <span class="tongan-dot"></span>
          <span class="tongan-dot"></span>
        </div>
      </div>
    `;
    feed.appendChild(assistantBubble);
    scrollToBottom(true);

    const bubbleContainer = assistantBubble.querySelector('.tongan-msg-assistant-bubble');
    let fullResponse = '';

    const stream = {
      controller: new AbortController(),
      abortedByUser: false,
      discarded: false,
      finalized: false,
      rafId: null,
      finalize: null
    };
    activeStream = stream;

    function dropPendingUserTurn() {
      if (messages[messages.length - 1] === userMsg) {
        messages.pop();
      }
    }

    function finalize(fallbackOnEmpty) {
      if (stream.finalized || stream.discarded) return;
      stream.finalized = true;
      if (stream.rafId) {
        cancelAnimationFrame(stream.rafId);
        stream.rafId = null;
      }

      if (fullResponse) {
        bubbleContainer.innerHTML = renderMd(fullResponse);
        messages.push({ role: 'assistant', content: fullResponse });
        chat.saveHistory(messages);
      } else if (fallbackOnEmpty) {
        bubbleContainer.innerHTML = renderMd(chat.FALLBACK_EMPTY_REPLY);
        messages.push({ role: 'assistant', content: chat.FALLBACK_EMPTY_REPLY });
        chat.saveHistory(messages);
      } else {
        dropPendingUserTurn();
        assistantBubble.remove();
      }
      scrollToBottom(false);
    }

    stream.finalize = finalize;

    function scheduleRender() {
      if (stream.rafId || stream.finalized || stream.discarded) return;
      stream.rafId = requestAnimationFrame(() => {
        stream.rafId = null;
        if (stream.finalized || stream.discarded) return;
        bubbleContainer.innerHTML = chat.attachCursor(renderMd(fullResponse), CURSOR_HTML);
        scrollToBottom(false);
      });
    }

    try {
      await chat.streamChat(messages, {
        signal: stream.controller.signal,
        onChunk: (chunk) => {
          if (stream.discarded || stream.abortedByUser) return;
          fullResponse += chunk;
          scheduleRender();
        }
      });

      if (stream.discarded || stream.abortedByUser) return;
      finalize(true);
      if (activeStream === stream) {
        activeStream = null;
        setGeneratingState(false);
      }
    } catch (err) {
      if (stream.discarded || stream.abortedByUser) return;
      if (activeStream === stream) {
        activeStream = null;
        setGeneratingState(false);
      }

      if (fullResponse) {
        finalize(false);
        return;
      }

      if (stream.rafId) {
        cancelAnimationFrame(stream.rafId);
        stream.rafId = null;
      }
      stream.finalized = true;
      dropPendingUserTurn();
      bubbleContainer.innerHTML = renderMd(chat.formatError(err));
      scrollToBottom(false);
    }
  }

  function createChatWidget() {
    injectStyles();

    const container = document.createElement('div');
    container.id = 'tongan-assistant-root';
    container.innerHTML = `
      <div id="tongan-chat-window" class="tongan-chat-window" role="dialog" aria-label="Tongan AI chat">
        <div class="tongan-chat-header">
          <div class="tongan-chat-header-title">
            <div class="tongan-header-avatar-box">
              <div class="tongan-header-avatar">
                <img src="/assets/icons/tongan-pixelart.png" width="34" height="34" alt="" style="width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated;" />
              </div>
              <span class="tongan-status-dot"></span>
            </div>
            <span class="tongan-header-title-text">Tongan AI</span>
          </div>

          <div class="tongan-header-actions">
            <button type="button" id="tongan-clear-btn" class="tongan-icon-btn" title="Reset conversation" aria-label="Reset conversation">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
            </button>
            <button type="button" id="tongan-close-btn" class="tongan-icon-btn" title="Close" aria-label="Close chat">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>

        <div id="tongan-messages-feed" class="tongan-chat-feed" role="log" aria-live="polite" aria-label="Chat messages">
          ${welcomeMarkup()}
        </div>

        <form id="tongan-chat-form" class="tongan-chat-input-bar">
          <input type="text" id="tongan-chat-input"
                 maxlength="${chat.MAX_INPUT_LENGTH}"
                 aria-label="Message input"
                 placeholder="Ask me anything..."
                 autocomplete="off"
                 class="tongan-chat-input" />
          <button type="submit" id="tongan-send-btn" aria-label="Send message" class="tongan-send-btn">
            ${SEND_ICON}
          </button>
        </form>

        <div class="tongan-chat-footer">
          <span>Ask about my code or life :)</span>
          <span class="tongan-footer-hint">Esc to close</span>
        </div>
      </div>

      <button type="button" id="tongan-trigger-btn"
              aria-label="Ask AI"
              aria-expanded="false"
              aria-controls="tongan-chat-window"
              class="tongan-trigger-btn">
        <div class="tongan-avatar-box">
          <div class="tongan-trigger-avatar">
            <img src="/assets/icons/tongan-pixelart.png" width="32" height="32" alt="" style="width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated;" />
          </div>
          <span class="tongan-status-dot"></span>
        </div>
        <span class="tongan-trigger-label">Ask AI</span>
      </button>
    `;

    document.body.appendChild(container);
    setupEventListeners();
  }

  function setupEventListeners() {
    const triggerBtn = document.getElementById('tongan-trigger-btn');
    const closeBtn = document.getElementById('tongan-close-btn');
    const clearBtn = document.getElementById('tongan-clear-btn');
    const chatWindow = document.getElementById('tongan-chat-window');
    const form = document.getElementById('tongan-chat-form');
    const input = document.getElementById('tongan-chat-input');
    const feed = document.getElementById('tongan-messages-feed');

    function toggleChat(forceState) {
      const next = typeof forceState === 'boolean' ? forceState : !isOpen;
      if (next === isOpen) return;
      isOpen = next;
      triggerBtn.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) {
        chatWindow.style.display = 'flex';
        triggerBtn.style.display = 'none';
        syncBodyScrollLock();
        input.focus();
        scrollToBottom(true);
      } else {
        chatWindow.style.display = 'none';
        triggerBtn.style.display = 'flex';
        syncBodyScrollLock();
        triggerBtn.focus();
      }
    }

    triggerBtn.addEventListener('click', () => toggleChat(true));
    closeBtn.addEventListener('click', () => toggleChat(false));
    window.addEventListener('resize', syncBodyScrollLock, { passive: true });

    clearBtn.addEventListener('click', () => {
      if (isGenerating || activeStream) stopGeneration(true);
      messages = [];
      chat.saveHistory(messages);
      autoScrollEnabled = true;
      feed.innerHTML = welcomeMarkup();
      bindChipButtons(feed);
      input.focus();
    });

    if (feed) {
      feed.addEventListener('wheel', (e) => {
        if (e.deltaY < 0) {
          autoScrollEnabled = false;
        } else if (feed.scrollHeight - feed.scrollTop - feed.clientHeight <= 40) {
          autoScrollEnabled = true;
        }
      }, { passive: true });

      let touchStartY = 0;
      feed.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches[0]) touchStartY = e.touches[0].clientY;
      }, { passive: true });

      feed.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches[0]) {
          if (e.touches[0].clientY > touchStartY + 10) {
            autoScrollEnabled = false;
          } else if (feed.scrollHeight - feed.scrollTop - feed.clientHeight <= 40) {
            autoScrollEnabled = true;
          }
        }
      }, { passive: true });

      feed.addEventListener('scroll', () => {
        if (isProgrammaticScroll) return;
        const dist = feed.scrollHeight - feed.scrollTop - feed.clientHeight;
        if (dist > 120) autoScrollEnabled = false;
        else if (dist <= 40) autoScrollEnabled = true;
      }, { passive: true });
    }

    bindChipButtons(feed);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (isGenerating) {
        stopGeneration(false);
        return;
      }
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      handleUserInput(text);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) {
        toggleChat(false);
      }
    });

    if (messages.length > 0) {
      const chipsContainer = document.getElementById('tongan-chips-container');
      if (chipsContainer) chipsContainer.style.display = 'none';
      messages.forEach((msg) => appendMessageUI(msg.role, msg.content));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createChatWidget);
  } else {
    createChatWidget();
  }
})();