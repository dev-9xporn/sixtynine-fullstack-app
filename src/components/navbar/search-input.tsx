"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  X,
  Loader2,
  ArrowUpLeft,
  Clapperboard,
  User,
  ListMusic,
} from "lucide-react";
import { useRouter } from "next/navigation";

export interface ISuggestionItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  type: "media" | "person" | "playlist";
}

interface SearchInputProps {
  autoFocus?: boolean;
  onSelect?: () => void;
}

// Client-side bounded LRU-style cache for instant repeat suggestion lookups
const suggestionCache = new Map<string, ISuggestionItem[]>();
const MAX_CACHE_ENTRIES = 50;

function extractFirstWord(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return (cleaned.split(" ")[0] || "").slice(0, 40).toLowerCase();
}

/**
 * Search bar with debounced live entity suggestions (videos, models, studios),
 * keyboard navigation, client-side suggestion caching, and route navigation.
 */
export function SearchInput({ autoFocus = false, onSelect }: SearchInputProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<ISuggestionItem[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const searchRef = useRef<HTMLDivElement>(null);
  const suggestionListRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const firstWord = extractFirstWord(searchQuery);

  // Fetch debounced suggestions from API when not already present in cache
  useEffect(() => {
    if (firstWord.length < 2 || suggestionCache.has(firstWord)) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/v1/search/suggestions?q=${encodeURIComponent(firstWord)}&limit=6`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error("Search suggestion request failed");

        const json = await res.json();
        const items: ISuggestionItem[] = Array.isArray(json?.data)
          ? json.data
          : [];

        if (suggestionCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = suggestionCache.keys().next().value;
          if (oldestKey) suggestionCache.delete(oldestKey);
        }
        suggestionCache.set(firstWord, items);

        setSuggestions(items);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Failed to load search suggestions:", error);
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [firstWord]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    setSelectedIndex(-1);
    if (!isFocused) setIsFocused(true);

    const nextWord = extractFirstWord(val);
    if (nextWord.length < 2) {
      setSuggestions([]);
      setIsLoading(false);
    } else if (suggestionCache.has(nextWord)) {
      setSuggestions(suggestionCache.get(nextWord) || []);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setIsFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (selectedIndex >= 0 && suggestionListRef.current) {
      const selectedElement = suggestionListRef.current.children[
        selectedIndex
      ] as HTMLElement;
      if (selectedElement) {
        selectedElement.scrollIntoView({
          block: "nearest",
          behavior: "smooth",
        });
      }
    }
  }, [selectedIndex]);

  const triggerSearch = (queryText: string) => {
    const cleaned = queryText.trim().replace(/\s+/g, " ").slice(0, 80);
    if (cleaned.length < 2) return;

    setIsFocused(false);
    setSelectedIndex(-1);
    if (onSelect) onSelect();

    router.push(`/search?q=${encodeURIComponent(cleaned)}`);
  };

  const handleSelectSuggestion = (item: ISuggestionItem) => {
    setSearchQuery(item.name);
    setIsFocused(false);
    setSelectedIndex(-1);
    if (onSelect) onSelect();

    switch (item.type) {
      case "media":
        router.push(`/watch/${item.slug}`);
        break;
      case "person":
        router.push(`/models/${item.slug}`);
        break;
      case "playlist":
        router.push(`/studios/${item.slug}`);
        break;
      default:
        router.push(`/search?q=${encodeURIComponent(item.name)}`);
        break;
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
      handleSelectSuggestion(suggestions[selectedIndex]);
    } else {
      triggerSearch(searchQuery);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isFocused || suggestions.length === 0) {
      if (e.key === "Escape") {
        setIsFocused(false);
        setSelectedIndex(-1);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1,
      );
    } else if (e.key === "Escape") {
      setIsFocused(false);
      setSelectedIndex(-1);
    }
  };

  const getTypeFallbackIcon = (type: ISuggestionItem["type"]) => {
    switch (type) {
      case "media":
        return (
          <Clapperboard
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-muted-foreground"
          />
        );
      case "person":
        return (
          <User
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-muted-foreground"
          />
        );
      case "playlist":
        return (
          <ListMusic
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-muted-foreground"
          />
        );
      default:
        return (
          <Search
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-muted-foreground"
          />
        );
    }
  };

  const cleanedDisplayQuery = searchQuery.trim().replace(/\s+/g, " ");
  const showDropdown = isFocused && cleanedDisplayQuery.length >= 2;

  return (
    <div className="relative w-full" ref={searchRef}>
      <form
        role="search"
        onSubmit={handleFormSubmit}
        className="relative flex items-center"
      >
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 h-4 w-4 shrink-0 text-muted-foreground"
        />
        <input
          type="search"
          role="combobox"
          maxLength={80}
          autoComplete="off"
          spellCheck={false}
          aria-label="Search videos, actors, studios"
          aria-expanded={showDropdown}
          aria-controls="search-suggestions-listbox"
          aria-autocomplete="list"
          autoFocus={autoFocus}
          placeholder="Search videos, actors, studios..."
          value={searchQuery}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onKeyDown={handleKeyDown}
          className="w-full rounded-full border border-border bg-card py-2 pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground transition-all focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none dark:bg-card/40"
        />
        <div className="absolute right-3 flex items-center gap-1">
          {isLoading && (
            <Loader2
              aria-hidden="true"
              className="h-4 w-4 animate-spin text-muted-foreground"
            />
          )}
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSuggestions([]);
                setSelectedIndex(-1);
                setIsLoading(false);
              }}
              className="inline-flex cursor-pointer items-center justify-center rounded-md p-0.5 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Clear search text"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>

      {/* Suggestions Dropdown Listbox */}
      {showDropdown && (
        <div
          id="search-suggestions-listbox"
          ref={suggestionListRef}
          role="listbox"
          aria-label="Search suggestions"
          className="scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent absolute top-full right-0 left-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-border bg-card py-1.5 shadow-2xl"
        >
          {suggestions.length > 0 ? (
            suggestions.map((item, index) => {
              const isSelected = index === selectedIndex;
              const imgKey = `${item.type}-${item.id}`;
              const hasValidImage = item.imageUrl && !failedImages[imgKey];

              return (
                <button
                  key={imgKey}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelectSuggestion(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left text-sm transition-colors focus:outline-none ${
                    isSelected
                      ? "bg-muted font-medium text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3 truncate">
                    {hasValidImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl!}
                        alt={item.name}
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [imgKey]: true,
                          }))
                        }
                        className="h-7 w-7 shrink-0 rounded-md border border-border/50 object-cover"
                      />
                    ) : (
                      getTypeFallbackIcon(item.type)
                    )}
                    <span className="truncate text-sm text-foreground/90">
                      {item.name}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center">
                    <ArrowUpLeft
                      aria-hidden="true"
                      className="h-4 w-4 text-muted-foreground opacity-60 transition-opacity"
                    />
                  </div>
                </button>
              );
            })
          ) : isLoading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-3 text-center text-sm text-muted-foreground">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              <span>Searching...</span>
            </div>
          ) : (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => triggerSearch(cleanedDisplayQuery)}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
            >
              <div className="flex items-center gap-3 truncate">
                <Search
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                />
                <span className="truncate">
                  Search for &quot;{cleanedDisplayQuery}&quot;
                </span>
              </div>
              <ArrowUpLeft
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-muted-foreground opacity-60"
              />
            </button>
          )}
        </div>
      )}
    </div>
  );
}