import { useRef, useEffect, useCallback } from 'react';

const SWIPE_THRESHOLD = 72;
const SWIPE_LIMIT = 160;

export function isInteractiveSwipeTarget(target, rowControl = null) {
  const control = target?.closest?.('button, input, select, textarea, a, [role="button"]');
  return Boolean(control && control !== rowControl);
}

// A context menu opened by a finger. Chrome on Android fires contextmenu on a long press, which on a
// touch row already enters selection mode (#873); a mouse or trackpad right-click still counts.
export function isTouchContextMenu(event) {
  const e = event?.nativeEvent ?? event;
  return e?.pointerType === 'touch' || Boolean(e?.sourceCapabilities?.firesTouchEvents);
}

export function useSwipeRow({ isMobile, message, onSwipeLeft, onSwipeRight, onLongPress, onTap, rowIsButton = false, animateCommit = false, fadeOnSwipeLeft = false }) {
  const contentRef = useRef(null);
  const commitTimerRef = useRef(null);
  const committingRef = useRef(false);
  const swipeBgLeftRef = useRef(null);
  const swipeBgRightRef = useRef(null);
  const swipeRef = useRef({ active: false, startX: 0, startY: 0, dir: null, x: 0, interactive: false });
  const longPressTimerRef = useRef(null);
  const springBackTimerRef = useRef(null);
  const longPressActivatedRef = useRef(false);
  const tapSuppressTimerRef = useRef(null);
  const latestRef = useRef({});
  // tappedRef is set to true when onTap fires so the subsequent click event can be
  // suppressed — prevents handleSelect from being called twice on the same tap.
  const tappedRef = useRef(false);
  latestRef.current = { message, onSwipeLeft, onSwipeRight, onLongPress, onTap, rowIsButton, animateCommit, fadeOnSwipeLeft };

  const springBack = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    if (springBackTimerRef.current) clearTimeout(springBackTimerRef.current);
    el.style.transition = 'transform 0.25s cubic-bezier(0.25,0.46,0.45,0.94)';
    el.style.transform = 'translateX(0)';
    el.style.opacity = '1';
    el.style.boxShadow = '';
    springBackTimerRef.current = setTimeout(() => {
      springBackTimerRef.current = null;
      if (swipeBgLeftRef.current)  { swipeBgLeftRef.current.style.display = 'none'; swipeBgLeftRef.current.style.opacity = '1'; }
      if (swipeBgRightRef.current) { swipeBgRightRef.current.style.display = 'none'; swipeBgRightRef.current.style.opacity = '1'; }
    }, 260);
  }, []);

  useEffect(() => {
    if (!isMobile) return;
    const el = contentRef.current;
    if (!el) return;

    const showBgs = () => {
      if (swipeBgLeftRef.current)  { swipeBgLeftRef.current.style.display = 'flex'; swipeBgLeftRef.current.style.opacity = '0'; }
      if (swipeBgRightRef.current) { swipeBgRightRef.current.style.display = 'flex'; swipeBgRightRef.current.style.opacity = '0'; }
    };
    const hideBgs = () => {
      if (swipeBgLeftRef.current)  swipeBgLeftRef.current.style.display = 'none';
      if (swipeBgRightRef.current) swipeBgRightRef.current.style.display = 'none';
    };
    const cancelLongPress = () => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    };
    const resetSwipeState = () => {
      swipeRef.current = { active: false, startX: 0, startY: 0, dir: null, x: 0, interactive: false };
    };
    const suppressNextClick = () => {
      if (tapSuppressTimerRef.current) clearTimeout(tapSuppressTimerRef.current);
      tappedRef.current = true;
      tapSuppressTimerRef.current = setTimeout(() => {
        tappedRef.current = false;
        tapSuppressTimerRef.current = null;
      }, 300);
    };

    const onStart = (e) => {
      if (committingRef.current || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (springBackTimerRef.current) {
        clearTimeout(springBackTimerRef.current);
        springBackTimerRef.current = null;
      }
      longPressActivatedRef.current = false;
      const interactive = isInteractiveSwipeTarget(e.target, latestRef.current.rowIsButton ? el : null);
      swipeRef.current = { active: false, startX: t.clientX, startY: t.clientY, dir: null, x: 0, interactive };
      showBgs();
      if (!interactive && latestRef.current.onLongPress) {
        longPressTimerRef.current = setTimeout(() => {
          longPressTimerRef.current = null;
          longPressActivatedRef.current = true;
          springBack();
          latestRef.current.onLongPress?.(latestRef.current.message.id);
        }, 500);
      }
    };

    const onMove = (e) => {
      const s = swipeRef.current;
      if (committingRef.current || s.interactive || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - s.startX;
      const dy = t.clientY - s.startY;
      if (!s.dir) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        cancelLongPress();
        s.dir = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
      }
      if (s.dir === 'v') return;
      if ((dx < 0 && !latestRef.current.onSwipeLeft) || (dx > 0 && !latestRef.current.onSwipeRight)) {
        s.active = false;
        s.x = 0;
        springBack();
        return;
      }
      e.preventDefault();
      s.active = true;
      s.x = Math.max(-SWIPE_LIMIT, Math.min(SWIPE_LIMIT, dx));
      el.style.transition = 'none';
      el.style.transform = `translateX(${s.x}px)`;
      const progress = Math.min(Math.abs(s.x) / SWIPE_THRESHOLD, 1);
      const iconScale = 0.7 + 0.3 * progress;
      if (swipeBgLeftRef.current) swipeBgLeftRef.current.style.opacity = '0';
      if (swipeBgRightRef.current) swipeBgRightRef.current.style.opacity = '0';
      if (s.x > 0 && swipeBgLeftRef.current) {
        swipeBgLeftRef.current.style.opacity = String(0.3 + 0.7 * progress);
        const icon = swipeBgLeftRef.current.querySelector('svg');
        if (icon) icon.style.transform = `scale(${iconScale})`;
      } else if (s.x < 0 && swipeBgRightRef.current) {
        swipeBgRightRef.current.style.opacity = String(0.3 + 0.7 * progress);
        const icon = swipeBgRightRef.current.querySelector('svg');
        if (icon) icon.style.transform = `scale(${iconScale})`;
      }
      el.style.boxShadow = progress > 0.1 ? `0 4px 20px rgba(0,0,0,${0.3 * progress})` : '';
    };

    const onEnd = () => {
      if (committingRef.current) return;
      cancelLongPress();
      const s = swipeRef.current;
      if (!s.active) {
        const wasTap = !s.dir && !s.interactive;
        resetSwipeState();
        hideBgs();
        // Fire onTap immediately on touchend instead of waiting for the synthesized
        // click — eliminates any browser tap-delay and ensures the optimistic
        // mark-as-read update happens before back navigation can race against it.
        // Only true taps should navigate; vertical scrolls and aborted horizontal
        // drags must not open rows while the user is just swiping around.
        // Skip if a long press just activated (entering selection mode) so we don't
        // also navigate while React is still re-rendering the selection state.
        if (wasTap && latestRef.current.onTap && !longPressActivatedRef.current) {
          suppressNextClick();
          latestRef.current.onTap(latestRef.current.message);
        }
        return;
      }
      const x = s.x;
      resetSwipeState();
      // A dismissal can opt into completion on one side ('left'/'right') or
      // both (true). Other actions spring back immediately, without waiting
      // for their asynchronous work. Capture the action before any rerender.
      const action = x < -SWIPE_THRESHOLD ? latestRef.current.onSwipeLeft
        : x > SWIPE_THRESHOLD ? latestRef.current.onSwipeRight : null;
      const completion = latestRef.current.animateCommit;
      const animateAction = completion === true || completion === (x < 0 ? 'left' : 'right');
      if (action && animateAction) {
        suppressNextClick();
        committingRef.current = true;
        const message = latestRef.current.message;
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        el.style.transition = reduced ? 'none' : 'transform 180ms ease-in, opacity 180ms ease-in';
        // Completion must obey the same stop as dragging. Only an archive
        // dismisses the card; marking read returns it without making it vanish.
        el.style.transform = `translateX(${Math.sign(x) * SWIPE_LIMIT}px)`;
        el.style.opacity = x < 0 && latestRef.current.fadeOnSwipeLeft ? '0' : '1';
        commitTimerRef.current = setTimeout(async () => {
          commitTimerRef.current = null;
          try { await action(message); }
          finally { committingRef.current = false; springBack(); }
        }, reduced ? 0 : 180);
      } else {
        springBack();
        if (action) { suppressNextClick(); action(latestRef.current.message); }
      }
    };

    const onCancel = () => {
      cancelLongPress();
      resetSwipeState();
      longPressActivatedRef.current = false;
      springBack();
    };

    const bgLeft = swipeBgLeftRef.current;
    const bgRight = swipeBgRightRef.current;
    el.style.touchAction = 'pan-y';
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd, { passive: true });
    el.addEventListener('touchcancel', onCancel, { passive: true });
    return () => {
      cancelLongPress();
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      committingRef.current = false;
      if (tapSuppressTimerRef.current) {
        clearTimeout(tapSuppressTimerRef.current);
        tapSuppressTimerRef.current = null;
      }
      tappedRef.current = false;
      if (springBackTimerRef.current) {
        clearTimeout(springBackTimerRef.current);
        springBackTimerRef.current = null;
      }
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onCancel);
      el.style.touchAction = '';
      el.style.transform = 'translateX(0)';
      el.style.transition = '';
      el.style.opacity = '';
      el.style.boxShadow = '';
      if (bgLeft)  bgLeft.style.display = 'none';
      if (bgRight) bgRight.style.display = 'none';
    };
  }, [isMobile, springBack]);

  return { contentRef, swipeBgLeftRef, swipeBgRightRef, springBack, tappedRef };
}
