import { useEffect, useRef, useState } from "preact/hooks";
import { CLAUSURA_PLAYOFFS } from "./clausura-2026";
import "./clausura-shortcut.css";

export function ClausuraShortcut() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const option = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (root.current?.contains(document.activeElement)) trigger.current?.focus();
      setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return <div class="clausura-shortcut" ref={root}
    onPointerEnter={event => { if (event.pointerType === "mouse") setOpen(true); }}
    onPointerLeave={event => {
      if (event.pointerType === "mouse" && document.activeElement !== option.current) setOpen(false);
    }}
    onFocusOut={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
    <button type="button" ref={trigger} aria-expanded={open} aria-controls="clausura-shortcut-links"
      onClick={event => {
        if (event instanceof PointerEvent && event.pointerType === "mouse") setOpen(true);
        else setOpen(value => !value);
      }}>
      <span aria-hidden="true">🏆</span> Torneo Clausura
      <span class="clausura-chevron" aria-hidden="true" />
    </button>
    <div class="clausura-shortcut-popup" id="clausura-shortcut-links" hidden={!open}>
      <a ref={option} href={CLAUSURA_PLAYOFFS} onClick={() => setOpen(false)}>
        Cuadro de playoffs <span aria-hidden="true">↗</span>
      </a>
    </div>
  </div>;
}
