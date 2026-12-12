import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMessagePreview,
  buildWhatsAppInviteUrl,
  canCreateAnotherGroup,
  canDownloadPdf,
  canGenerateMockExam,
  canSendAiScan,
  createDefaultStudyGroups,
  createInitialPdfUsage,
  formatSessionCountdown,
  getRemainingFreePdfExports,
  getRemainingFreeScans,
  incrementPdfUsage,
  normalizeDailyUsage,
  parseFlashcards,
  parseJoinQueryParams,
  parseMcqFromText,
  shouldTriggerGroupAi,
  submitChallengeAnswers,
  submitMockExamAnswers,
  validateProActivationCode,
  voteOnPoll,
} from "./studyLogic";

import {
  BRAIN_BREAK_DURATION_MS,
  buildBlitzChallengeUrl,
  buildBlitzDeck,
  calculateBlitzPoints,
  checkUnscrambledAnswer,
  createInitialBrainBreakState,
  formatCountdownMmSs,
  getBrainBreakStatus,
  parseBlitzChallengeQueryParams,
  reconcileBrainBreakState,
  scrambleWord,
  startBrainBreakSession,
  STUDY_COOLDOWN_DURATION_MS,
} from "./brainBreakLogic";

test("formatSessionCountdown formats live, upcoming, and ended sessions", () => {
  const now = 1700000000000;
  assert.equal(formatSessionCountdown(now + 45 * 60000, now).label, "Starts in 45m");
  assert.equal(formatSessionCountdown(now + 45 * 60000, now).status, "soon");
  assert.equal(formatSessionCountdown(now + 2 * 60000, now).label, "LIVE NOW");
  assert.equal(formatSessionCountdown(now + 2 * 60000, now).status, "live");
  assert.equal(formatSessionCountdown(now + 130 * 60000, now).label, "Starts in 2h 10m");
  assert.equal(formatSessionCountdown(now - 90 * 60000, now).label, "Ended");
});

test("buildWhatsAppInviteUrl and parseJoinQueryParams round-trip cleanly", () => {
  const [group] = createDefaultStudyGroups(1700000000000);
  const waUrl = buildWhatsAppInviteUrl(group, "https://snapstudy.app");
  assert.ok(waUrl.startsWith("https://wa.me/?text="));
  const decoded = decodeURIComponent(waUrl.split("text=")[1]);
  assert.ok(decoded.includes("Biology Revision Squad"));
  assert.ok(decoded.includes("join=Biology+Revision+Squad"));

  const parsed = parseJoinQueryParams("?join=Organic%20Chem%20Lab&subject=Chemistry");
  assert.deepEqual(parsed, {
    groupName: "Organic Chem Lab",
    subject: "Chemistry",
  });
  assert.equal(parseJoinQueryParams(""), null);
});

test("voteOnPoll toggles and switches votes accurately", () => {
  const poll = {
    question: "What topic?",
    options: [
      { id: "a", label: "Topic A", votes: 1 },
      { id: "b", label: "Topic B", votes: 0 },
    ],
  };

  const afterA = voteOnPoll(poll, "a");
  assert.equal(afterA.options[0].votes, 2);
  assert.equal(afterA.options[0].votedByMe, true);

  const switchedToB = voteOnPoll(afterA, "b");
  assert.equal(switchedToB.options[0].votes, 1);
  assert.equal(switchedToB.options[0].votedByMe, false);
  assert.equal(switchedToB.options[1].votes, 1);
  assert.equal(switchedToB.options[1].votedByMe, true);

  const toggledOffB = voteOnPoll(switchedToB, "b");
  assert.equal(toggledOffB.options[1].votes, 0);
  assert.equal(toggledOffB.options[1].votedByMe, false);
});

test("submitChallengeAnswers scores answers and builds sorted leaderboard", () => {
  const challenge = {
    title: "Cell Bio",
    questions: [
      { question: "Q1", options: ["A", "B", "C", "D"], correctIndex: 1, explanation: "e1" },
      { question: "Q2", options: ["A", "B", "C", "D"], correctIndex: 0, explanation: "e2" },
    ],
    selectedAnswers: {},
    submitted: false,
    leaderboard: [],
  };

  const result = submitChallengeAnswers(challenge, { 0: 1, 1: 0 }, "You");
  assert.equal(result.submitted, true);
  assert.equal(result.score, 2);
  assert.equal(result.leaderboard[0].name, "You");
  assert.equal(result.leaderboard[0].score, 2);
});

