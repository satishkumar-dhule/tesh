"use client";

import * as React from "react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import {
  Search,
  FileText,
  Code,
  Mic,
  ClipboardList,
  Layers,
} from "lucide-react";
import type { SearchResult, SearchResultType } from "@/types/search";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (query: string) => void;
  results: SearchResult[];
  isLoading: boolean;
  onSelect?: (result: SearchResult) => void;
}

const typeIcons: Record<SearchResultType, React.ReactNode> = {
  flashcard: <FileText className="h-4 w-4" aria-hidden="true" />,
  question: <ClipboardList className="h-4 w-4" aria-hidden="true" />,
  coding: <Code className="h-4 w-4" aria-hidden="true" />,
  voice: <Mic className="h-4 w-4" aria-hidden="true" />,
  exam: <Layers className="h-4 w-4" aria-hidden="true" />,
};

const typeLabels: Record<SearchResultType, string> = {
  flashcard: "Flashcard",
  question: "Question",
  coding: "Coding",
  voice: "Voice",
  exam: "Exam",
};

const typeColors: Record<
  SearchResultType,
  "default" | "secondary" | "outline"
> = {
  flashcard: "default",
  question: "secondary",
  coding: "outline",
  voice: "secondary",
  exam: "default",
};

function groupResultsByType(
  results: SearchResult[],
): Record<string, SearchResult[]> {
  return results.reduce(
    (acc, result) => {
      const key = result.type;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(result);
      return acc;
    },
    {} as Record<string, SearchResult[]>,
  );
}

export function SearchModal({
  isOpen,
  onClose,
  onSearch,
  results,
  isLoading,
  onSelect,
}: SearchModalProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (!isOpen) {
          inputRef.current?.focus();
        }
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  const groupedResults = React.useMemo(() => {
    return groupResultsByType(results);
  }, [results]);

  const renderResults = () => {
    if (isLoading) {
      return (
        <div
          className="flex items-center justify-center py-8"
          role="status"
          aria-live="polite"
        >
          <Spinner className="h-6 w-6" />
          <span className="ml-2 text-sm text-muted-foreground">
            Searching...
          </span>
        </div>
      );
    }

    if (results.length === 0) {
      return (
        <CommandEmpty>
          <div className="py-6 text-center" role="status">
            <Search
              className="mx-auto h-12 w-12 text-muted-foreground/50"
              aria-hidden="true"
            />
            <p className="mt-4 text-sm text-muted-foreground">
              No results found. Try a different search term.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Press Escape to close
            </p>
          </div>
        </CommandEmpty>
      );
    }

    return Object.entries(groupedResults).map(([type, items]) => (
      <CommandGroup
        key={type}
        heading={
          <div className="flex items-center gap-2">
            {typeIcons[type as SearchResultType]}
            <span>{typeLabels[type as SearchResultType]}s</span>
            <Badge variant="secondary" className="text-xs">
              {items.length}
            </Badge>
          </div>
        }
      >
        {items.map((result) => (
          <CommandItem
            key={result.id}
            value={`${result.type}-${result.id}`}
            onSelect={() => {
              if (onSelect) {
                onSelect(result);
              } else {
                onClose();
              }
            }}
            className="flex items-start gap-3 py-3 cursor-pointer"
          >
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted"
              aria-hidden="true"
            >
              {typeIcons[result.type]}
            </div>
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <span className="text-sm font-medium truncate">
                {result.title}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {result.preview}
              </span>
            </div>
            <Badge
              variant={typeColors[result.type]}
              className="shrink-0 text-xs"
            >
              {typeLabels[result.type]}
            </Badge>
          </CommandItem>
        ))}
      </CommandGroup>
    ));
  };

  return (
    <CommandDialog open={isOpen} onOpenChange={handleOpenChange}>
      <CommandInput
        ref={inputRef}
        placeholder="Search flashcards, questions, coding challenges..."
        className="h-12"
        onValueChange={onSearch}
        aria-label="Search content"
      />
      <CommandList ref={listRef} className="max-h-[400px]">
        {renderResults()}
      </CommandList>
    </CommandDialog>
  );
}
