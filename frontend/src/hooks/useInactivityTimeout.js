import { useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook to handle user inactivity timeout
 * @param {Function} onTimeout - Callback function to execute when timeout occurs
 * @param {number} timeout - Timeout duration in milliseconds (default: 1 hour)
 * @param {boolean} enabled - Whether the timeout is enabled
 */
const useInactivityTimeout = (onTimeout, timeout = 3600000, enabled = true) => {
  const timeoutIdRef = useRef(null);
  const warningTimeoutIdRef = useRef(null);

  // Reset the inactivity timer
  const resetTimer = useCallback(() => {
    if (!enabled) return;

    // Clear existing timers
    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current);
    }
    if (warningTimeoutIdRef.current) {
      clearTimeout(warningTimeoutIdRef.current);
    }

    // Set new timeout (1 hour of inactivity)
    timeoutIdRef.current = setTimeout(() => {
      onTimeout();
    }, timeout);

  }, [onTimeout, timeout, enabled]);

  useEffect(() => {
    if (!enabled) {
      // Clear timers if disabled
      if (timeoutIdRef.current) clearTimeout(timeoutIdRef.current);
      if (warningTimeoutIdRef.current) clearTimeout(warningTimeoutIdRef.current);
      return;
    }

    // List of events that indicate user activity
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
      'keydown'
    ];

    // Start the timer initially
    resetTimer();

    // Add event listeners for user activity
    events.forEach(event => {
      window.addEventListener(event, resetTimer);
    });

    // Cleanup function
    return () => {
      // Remove event listeners
      events.forEach(event => {
        window.removeEventListener(event, resetTimer);
      });

      // Clear timers
      if (timeoutIdRef.current) {
        clearTimeout(timeoutIdRef.current);
      }
      if (warningTimeoutIdRef.current) {
        clearTimeout(warningTimeoutIdRef.current);
      }
    };
  }, [resetTimer, enabled]);

  return resetTimer;
};

export default useInactivityTimeout;


