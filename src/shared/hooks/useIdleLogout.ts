import {
  useEffect,
  useRef,
} from "react";

export const activityKey = (userId: number) => `mdms-last-activity:${userId}`;

export default function useIdleLogout(
  userId: number | undefined,
  timeoutMinutes: number,
  onExpire: () => void,
) {
  const callback = useRef(onExpire);

  const expired = useRef(false);

  useEffect(() => {
    callback.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (userId == null) {
      expired.current = false;
      return;
    }

    const key = activityKey(userId);
    const timeoutMs =
      Math.max(1, timeoutMinutes) * 60 * 1000;

    let lastActivity = Number(
      localStorage.getItem(key),
    );

    if (
      !Number.isFinite(lastActivity) ||
      lastActivity <= 0 ||
      lastActivity > Date.now()
    ) {
      lastActivity = Date.now();

      localStorage.setItem(
        key,
        String(lastActivity),
      );
    }

    let lastWrite = 0;

    const expire = () => {
      if (expired.current) return;

      expired.current = true;

      callback.current();
    };

    const check = () => {
      if (expired.current) return;

      const stored = Number(
        localStorage.getItem(key),
      );

      if (stored > lastActivity && stored <= Date.now()) {
        lastActivity = stored;
      }

      if (
        Date.now() - lastActivity >= timeoutMs
      ) {
        expire();
      }
    };

    const handleActivity = () => {
      if (expired.current) return;

      check();

      if (expired.current) return;

      const now = Date.now();

      lastActivity = now;

      if (now - lastWrite >= 1000) {
        localStorage.setItem(
          key,
          String(now),
        );

        lastWrite = now;
      }
    };

    const events = [
      "pointerdown",
      "pointermove",
      "keydown",
      "touchstart",
      "scroll",
    ] as const;

    events.forEach((event) => {
      window.addEventListener(
        event,
        handleActivity,
        { passive: true },
      );
    });

    window.addEventListener(
      "storage",
      check,
    );

    window.addEventListener(
      "focus",
      check,
    );

    document.addEventListener(
      "visibilitychange",
      check,
    );

    const timer = window.setInterval(
      check,
      1000,
    );

    check();

    return () => {
      window.clearInterval(timer);

      events.forEach((event) => {
        window.removeEventListener(
          event,
          handleActivity,
        );
      });

      window.removeEventListener(
        "storage",
        check,
      );

      window.removeEventListener(
        "focus",
        check,
      );

      document.removeEventListener(
        "visibilitychange",
        check,
      );
    };
  }, [userId, timeoutMinutes]);
}
