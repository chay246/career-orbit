export function getInterviewProgressKey(user) {
  const identity = user?.id ?? user?.contact ?? user?.email;
  const normalized = String(identity || "").trim().toLowerCase();
  return `hirehub_interview_progress:${normalized || "guest"}`;
}
