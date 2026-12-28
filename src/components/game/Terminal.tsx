"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

interface TerminalProps {
  title: string;
  /** Short line in the machine's header strip. */
  header: string;
  children: ReactNode;
  onClose: () => void;
}

/**
 * The machine's screen, shown as a modal dialog. The native <dialog> element
 * handles focus trapping and Escape; arrow keys move between options.
 */
export function Terminal({ title, header, children, onClose }: TerminalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-option]")?.focus();
    return () => dialog.close();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const options = [...ref.current!.querySelectorAll<HTMLElement>("[data-option]")];
    const index = options.indexOf(document.activeElement as HTMLElement);
    options[(index + step + options.length) % options.length]?.focus();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="terminal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
      onKeyDown={onKeyDown}
      className="m-auto w-[min(40rem,calc(100vw-1.5rem))] bg-transparent p-1.5 backdrop:bg-ink/60"
    >
      {/* Machine casing */}
      <div className="pixel-frame bg-[#d9d5c8] p-3 sm:p-4">
        <div className="mb-3 flex items-center justify-between px-1 font-pixel text-sm text-charcoal">
          <span>{header}</span>
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="h-2 w-2 bg-accent" />
            <span className="h-2 w-2 bg-[#d9a441]" />
            <span className="h-2 w-2 bg-[#a65348]" />
          </span>
        </div>
        {/* Screen */}
        <div className="terminal-screen max-h-[70dvh] overflow-y-auto px-5 py-5 text-[#dff5e6] sm:px-7 sm:py-6">
          <h2 id="terminal-title" className="font-pixel text-2xl text-white sm:text-3xl">
            {title}
          </h2>
          {children}
          <TerminalOption onClick={onClose}>Step away</TerminalOption>
        </div>
      </div>
    </dialog>
  );
}

const optionClass =
  "group flex w-full items-baseline gap-3 px-2 py-2.5 text-left font-pixel text-lg text-[#8fe0b0] outline-none hover:bg-[#8fe0b0]/15 focus:bg-[#8fe0b0] focus:text-[#12291f]";

interface OptionProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
}

/** One selectable line on a machine's screen: a link when it has an href, otherwise a button. */
export function TerminalOption({ children, href, onClick }: OptionProps) {
  const content = (
    <>
      <span aria-hidden="true" className="opacity-40 group-focus:opacity-100">
        ▸
      </span>
      <span className="min-w-0 break-words">{children}</span>
    </>
  );
  if (!href) {
    return (
      <button type="button" data-option onClick={onClick} className={optionClass}>
        {content}
      </button>
    );
  }
  const external = !href.startsWith("mailto:");
  return (
    <a
      href={href}
      data-option
      className={optionClass}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {content}
      {external ? <span className="sr-only">(opens in a new tab)</span> : null}
    </a>
  );
}