test("shouldTriggerGroupAi detects @SnapStudy mentions and images", () => {
  assert.equal(shouldTriggerGroupAi("Hey @SnapStudy explain ATP", false), true);
  assert.equal(shouldTriggerGroupAi("hey @snapstudy!", false), true);
  assert.equal(shouldTriggerGroupAi("See you at 8pm guys", false), false);
  assert.equal(shouldTriggerGroupAi("", true), true);
});

test("parseMcqFromText converts formatted quiz text into interactive QuizChallenge", () => {
  const quizText = `1. What is the powerhouse of the cell?
A) Nucleus
B) Mitochondria
C) Ribosome
D) Golgi

2. Where does glycolysis occur?
A) Cytoplasm
B) Matrix
C) Cristae
D) Lysosome

Answer Key:
1. B - Mitochondria produce ATP.
2. A - Glycolysis takes place in the cytoplasm.`;

  const challenge = parseMcqFromText(quizText, "Bio Quiz");
  assert.ok(challenge);
  assert.equal(challenge.questions.length, 2);
  assert.equal(challenge.questions[0].correctIndex, 1);
  assert.equal(challenge.questions[1].correctIndex, 0);
});

test("parseFlashcards and buildMessagePreview work on poll/challenge messages", () => {
  const cards = parseFlashcards("Q: Define osmosis\nA: Diffusion of water");
  assert.equal(cards.length, 1);

  const pollPreview = buildMessagePreview({
    id: "p",
    chatId: "group_1",
    sender: "tutor",
    text: "",
    timestamp: Date.now(),
    reactions: [],
    poll: { question: "Which chapter?", options: [] },
  });
  assert.equal(pollPreview, "📊 Poll: Which chapter?");

  const mdPreview = buildMessagePreview({
    id: "m",
    chatId: "group_1",
    sender: "tutor",
    text: "Think of **ATP** as *Adenosine Triphosphate*!",
    timestamp: Date.now(),
    reactions: [],
  });
  assert.equal(mdPreview, "Think of ATP as Adenosine Triphosphate!");
});

test("AI tutor scans, Study Groups, and standard study modes are 100% free forever", () => {
  const day1 = "2026-12-12";
  assert.equal(getRemainingFreeScans(), Number.POSITIVE_INFINITY);
  assert.equal(canSendAiScan(), true);
  assert.equal(normalizeDailyUsage(null, day1).date, day1);

  assert.equal(canCreateAnotherGroup(), true);

  assert.equal(validateProActivationCode("ROMANO2026"), true);
  assert.equal(validateProActivationCode(" romano2026 "), true);
  assert.equal(validateProActivationCode("INVALID"), false);
});

test("PDF export grants 1 free sample PDF then requires Pro for unlimited PDFs", () => {
  let pdfUsage = createInitialPdfUsage();
  assert.equal(getRemainingFreePdfExports(pdfUsage, false), 1);
  assert.equal(canDownloadPdf(pdfUsage, false), true);

  // Use 1st free sample PDF
  pdfUsage = incrementPdfUsage(pdfUsage);
  assert.equal(getRemainingFreePdfExports(pdfUsage, false), 0);
  assert.equal(canDownloadPdf(pdfUsage, false), false);

  // Pro unlocks unlimited PDF downloads
  assert.equal(getRemainingFreePdfExports(pdfUsage, true), Number.POSITIVE_INFINITY);
  assert.equal(canDownloadPdf(pdfUsage, true), true);
  const afterMore = incrementPdfUsage(incrementPdfUsage(pdfUsage));
  assert.equal(canDownloadPdf(afterMore, true), true);
});

test("20-Question Mock Exam requires Pro and grades accurately out of 20 marks", () => {
  assert.equal(canGenerateMockExam(false), false);
  assert.equal(canGenerateMockExam(true), true);

  const questions = Array.from({ length: 20 }, (_, i) => ({
    question: `Exam Q${i + 1}`,
    options: ["Option A", "Option B", "Option C", "Option D"],
    correctIndex: i % 4,
    explanation: `Explanation ${i + 1}`,
    marks: 1,
  }));
  const selected: Record<number, number> = {};
  for (let i = 0; i < 15; i++) selected[i] = i % 4; // 15 correct
  for (let i = 15; i < 20; i++) selected[i] = (i + 1) % 4; // 5 wrong

  const graded = submitMockExamAnswers(
    {
      title: "Biology Midterm Mock",
      subject: "Biology",
      totalMarks: 20,
      questions,
      selectedAnswers: {},
      submitted: false,
      createdAt: Date.now(),
    },
    selected
  );
  assert.equal(graded.submitted, true);
  assert.equal(graded.score, 15);

  const examPreview = buildMessagePreview({
    id: "ex1",
    chatId: "general",
    sender: "tutor",
    text: "",
    timestamp: Date.now(),
    reactions: [],
    mockExam: graded,
  });
  assert.equal(examPreview, "📝 Mock Exam: Biology Midterm Mock (20 Qs)");
});

