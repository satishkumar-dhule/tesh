import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { channels, techChannels, certChannels } from "@/data/channels";
import { questions as staticQuestions } from "@/data/questions";
import { flashcards as staticFlashcards } from "@/data/flashcards";
import { examQuestions as staticExam } from "@/data/exam";
import { voicePrompts as staticVoice } from "@/data/voicePractice";
import { codingChallenges as staticCoding } from "@/data/coding";
import { useGeneratedContent } from "@/hooks/useGeneratedContent";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useSearchShortcut } from "@/hooks/useSearchShortcut";
import { QAPage } from "@/pages/QAPage";
import { FlashcardsPage } from "@/pages/FlashcardsPage";
import { MockExamPage } from "@/pages/MockExamPage";
import { VoicePracticePage } from "@/pages/VoicePracticePage";
import { CodingPage } from "@/pages/CodingPage";
import { OnboardingModal } from "@/components/OnboardingModal";
import { SearchModal } from "@/components/SearchModal";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Sun, Moon, Search } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import type { SearchResult } from "@/types/search";

type Section = "qa" | "flashcards" | "exam" | "voice" | "coding";

const LS_KEYS = {
  selectedIds: "devprep:selectedIds",
  channelId: "devprep:channelId",
  theme: "devprep:theme",
  section: "devprep:section",
  channelTypeFilter: "devprep:channelTypeFilter",
} as const;

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function OctocatLogo({
  size = 22,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      fill="currentColor"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export default function App() {
  const { generated, loading } = useGeneratedContent();
  const analytics = useAnalytics();
  const visitStartRef = useRef<{
    channelId: string;
    section: string;
    time: number;
  } | null>(null);

  // Merge static + generated content (deduplicate by id)
  const allQuestions = useMemo(() => {
    const gen = (generated.question ?? []) as typeof staticQuestions;
    const existingIds = new Set(staticQuestions.map((q) => q.id));
    return [...staticQuestions, ...gen.filter((q) => !existingIds.has(q.id))];
  }, [generated.question]);

  const allFlashcards = useMemo(() => {
    const gen = (generated.flashcard ?? []) as typeof staticFlashcards;
    const existingIds = new Set(staticFlashcards.map((f) => f.id));
    return [...staticFlashcards, ...gen.filter((f) => !existingIds.has(f.id))];
  }, [generated.flashcard]);

  const allExam = useMemo(() => {
    const gen = (generated.exam ?? []) as typeof staticExam;
    const existingIds = new Set(staticExam.map((e) => e.id));
    return [...staticExam, ...gen.filter((e) => !existingIds.has(e.id))];
  }, [generated.exam]);

  const allVoice = useMemo(() => {
    const gen = (generated.voice ?? []) as typeof staticVoice;
    const existingIds = new Set(staticVoice.map((v) => v.id));
    return [...staticVoice, ...gen.filter((v) => !existingIds.has(v.id))];
  }, [generated.voice]);

  const allCoding = useMemo(() => {
    const gen = (generated.coding ?? []) as typeof staticCoding;
    const existingIds = new Set(staticCoding.map((c) => c.id));
    return [...staticCoding, ...gen.filter((c) => !existingIds.has(c.id))];
  }, [generated.coding]);

  const [theme, setTheme] = useState<"dark" | "light">(() =>
    lsGet<"dark" | "light">(LS_KEYS.theme, "dark"),
  );
  const [channelId, setChannelId] = useState<string>(() =>
    lsGet(LS_KEYS.channelId, "javascript"),
  );
  const [section, setSection] = useState<Section>(() =>
    lsGet<Section>(LS_KEYS.section, "qa"),
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    const arr = lsGet<string[]>(LS_KEYS.selectedIds, []);
    return arr.length > 0 ? new Set(arr) : new Set<string>();
  });
  const [showOnboarding, setShowOnboarding] = useState(
    () => lsGet<string[]>(LS_KEYS.selectedIds, []).length === 0,
  );

  const [channelTypeFilter, setChannelTypeFilter] = useState<"tech" | "cert">(
    () =>
      lsGet<"tech" | "cert">(
        LS_KEYS.channelTypeFilter,
        (() => {
          const arr = lsGet<string[]>(LS_KEYS.selectedIds, []);
          const certIds = arr.filter((id) => {
            const ch = channels.find((c) => c.id === id);
            return ch?.type === "cert";
          });
          return certIds.length > 0 ? "cert" : "tech";
        })(),
      ),
  );

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchQueryRef = useRef<string>("");

  const openSearchRef = useRef(() => {
    setIsSearchOpen(true);
  });
  useSearchShortcut(openSearchRef.current);

  useEffect(() => {
    if (isSearchOpen) {
      analytics.trackSearchOpened();
    }
  }, [isSearchOpen, analytics]);

  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);
      searchQueryRef.current = query;

      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      if (!query.trim()) {
        setSearchResults([]);
        setSearchLoading(false);
        return;
      }

      setSearchLoading(true);

      searchTimeoutRef.current = setTimeout(async () => {
        const currentQuery = searchQueryRef.current;
        try {
          const response = await fetch(
            `/api/search?q=${encodeURIComponent(currentQuery)}`,
          );
          if (response.ok && searchQueryRef.current === currentQuery) {
            const data = await response.json();
            setSearchResults(data.data || []);
            analytics.trackSearchQuery(currentQuery);
          }
        } catch {
          if (searchQueryRef.current === currentQuery) {
            setSearchResults([]);
          }
        } finally {
          if (searchQueryRef.current === currentQuery) {
            setSearchLoading(false);
          }
        }
      }, 300);
    },
    [analytics],
  );

  const handleSearchResultSelect = useCallback(
    (result: SearchResult) => {
      const typeToSection: Record<string, Section> = {
        flashcard: "flashcards",
        question: "qa",
        coding: "coding",
        voice: "voice",
        exam: "exam",
      };

      const newSection = typeToSection[result.type] || "qa";
      analytics.trackSearchResultSelected(searchQuery, result.type, result.id);
      setSection(newSection);
      setIsSearchOpen(false);
      setSearchQuery("");
      setSearchResults([]);
    },
    [analytics, searchQuery],
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    lsSet(LS_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    lsSet(LS_KEYS.channelId, channelId);
  }, [channelId]);
  useEffect(() => {
    lsSet(LS_KEYS.section, section);
  }, [section]);
  useEffect(() => {
    lsSet(LS_KEYS.selectedIds, [...selectedIds]);
  }, [selectedIds]);
  useEffect(() => {
    lsSet(LS_KEYS.channelTypeFilter, channelTypeFilter);
  }, [channelTypeFilter]);

  useEffect(() => {
    if (visitStartRef.current) {
      const duration = Date.now() - visitStartRef.current.time;
      analytics.trackVisitedQuest(
        visitStartRef.current.channelId,
        visitStartRef.current.section,
        duration,
      );
    }
    visitStartRef.current = { channelId, section, time: Date.now() };
  }, [channelId, section, analytics]);

  const ch = channels.find((c) => c.id === channelId) || channels[0];

  const filteredQuestions = useMemo(() => {
    const filter = ch?.tagFilter;
    if (!filter) return allQuestions;
    return allQuestions.filter((q) => q.tags.some((t) => filter.includes(t)));
  }, [ch]);

  const filteredFlashcards = useMemo(() => {
    const filter = ch?.tagFilter;
    if (!filter) return allFlashcards;
    return allFlashcards.filter((f) => f.tags.some((t) => filter.includes(t)));
  }, [ch]);

  const flashcardCategories = useMemo(
    () => [...new Set(filteredFlashcards.map((f) => f.category))],
    [filteredFlashcards],
  );

  const filteredExamQs = useMemo(
    () => allExam.filter((q) => q.channelId === channelId),
    [allExam, channelId],
  );

  const filteredVoicePs = useMemo(
    () => allVoice.filter((p) => p.channelId === channelId),
    [allVoice, channelId],
  );

  const filteredCoding = useMemo(() => {
    const filter = ch?.tagFilter;
    if (!filter) return allCoding;
    return allCoding.filter(
      (c) =>
        c.tags.some((t) => filter.includes(t)) || c.channelId === channelId,
    );
  }, [ch, channelId]);

  const handleChannelSwitch = (id: string) => {
    const newCh = channels.find((c) => c.id === id);
    if (!newCh) return;
    setChannelId(id);
    const newFilter = newCh?.tagFilter;
    const newExam = allExam.filter((q) => q.channelId === id);
    const newVoice = allVoice.filter((p) => p.channelId === id);
    const newQs = newFilter
      ? allQuestions.filter((q) => q.tags.some((t) => newFilter.includes(t)))
      : allQuestions;
    const newFc = newFilter
      ? allFlashcards.filter((f) => f.tags.some((t) => newFilter.includes(t)))
      : allFlashcards;
    const newCode = newFilter
      ? allCoding.filter(
          (c) =>
            c.tags.some((t) => newFilter.includes(t)) || c.channelId === id,
        )
      : allCoding;

    const counts: Record<Section, number> = {
      qa: newQs.length,
      flashcards: newFc.length,
      exam: newExam.length,
      voice: newVoice.length,
      coding: newCode.length,
    };
    if (counts[section] === 0) {
      const preferred: Section[] = [
        "coding",
        "exam",
        "voice",
        "flashcards",
        "qa",
      ];
      const fallback = preferred.find((s) => counts[s] > 0);
      if (fallback) setSection(fallback);
    }
  };

  const handleOnboardingDone = (ids: Set<string>) => {
    setSelectedIds(ids);
    setShowOnboarding(false);
    const firstId = [...ids][0];
    if (firstId) handleChannelSwitch(firstId);

    const selectedChs = channels.filter((c) => ids.has(c.id));
    const techIds = selectedChs
      .filter((c) => c.type === "tech")
      .map((c) => c.id);
    const certIds = selectedChs
      .filter((c) => c.type === "cert")
      .map((c) => c.id);

    console.log("Tracking onboarding - techIds:", techIds, "certIds:", certIds);

    if (techIds.length > 0) {
      analytics.trackSignedUpTechChannels(techIds);
    }
    if (certIds.length > 0) {
      analytics.trackSignedUpCerts(certIds);
    }
  };

  const selectedChannels = useMemo(
    () => channels.filter((c) => selectedIds.has(c.id)),
    [selectedIds],
  );
  const selectedTechChannels = selectedChannels.filter(
    (c) => c.type === "tech",
  );
  const selectedCertChannels = selectedChannels.filter(
    (c) => c.type === "cert",
  );

  useEffect(() => {
    const availableChannels =
      channelTypeFilter === "tech"
        ? selectedTechChannels
        : selectedCertChannels;
    if (availableChannels.length === 0) {
      const fallbackFilter = channelTypeFilter === "tech" ? "cert" : "tech";
      const fallbackChannels =
        fallbackFilter === "tech" ? selectedTechChannels : selectedCertChannels;
      if (fallbackChannels.length > 0) {
        setChannelTypeFilter(fallbackFilter);
      }
      return;
    }
    const currentChannel = availableChannels.find((c) => c.id === channelId);
    if (!currentChannel) {
      handleChannelSwitch(availableChannels[0].id);
    }
  }, [
    channelTypeFilter,
    selectedTechChannels,
    selectedCertChannels,
    channelId,
    handleChannelSwitch,
  ]);

  const sectionCounts: Record<Section, number> = {
    qa: filteredQuestions.length,
    flashcards: filteredFlashcards.length,
    exam: filteredExamQs.length,
    voice: filteredVoicePs.length,
    coding: filteredCoding.length,
  };

  const sectionTabs: { id: Section; label: string; emoji: string }[] = [
    { id: "qa", label: "Q&A", emoji: "📖" },
    { id: "flashcards", label: "Flashcards", emoji: "🃏" },
    { id: "coding", label: "Coding", emoji: "💻" },
    { id: "exam", label: "Mock Exam", emoji: "📝" },
    { id: "voice", label: "Voice", emoji: "🎤" },
  ];

  if (showOnboarding) {
    return (
      <>
        <div className="h-screen flex flex-col overflow-hidden">
          <div className="flex-1 flex items-center justify-center bg-background" />
        </div>
        <OnboardingModal onDone={handleOnboardingDone} theme={theme} />
      </>
    );
  }

  return (
    <div
      className="h-screen flex flex-col overflow-hidden bg-background text-foreground relative"
      data-testid="app-root"
    >
      {/* Header */}
      <div
        className="flex-shrink-0 flex items-center justify-between px-4 border-b border-border"
        style={{
          height: 52,
          background: theme === "dark" ? "#010409" : "#f6f8fa",
        }}
        data-testid="header"
      >
        <div className="flex items-center gap-2">
          <OctocatLogo className="text-foreground" />
          <span className="text-base font-bold text-foreground">DevPrep</span>
          <span className="text-border text-xl font-light mx-0.5">/</span>
          {ch && (
            <div className="flex items-center gap-1.5">
              <span className="text-sm text-foreground">
                {ch.emoji} {ch.name}
              </span>
              {ch.certCode && (
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{
                    color: ch.color,
                    background: ch.color + "20",
                    border: `1px solid ${ch.color}44`,
                  }}
                >
                  {ch.certCode}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            data-testid="search-button"
            onClick={openSearchRef.current}
            className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            title="Search (Cmd+K)"
          >
            <Search size={16} />
          </button>
          <button
            data-testid="theme-toggle"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>

      {/* Channel bar */}
      <div
        className="flex-shrink-0 flex items-center border-b border-border px-4 overflow-x-auto gap-1"
        style={{
          height: 44,
          background: theme === "dark" ? "#010409" : "#f6f8fa",
        }}
        data-testid="channel-bar"
      >
        {(selectedTechChannels.length > 0 ||
          selectedCertChannels.length > 0) && (
          <div className="flex items-center shrink-0 border border-border rounded-md overflow-hidden mr-1">
            <button
              onClick={() => setChannelTypeFilter("tech")}
              disabled={selectedTechChannels.length === 0}
              className={`px-2 py-1 text-[11px] font-semibold transition-colors ${
                channelTypeFilter === "tech"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent"
              } ${selectedTechChannels.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              Tech
            </button>
            <button
              onClick={() => setChannelTypeFilter("cert")}
              disabled={selectedCertChannels.length === 0}
              className={`px-2 py-1 text-[11px] font-semibold transition-colors ${
                channelTypeFilter === "cert"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent"
              } ${selectedCertChannels.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              Cert
            </button>
          </div>
        )}
        {channelTypeFilter === "tech" &&
          selectedTechChannels.length === 0 &&
          selectedCertChannels.length > 0 && (
            <span className="text-xs text-muted-foreground shrink-0">
              No tech channels.{" "}
              <button
                onClick={() => setShowOnboarding(true)}
                className="text-primary underline hover:no-underline"
              >
                Add channels
              </button>
            </span>
          )}
        {channelTypeFilter === "cert" &&
          selectedCertChannels.length === 0 &&
          selectedTechChannels.length > 0 && (
            <span className="text-xs text-muted-foreground shrink-0">
              No cert channels.{" "}
              <button
                onClick={() => setShowOnboarding(true)}
                className="text-primary underline hover:no-underline"
              >
                Add channels
              </button>
            </span>
          )}
        {channelTypeFilter === "tech" &&
          selectedTechChannels.map((c) => (
            <button
              key={c.id}
              data-testid={`channel-tab-${c.id}`}
              onClick={() => handleChannelSwitch(c.id)}
              className="flex items-center gap-1.5 px-2.5 h-11 text-sm font-medium shrink-0 transition-all"
              style={{
                borderBottom: `2px solid ${channelId === c.id ? c.color : "transparent"}`,
                fontWeight: channelId === c.id ? 600 : 400,
              }}
            >
              <span
                className={
                  channelId === c.id
                    ? "text-foreground"
                    : "text-muted-foreground"
                }
              >
                {c.emoji}
              </span>
              <span
                className={
                  channelId === c.id
                    ? "text-foreground"
                    : "text-muted-foreground"
                }
              >
                {c.shortName}
              </span>
            </button>
          ))}
        {channelTypeFilter === "cert" &&
          selectedCertChannels.map((c) => (
            <button
              key={c.id}
              data-testid={`channel-tab-${c.id}`}
              onClick={() => handleChannelSwitch(c.id)}
              className="flex items-center gap-1.5 px-2.5 h-11 text-sm shrink-0 transition-all"
              style={{
                borderBottom: `2px solid ${channelId === c.id ? c.color : "transparent"}`,
                fontWeight: channelId === c.id ? 600 : 400,
              }}
            >
              <span
                className={
                  channelId === c.id
                    ? "text-foreground"
                    : "text-muted-foreground"
                }
              >
                {c.emoji}
              </span>
              <span
                className={
                  channelId === c.id
                    ? "text-foreground"
                    : "text-muted-foreground"
                }
              >
                {c.shortName}
              </span>
              {c.certCode && (
                <span
                  className="text-[9px] font-bold px-1 py-0.5 rounded-full"
                  style={{
                    color: c.color,
                    background: c.color + "25",
                    border: `1px solid ${c.color}44`,
                  }}
                >
                  {c.certCode}
                </span>
              )}
            </button>
          ))}
        <button
          data-testid="edit-tracks-btn"
          onClick={() => setShowOnboarding(true)}
          className="ml-2 shrink-0 text-[11px] font-semibold text-primary px-2 py-0.5 rounded-full border border-dashed border-border hover:bg-accent transition-colors"
        >
          + Edit
        </button>
      </div>

      {/* Section tabs */}
      <div
        className="flex-shrink-0 flex items-center border-b border-border px-4 gap-0.5 bg-background overflow-x-auto"
        style={{ height: 44 }}
        data-testid="section-tabs"
      >
        {sectionTabs.map((tab) => (
          <button
            key={tab.id}
            data-testid={`section-tab-${tab.id}`}
            onClick={() => setSection(tab.id)}
            className="flex items-center gap-1.5 px-3 h-11 text-sm transition-all shrink-0"
            style={{
              borderBottom: `2px solid ${section === tab.id ? "hsl(var(--chart-3))" : "transparent"}`,
              fontWeight: section === tab.id ? 600 : 400,
            }}
          >
            <span
              className={
                section === tab.id ? "text-foreground" : "text-muted-foreground"
              }
            >
              {tab.emoji} {tab.label}
            </span>
            {sectionCounts[tab.id] > 0 && (
              <span
                className="text-[10px] font-bold px-1.5 rounded-full"
                style={{
                  background:
                    section === tab.id
                      ? "hsl(var(--chart-3) / 0.2)"
                      : "hsl(var(--muted))",
                  color:
                    section === tab.id
                      ? "hsl(var(--chart-3))"
                      : "hsl(var(--muted-foreground))",
                }}
              >
                {sectionCounts[tab.id]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <ErrorBoundary>
        <div className="flex-1 flex overflow-hidden min-h-0">
          {section === "qa" && (
            <QAPage
              questions={filteredQuestions}
              channelId={channelId}
              onQuestionAnswered={analytics.trackQAAnswered}
            />
          )}
          {section === "flashcards" && (
            <FlashcardsPage
              flashcards={filteredFlashcards}
              categories={flashcardCategories}
              channelId={channelId}
              onFlashcardUpdate={analytics.updateFlashcardProgress}
            />
          )}
          {section === "coding" && (
            <CodingPage
              challenges={filteredCoding}
              channelId={channelId}
              onCodingUpdate={(id, status) =>
                analytics.updateCodingProgress(id, channelId, status)
              }
            />
          )}
          {section === "exam" && (
            <MockExamPage
              questions={filteredExamQs}
              channelId={channelId}
              onExamComplete={(score, total, passed, durationMs) => {
                const ch = channels.find((c) => c.id === channelId);
                analytics.trackExamAttempt({
                  channelId,
                  channelName: ch?.name || channelId,
                  score,
                  totalQuestions: total,
                  passed,
                  durationMs,
                });
              }}
            />
          )}
          {section === "voice" && (
            <VoicePracticePage
              prompts={filteredVoicePs}
              channelId={channelId}
              onVoicePractice={(promptId, rating) =>
                analytics.trackVoicePractice(promptId, channelId, rating)
              }
            />
          )}
        </div>
      </ErrorBoundary>

      {loading && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm z-50"
          data-testid="loading-overlay"
        >
          <div className="flex flex-col items-center gap-3">
            <Spinner className="size-8" />
            <span className="text-sm text-muted-foreground">
              Loading generated content...
            </span>
          </div>
        </div>
      )}

      {showOnboarding && (
        <OnboardingModal
          onDone={handleOnboardingDone}
          initialSelected={selectedIds}
          theme={theme}
        />
      )}

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => {
          setIsSearchOpen(false);
          setSearchQuery("");
          setSearchResults([]);
        }}
        onSearch={handleSearch}
        results={searchResults}
        isLoading={searchLoading}
        onSelect={handleSearchResultSelect}
      />
    </div>
  );
}
