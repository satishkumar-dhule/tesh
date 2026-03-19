const PROGRESS_API_BASE = "/api/progress";

export interface ProgressData {
  channelId: string;
  flashcards: Record<string, string>;
  coding: Record<string, string>;
  exams: Record<
    string,
    { score: number; total: number; passed: boolean; date: string }
  >;
  voice: Record<string, number>;
  qa: Record<string, { answered: boolean; correct: boolean }>;
}

const LS_PROGRESS_KEY = "devprep:progress";

function lsGet(): ProgressData {
  try {
    const raw = localStorage.getItem(LS_PROGRESS_KEY);
    if (raw === null) return getEmptyProgress();
    return JSON.parse(raw) as ProgressData;
  } catch {
    return getEmptyProgress();
  }
}

function lsSet(data: ProgressData) {
  try {
    localStorage.setItem(LS_PROGRESS_KEY, JSON.stringify(data));
  } catch {}
}

function getEmptyProgress(): ProgressData {
  return {
    channelId: "",
    flashcards: {},
    coding: {},
    exams: {},
    voice: {},
    qa: {},
  };
}

async function apiFetch(
  endpoint: string,
  options?: RequestInit,
): Promise<Response> {
  try {
    const response = await fetch(`${PROGRESS_API_BASE}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });
    return response;
  } catch {
    throw new Error("Network error");
  }
}

export const progressApi = {
  async load(channelId: string): Promise<ProgressData> {
    try {
      const response = await apiFetch(`/${channelId}`);
      if (response.ok) {
        return await response.json();
      }
    } catch {}
    return lsGet();
  },

  async saveFlashcard(
    channelId: string,
    cardId: string,
    status: string,
  ): Promise<void> {
    const progress = lsGet();
    progress.channelId = channelId;
    progress.flashcards[cardId] = status;
    lsSet(progress);
    try {
      await apiFetch("/flashcard", {
        method: "POST",
        body: JSON.stringify({ channelId, cardId, status }),
      });
    } catch {}
  },

  async saveCoding(
    channelId: string,
    challengeId: string,
    status: string,
  ): Promise<void> {
    const progress = lsGet();
    progress.channelId = channelId;
    progress.coding[challengeId] = status;
    lsSet(progress);
    try {
      await apiFetch("/coding", {
        method: "POST",
        body: JSON.stringify({ channelId, challengeId, status }),
      });
    } catch {}
  },

  async saveExam(
    channelId: string,
    examId: string,
    result: { score: number; total: number; passed: boolean },
  ): Promise<void> {
    const progress = lsGet();
    progress.channelId = channelId;
    progress.exams[examId] = { ...result, date: new Date().toISOString() };
    lsSet(progress);
    try {
      await apiFetch("/exam", {
        method: "POST",
        body: JSON.stringify({ channelId, examId, ...result }),
      });
    } catch {}
  },

  async saveVoice(
    channelId: string,
    promptId: string,
    rating: number,
  ): Promise<void> {
    const progress = lsGet();
    progress.channelId = channelId;
    progress.voice[promptId] = rating;
    lsSet(progress);
    try {
      await apiFetch("/voice", {
        method: "POST",
        body: JSON.stringify({ channelId, promptId, rating }),
      });
    } catch {}
  },

  async saveQA(
    channelId: string,
    questionId: string,
    answered: boolean,
    correct: boolean,
  ): Promise<void> {
    const progress = lsGet();
    progress.channelId = channelId;
    progress.qa[questionId] = { answered, correct };
    lsSet(progress);
    try {
      await apiFetch("/qa", {
        method: "POST",
        body: JSON.stringify({ channelId, questionId, answered, correct }),
      });
    } catch {}
  },
};