test("Brain Break 3-minute timer and 25-minute cooldown are free forever without daily limit", () => {
  const day1 = "2026-12-12";
  const t0 = 1700000000000;

  const initial = createInitialBrainBreakState(day1);
  assert.equal(getBrainBreakStatus(initial, false, t0, day1).mode, "ready");

  // Start Free user's 3-minute break
  const started = startBrainBreakSession(initial, false, t0, day1);
  assert.equal(started.started, true);
  assert.equal(started.state.sessionsUsedToday, 1);

  // 10s later, same active session resumes with 170s left without burning another session
  const resumedStatus = getBrainBreakStatus(started.state, false, t0 + 10000, day1);
  assert.equal(resumedStatus.mode, "active");
  assert.equal(resumedStatus.breakRemainingSec, 170);
  assert.equal(formatCountdownMmSs(179), "02:59");
  const resumeAttempt = startBrainBreakSession(started.state, false, t0 + 10000, day1);
  assert.equal(resumeAttempt.started, true);
  assert.equal(resumeAttempt.state.sessionsUsedToday, 1);

  // Exactly at 3:00 (180s), session expires -> 25-minute cooldown locks screen
  const tExpired = t0 + BRAIN_BREAK_DURATION_MS;
  const cooldownStatus = getBrainBreakStatus(started.state, false, tExpired, day1);
  assert.equal(cooldownStatus.mode, "cooldown");
  assert.equal(cooldownStatus.cooldownRemainingSec, 25 * 60);

  // Once 25-minute cooldown finishes, Free user can take another 3-min Brain Break!
  const tAfterCooldown = tExpired + STUDY_COOLDOWN_DURATION_MS + 1000;
  const freeUnlocked = getBrainBreakStatus(started.state, false, tAfterCooldown, day1);
  assert.equal(freeUnlocked.mode, "ready");
  assert.equal(freeUnlocked.canStart, true);
  assert.equal(
    reconcileBrainBreakState(started.state, tAfterCooldown, day1).cooldownEndsAt,
    null
  );
});

test("Concept Blitz decks, +10 fast scoring, challenge URLs, and Term Unscramble work", () => {
  const flashcards = [
    { id: "1", question: "Powerhouse of cell?", answer: "Mitochondria", topic: "Bio", createdAt: 1 },
    { id: "2", question: "Water diffusion?", answer: "Osmosis", topic: "Bio", createdAt: 2 },
    { id: "3", question: "Reaction speedup?", answer: "Catalyst", topic: "Chem", createdAt: 3 },
  ];
  const fcDeck = buildBlitzDeck("flashcards", flashcards);
  assert.equal(fcDeck.length, 3);
  assert.equal(fcDeck[0].options.length, 4);
  assert.ok(fcDeck[0].options[fcDeck[0].correctIndex]);

  const sciDeck = buildBlitzDeck("science", []);
  assert.ok(sciDeck.length >= 8);

  assert.equal(calculateBlitzPoints(true, 2400), 10);
  assert.equal(calculateBlitzPoints(true, 6200), 5);
  assert.equal(calculateBlitzPoints(false, 1200), 0);

  const scrambled = scrambleWord("MITOCHONDRIA");
  assert.notEqual(scrambled, "MITOCHONDRIA");
  assert.equal(scrambled.length, "MITOCHONDRIA".length);
  assert.equal(checkUnscrambledAnswer(" mitochondria ", "MITOCHONDRIA"), true);
  assert.equal(checkUnscrambledAnswer("ribosome", "MITOCHONDRIA"), false);

  const url = buildBlitzChallengeUrl(85, "Science", "science", "https://snapstudy.app", "Romano");
  const parsed = parseBlitzChallengeQueryParams("?" + url.split("?")[1]);
  assert.deepEqual(parsed, { challenger: "Romano", score: 85, deck: "science" });
});

