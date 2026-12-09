/* ReaderController supplies the exit on top-level activity pages in the iPhone app. */
(() => {
  'use strict';
  if (window !== window.top || !/\biPhone\b/i.test(navigator.userAgent) ||
      !window.webkit?.messageHandlers?.kmShell?.postMessage) return;

  // Preserve the header's spacing for the native control and the other actions.
  document.documentElement.classList.add('km-iphone-back');
  const style = document.createElement('style');
  style.textContent = '[data-km-native-back] { visibility: hidden !important; pointer-events: none !important; }';
  document.head.append(style);
})();
