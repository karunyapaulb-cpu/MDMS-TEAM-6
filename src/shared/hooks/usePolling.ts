import { POLLING_INTERVAL } from "../constants/appConstants";
import {
  useEffect,
  useRef,
} from "react";

export default function usePolling(
  callback: () => void,
  interval: number = POLLING_INTERVAL.LIVE,
  enabled = true,
) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;

    const timer = window.setInterval(() => {
      // Avoid unnecessary requests when
      // the browser tab is hidden.
      if (document.visibilityState !== "visible") {
        return;
      }

      callbackRef.current();
    }, interval);

    return () => {
      window.clearInterval(timer);
    };
  }, [interval, enabled]);
}
