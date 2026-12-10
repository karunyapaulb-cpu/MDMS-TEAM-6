import {
  useEffect,
  useRef,
} from "react";

const focusableSelector = [
  "button:not([disabled])",
  "a[href]",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export default function useDialogAccessibility<T extends HTMLElement = HTMLElement>(
  open: boolean,
  onClose: () => void,
  canClose = true,
) {
  const dialogRef =
    useRef<T>(null);

  const closeRef = useRef(onClose);

  const canCloseRef = useRef(canClose);

  useEffect(() => {
    closeRef.current = onClose;

    canCloseRef.current = canClose;
  }, [onClose, canClose]);

  useEffect(() => {
    if (!open) return;

    const element = dialogRef.current;
    if (!element) return;
    const dialog = element;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    function getFocusableElements() {
      return Array.from(
        dialog.querySelectorAll<HTMLElement>(
          focusableSelector,
        ),
      ).filter(
        (element) =>
          element.getClientRects().length > 0 &&
          element.tabIndex >= 0,
      );
    }

    const controls = getFocusableElements();
    const initialFocus = controls.find((control) => control.hasAttribute("data-autofocus"))
      ?? controls[0] ?? dialog;

    initialFocus.focus();

    function handleKeyDown(
      event: KeyboardEvent,
    ) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (canCloseRef.current) closeRef.current();

        return;
      }

      if (event.key !== "Tab") return;

      const elements =
        getFocusableElements();

      if (elements.length === 0) {
        event.preventDefault();

        dialog.focus();

        return;
      }

      const first = elements[0];

      const last =
        elements[elements.length - 1];

      const active =
        document.activeElement;

      if (
        event.shiftKey &&
        (
          active === first || active === dialog ||
          !dialog.contains(active)
        )
      ) {
        event.preventDefault();

        last.focus();
      } else if (
        !event.shiftKey &&
        (
          active === last || active === dialog ||
          !dialog.contains(active)
        )
      ) {
        event.preventDefault();

        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);

      document.body.style.overflow =
        previousOverflow;

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open]);

  return dialogRef;
}
