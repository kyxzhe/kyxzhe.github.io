"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

export type SortMode = "newest" | "oldest" | "az" | "za";

function useCollectionState() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const scrollPosition = useRef<number | null>(null);

  return {
    activeCategory, setActiveCategory, viewMode, setViewMode, sortMode, setSortMode,
    selectedTopics, setSelectedTopics, selectedYears, setSelectedYears, scrollPosition,
  };
}

const CollectionContext = createContext<ReturnType<typeof useCollectionState> | null>(null);

// The route layout survives navigation to a detail page, but not leaving the collection.
export function CollectionProvider({ children }: { children: ReactNode }) {
  const state = useCollectionState();
  return <CollectionContext.Provider value={state}>{children}</CollectionContext.Provider>;
}

export function useCollection() {
  const state = useContext(CollectionContext);
  if (!state) throw new Error("Missing CollectionProvider");
  const { scrollPosition } = state;
  const [panel, setPanel] = useState<"filter" | "sort" | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (scrollPosition.current === null) return;
    const frame = requestAnimationFrame(() => {
      window.scrollTo(0, scrollPosition.current ?? 0);
      scrollPosition.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [scrollPosition]);

  const closePanel = () => {
    toolbarRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
    setPanel(null);
  };

  useEffect(() => {
    if (!panel) return;
    const inputs = toolbarRef.current?.querySelectorAll<HTMLInputElement>(
      panel === "sort" ? 'input[type="radio"]:checked' : 'input[type="checkbox"]'
    );
    Array.from(inputs ?? []).find(input => input.getClientRects().length)?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePanel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [panel]);

  return {
    ...state, toolbarRef, closePanel, setPanel,
    filterOpen: panel === "filter",
    sortOpen: panel === "sort",
    filterCount: state.selectedTopics.length + state.selectedYears.length,
    rememberScroll: () => { scrollPosition.current = window.scrollY; },
  };
}

// Keep text above the stretched link so dragging selects text instead of the URL.
export function followCardLink(event: MouseEvent<HTMLElement>) {
  if (!(event.target instanceof Element) || event.target.closest("a")) return;
  const article = event.target.closest("article");
  if (!article || !window.getSelection()?.isCollapsed) return;
  const link = article.querySelector<HTMLAnchorElement>(":scope > a");
  if (link) link.dispatchEvent(new window.MouseEvent("click", event.nativeEvent));
}
