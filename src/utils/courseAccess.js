const ACCESS_TOKENS_KEY = "careerorbit_course_access_tokens";

export function getCourseAccessTokens() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(ACCESS_TOKENS_KEY) || "{}");
    return stored && typeof stored === "object" && !Array.isArray(stored)
      ? stored
      : {};
  } catch {
    return {};
  }
}

export function saveCourseAccessToken(courseId, token) {
  if (!courseId || !token) return;
  const tokens = getCourseAccessTokens();
  sessionStorage.setItem(
    ACCESS_TOKENS_KEY,
    JSON.stringify({ ...tokens, [courseId]: token })
  );
}

export function clearCourseAccessTokens() {
  sessionStorage.removeItem(ACCESS_TOKENS_KEY);
}

export function getCourseAccessToken(courseId) {
  return getCourseAccessTokens()[courseId] || "";
}
