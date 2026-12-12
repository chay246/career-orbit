import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API } from "../config/api";

const ROUND_LABEL = { 1: "Round 1 \u2022 Introduction", 2: "Round 2 \u2022 Concepts", 3: "Round 3 \u2022 Projects & OOPS" };
const ROUND_COLOR = { 1: "#3b82f6", 2: "#10b981", 3: "#f59e0b" };

export default function MockInterview() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("hirehub_token"));

  const [view, setView] = useState("profile-selection");

  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [difficulty, setDifficulty] = useState("medium");
  const [selectedModule, setSelectedModule] = useState("");
  const [startingInterview, setStartingInterview] = useState(false);
  const [questionError, setQuestionError] = useState("");

  const [resumeFile, setResumeFile] = useState(null);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [resumeId, setResumeId] = useState(null);
  const [uploadedResumes, setUploadedResumes] = useState([]);

  const [sessionId, setSessionId] = useState(null);
  const [jobProfile, setJobProfile] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [currentEvaluation, setCurrentEvaluation] = useState(null);
  const [evaluationError, setEvaluationError] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const [questionSource, setQuestionSource] = useState("");

  const mediaRecorderRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const discardRecordingRef = useRef(false);
  const voiceTimeoutRef = useRef(null);
  const committedRef = useRef("");
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceStarting, setVoiceStarting] = useState(false);
  const [audioTranscribing, setAudioTranscribing] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceLanguage, setVoiceLanguage] = useState("en-IN");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [usedVoice, setUsedVoice] = useState(false);

  const [overallScore, setOverallScore] = useState(0);
  const [weakSubjects, setWeakSubjects] = useState([]);
  const [strongSubjects, setStrongSubjects] = useState([]);

  const [history, setHistory] = useState([]);
  const [evolution, setEvolution] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    loadProfiles();
    loadUploadedResumes();
    loadHistory();
    loadEvolution();
    setVoiceSupported(Boolean(
      window.isSecureContext &&
      navigator.mediaDevices?.getUserMedia &&
      window.MediaRecorder
    ));

    return () => {
      window.clearTimeout(voiceTimeoutRef.current);
      if (mediaRecorderRef.current?.state === "recording") {
        discardRecordingRef.current = true;
        mediaRecorderRef.current.stop();
      }
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!selectedProfile && profiles.length > 0) {
      setSelectedProfile(profiles[0]);
      setSelectedModule(profiles[0].modules?.[0] || "");
    }
  }, [profiles, selectedProfile]);

  const transcribeAudio = async (blob) => {
    setAudioTranscribing(true);
    setInterimTranscript("Transcribing your answer…");
    const formData = new FormData();
    const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    formData.append("audio", blob, `interview-answer.${extension}`);
    formData.append("language", voiceLanguage);

    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await axios.post(`${API}/mock-interview/voice/transcribe`, formData, config);
      const transcript = String(response.data.text || "").trim();
      if (!transcript) {
        setInterimTranscript("No speech was detected. Try again or type your answer.");
        return;
      }
      const updatedAnswer = [committedRef.current.trim(), transcript].filter(Boolean).join(" ");
      committedRef.current = updatedAnswer;
      setCurrentAnswer(updatedAnswer);
      setInterimTranscript("Voice answer added. You can edit it before submitting.");
      setUsedVoice(true);
    } catch (error) {
      setInterimTranscript(error.response?.data?.message || "Transcription failed. Try again or type your answer.");
    } finally {
      setAudioTranscribing(false);
    }
  };

  const finishVoiceRecording = () => {
    window.clearTimeout(voiceTimeoutRef.current);
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state !== "recording") return;
    setVoiceActive(false);
    setInterimTranscript("Transcribing your answer…");
    recorder.stop();
  };

  const stopVoice = () => {
    discardRecordingRef.current = true;
    window.clearTimeout(voiceTimeoutRef.current);
    setVoiceActive(false);
    if (mediaRecorderRef.current?.state === "recording") {
      try { mediaRecorderRef.current.stop(); } catch (error) {
        console.warn("Could not stop audio recording:", error.message);
      }
    }
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    audioStreamRef.current = null;
    mediaRecorderRef.current = null;
  };

  const clearAnswer = () => {
    committedRef.current = "";
    setCurrentAnswer("");
    setInterimTranscript("");
  };

  const loadProfiles = async () => {
    setLoadingProfiles(true);
    try {
      const res = await axios.get(`${API}/mock-interview/profiles`);
      setProfiles(res.data.profiles || []);
    } catch (err) {
      console.error("Load profiles error:", err.message);
      setProfiles([
        { id: "frontend-developer", title: "Frontend Developer", category: "Web Development", topics: ["HTML", "CSS", "JavaScript", "React"], description: "Build user interfaces", modules: ["HTML5", "CSS3", "JavaScript", "React"] },
        { id: "backend-developer", title: "Backend Developer", category: "Backend Development", topics: ["Node.js", "Express", "Database", "APIs"], description: "Build server-side logic", modules: ["Node.js", "Express", "Database"] },
        { id: "full-stack-developer", title: "Full Stack Developer", category: "Full Stack", topics: ["React", "Node.js", "MongoDB"], description: "End-to-end web applications", modules: ["Frontend", "Backend", "Database"] },
        { id: "software-engineer", title: "Software Engineer", category: "Computer Science", topics: ["DSA", "Algorithms", "OOP"], description: "Software systems", modules: ["Data Structures", "Algorithms", "OOP"] },
        { id: "data-scientist", title: "Data Scientist", category: "Data Science & AI", topics: ["Python", "Machine Learning", "SQL"], description: "Analyze data", modules: ["Python", "Statistics", "ML"] },
        { id: "devops-engineer", title: "DevOps Engineer", category: "DevOps", topics: ["Docker", "Kubernetes", "AWS"], description: "Cloud infrastructure", modules: ["Docker", "Kubernetes", "AWS"] },
        { id: "mobile-developer", title: "Mobile Developer", category: "Mobile Development", topics: ["React Native", "Flutter", "Android"], description: "Mobile applications", modules: ["React Native", "Flutter", "Android"] },
        { id: "dsa-interview", title: "DSA & Coding Interview", category: "Competitive Programming", topics: ["Arrays", "Trees", "Graphs", "DP"], description: "Data structures and algorithms", modules: ["Arrays", "Graphs", "Dynamic Programming"] },
        { id: "system-design", title: "System Design Interview", category: "System Architecture", topics: ["Load Balancing", "Caching", "Microservices"], description: "Scalable distributed systems", modules: ["Load Balancing", "Caching", "Microservices"] },
      ]);
    } finally {
      setLoadingProfiles(false);
    }
  };

  const loadUploadedResumes = async () => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const res = await axios.get(`${API}/mock-interview/resumes`, config);
      setUploadedResumes(res.data.resumes || []);
    } catch (err) {
      console.error("Load resumes error:", err.message);
    }
  };

  const handleResumeChange = (e) => {
    setResumeFile(e.target.files[0]);
  };

  const uploadResume = async () => {
    if (!resumeFile) return;
    setResumeUploading(true);
    try {
      const formData = new FormData();
      formData.append("resume", resumeFile);
      const config = token
        ? { headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" } }
        : { headers: { "Content-Type": "multipart/form-data" } };
      const res = await axios.post(`${API}/mock-interview/upload-resume`, formData, config);
      setResumeId(res.data.resumeId);
      setResumeText(res.data.extractedText || "");
      setUploadedResumes((prev) => [
        { id: res.data.resumeId, filename: res.data.filename, uploadedAt: new Date().toISOString(), hasText: true },
        ...prev,
      ]);
    } catch (err) {
      alert(err.response?.data?.message || "Resume upload failed.");
    } finally {
      setResumeUploading(false);
    }
  };

  const selectResume = (id) => {
    setResumeId(id);
    const r = uploadedResumes.find((x) => x.id === id);
    if (r && r.hasText) {
      fetchResumeText(id);
    }
  };

  const fetchResumeText = async (id) => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const res = await axios.get(`${API}/mock-interview/resume/${id}/text`, config);
      setResumeText(res.data.text || "");
    } catch (err) {
      console.error("Fetch resume text error:", err.message);
    }
  };

  const startInterview = async () => {
    if (!selectedProfile) return;

    stopVoice();
    clearAnswer();
    setQuestionError("");
    setQuestionSource("");
    setStartingInterview(true);
    setJobProfile(selectedProfile);
    setCurrentQuestionIndex(0);
    setAnswers([]);
    setCurrentEvaluation(null);
    setIsComplete(false);
    setUsedVoice(false);

    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const res = await axios.post(
        `${API}/mock-interview/session`,
        { jobProfileId: selectedProfile.id, numQuestions: 6, difficulty, resumeId, module: selectedModule },
        config
      );
      if (!Array.isArray(res.data.questions) || res.data.questions.length === 0) {
        throw new Error("The question generator returned no questions. Please try again.");
      }
      setSessionId(res.data.sessionId);
      setQuestions(res.data.questions);
      setQuestionSource(res.data.questionSource || "groq-ai");
      setView("interview");
    } catch (error) {
      const message = error.response?.data?.message || (
        error.code === "ERR_NETWORK"
          ? "Interview server is unreachable. Start the backend server and try again."
          : error.message
      );
      setQuestionError(message || "Could not generate interview questions. Check the backend connection and try again.");
    } finally {
      setStartingInterview(false);
    }
  };

  const toggleVoice = async () => {
    if (voiceActive) {
      finishVoiceRecording();
      return;
    }

    if (!window.isSecureContext) {
      setInterimTranscript("Voice typing needs HTTPS or localhost. You can still type your answer.");
      return;
    }
    committedRef.current = currentAnswer.trim();
    setInterimTranscript("Requesting microphone permission…");

    setVoiceStarting(true);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const mediaType = window.MediaRecorder.isTypeSupported
        ? ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]
          .find((type) => window.MediaRecorder.isTypeSupported(type))
        : "";
      const recorder = new window.MediaRecorder(stream, mediaType ? { mimeType: mediaType } : undefined);
      audioChunksRef.current = [];
      discardRecordingRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onerror = (event) => {
        discardRecordingRef.current = true;
        setVoiceActive(false);
        setInterimTranscript(event.error?.message || "Audio recording failed. Check microphone access and try again.");
        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;
        if (discardRecordingRef.current) return;
        const audio = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        audioChunksRef.current = [];
        if (!audio.size) {
          setInterimTranscript("No audio was recorded. Check your microphone and try again.");
          return;
        }
        transcribeAudio(audio);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setVoiceActive(true);
      setUsedVoice(true);
      setInterimTranscript("Recording… speak now, then tap Stop & transcribe.");
      voiceTimeoutRef.current = window.setTimeout(finishVoiceRecording, 60000);
    } catch (error) {
      setVoiceActive(false);
      const denied = error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError";
      setInterimTranscript(
        denied
          ? "Microphone permission denied. Allow mic access in the browser address bar, then try again."
          : "Could not start microphone. Check device permissions or type your answer."
      );
      stream?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    } finally {
      setVoiceStarting(false);
    }
  };

  const submitAnswer = async (e) => {
    if (e) e.preventDefault();
    const answerText = currentAnswer.trim();
    const currentQuestion = questions[currentQuestionIndex];
    if (!answerText || !currentQuestion || evaluating || audioTranscribing || voiceActive || currentEvaluation) return;

    stopVoice();
    setEvaluating(true);
    setEvaluationError("");

    let evalData;
    let isComplete = false;

    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const res = await axios.post(
        `${API}/mock-interview/answer`,
        {
          sessionId,
          questionId: currentQuestion.id,
          answer: answerText,
          answerType: usedVoice ? "voice" : "text",
        },
        config
      );
      evalData = res.data.evaluation || {};
      isComplete = Boolean(res.data.isComplete);
    } catch (err) {
      setEvaluationError(
        err.response?.data?.message ||
          "Your answer could not be evaluated. It has not been submitted; please try again."
      );
      setEvaluating(false);
      return;
    }

    const nextAnswers = [...answers, { ...evalData, question: currentQuestion.question, answer: answerText }];
    setAnswers(nextAnswers);
    setCurrentEvaluation(evalData);
    setOverallScore(
      Math.round(nextAnswers.reduce((sum, item) => sum + (item.score || 0), 0) / nextAnswers.length)
    );

    if (isComplete) {
      setIsComplete(true);
      setView("results");
      loadHistory();
      loadEvolution();
    }

    setEvaluating(false);
  };

  const goToNextQuestion = () => {
    stopVoice();
    clearAnswer();
    setCurrentEvaluation(null);
    setEvaluationError("");
    setUsedVoice(false);
    setCurrentQuestionIndex((prev) => Math.min(prev + 1, questions.length - 1));
  };

  const finishEarly = () => {
    stopVoice();
    if (answers.length > 0) {
      setOverallScore(
        Math.round(answers.reduce((sum, item) => sum + (item.score || 0), 0) / answers.length)
      );
    }
    setIsComplete(true);
    setView("results");
    loadHistory();
    loadEvolution();
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const res = await axios.get(`${API}/mock-interview/history`, config);
      setHistory(res.data.sessions || []);
    } catch (err) {
      console.error("Load history error:", err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  const loadEvolution = async () => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const res = await axios.get(`${API}/mock-interview/evolution`, config);
      setEvolution(res.data);
    } catch (err) {
      console.error("Load evolution error:", err.message);
    }
  };

  const restartInterview = () => {
    stopVoice();
    clearAnswer();
    setView("profile-selection");
    setJobProfile(null);
    setSelectedProfile(null);
    setSelectedModule("");
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setSessionId(null);
    setAnswers([]);
    setCurrentEvaluation(null);
    setIsComplete(false);
    setUsedVoice(false);
    setOverallScore(0);
    setWeakSubjects([]);
    setStrongSubjects([]);
    setResumeFile(null);
    setResumeText("");
    setResumeId(null);
  };

  const categoryColor = (cat) => {
    const colors = {
      "Web Development": "#3b82f6",
      "Backend Development": "#10b981",
      "Full Stack": "#8b5cf6",
      "Computer Science": "#f59e0b",
      "Data Science & AI": "#ec4899",
      "DevOps & Cloud": "#06b6d4",
      "Mobile Development": "#f97316",
      "Competitive Programming": "#84cc16",
      "System Architecture": "#6366f1",
    };
    return colors[cat] || "#64748b";
  };

  const difficultyLabel = (d) => ({ easy: "Easy", medium: "Medium", hard: "Hard" }[d] || d);
  const currentQuestion = questions[currentQuestionIndex];
  const currentRound = currentQuestion?.round || 1;
  const progress = questions.length > 0 ? ((currentQuestionIndex) / questions.length) * 100 : 0;

  // ============== RENDER: PROFILE SELECTION ==============
  if (view === "profile-selection") {
    return (
      <section className="section" style={{ minHeight: "100vh", padding: "40px 20px", background: "#f8fafc" }}>
        <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "40px" }}>
            <div>
              <h1 style={{ fontSize: "36px", marginBottom: "8px", color: "#0f172a" }}>🎤 Mock Interview</h1>
              <p style={{ color: "#64748b", fontSize: "16px" }}>
                Select a job profile, upload your resume, choose difficulty, and give live interview with voice or text.
              </p>
              {selectedProfile && (
                <p style={{ color: "#c2410c", fontSize: "13px", margin: "8px 0 0" }}>
                  {selectedProfile.title} is selected. Choose another profile below if needed.
                </p>
              )}
              {questionError && (
                <p role="alert" style={{ color: "#b91c1c", background: "#fef2f2", padding: "10px 14px", borderRadius: "8px" }}>
                  {questionError}
                </p>
              )}
            </div>
            <Link to="/" style={{ color: "#3b82f6", textDecoration: "none", fontWeight: "600" }}>&larr; Back to Home</Link>
          </div>

          {history.length > 0 && (
            <div style={{ background: "#ffffff", border: "2px solid #e2e8f0", borderRadius: "16px", padding: "24px", marginBottom: "32px" }}>
              <h3 style={{ margin: "0 0 16px", color: "#0f172a" }}>📜 Your Previous Interviews</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {history.slice(0, 5).map((s) => (
                  <div
                    key={s.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "14px 18px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      background: "#f8fafc",
                    }}
                  >
                    <div>
                      <h4 style={{ margin: "0 0 4px", color: "#0f172a", fontSize: "15px" }}>{s.jobProfile?.title}</h4>
                      <p style={{ margin: "0", color: "#64748b", fontSize: "12px" }}>
                        {s.difficulty?.charAt(0).toUpperCase() + s.difficulty.slice(1)} • {new Date(s.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "18px", fontWeight: "bold", color: (s.overallScore || 0) >= 70 ? "#15803d" : "#dc2626" }}>
                        {s.overallScore || "N/A"}/100
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadingProfiles ? (
            <p style={{ textAlign: "center", color: "#64748b" }}>Loading interview options...</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "20px" }}>
              {profiles.map((profile) => (
                <div
                  key={profile.id}
                  style={{
                    border: selectedProfile?.id === profile.id ? `2px solid ${categoryColor(profile.category)}` : "2px solid #e2e8f0",
                    borderRadius: "16px",
                    padding: "24px",
                    cursor: "pointer",
                    transition: "all 0.2s",
                    background: selectedProfile?.id === profile.id ? categoryColor(profile.category) + "10" : "#ffffff",
                  }}
                  onClick={() => {
                    setSelectedProfile(profile);
                    setSelectedModule(profile.modules?.[0] || "");
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: "11px",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                      color: categoryColor(profile.category),
                      marginBottom: "12px",
                      background: categoryColor(profile.category) + "15",
                      padding: "4px 10px",
                      borderRadius: "6px",
                    }}
                  >
                    {profile.category}
                  </span>
                  <h3 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: "20px" }}>{profile.title}</h3>
                  <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: "14px", lineHeight: "1.5" }}>{profile.description}</p>
                  <div style={{ marginBottom: "16px" }}>
                    {profile.topics.slice(0, 4).map((topic) => (
                      <span
                        key={topic}
                        style={{
                          fontSize: "11px",
                          padding: "4px 8px",
                          background: "#f1f5f9",
                          color: "#475569",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                          marginRight: "6px",
                          marginBottom: "4px",
                          display: "inline-block",
                        }}
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: "40px", background: "#ffffff", border: "2px dashed #e2e8f0", borderRadius: "16px", padding: "28px" }}>
            <h3 style={{ margin: "0 0 16px", color: "#0f172a" }}>📄 Upload Resume (Optional)</h3>
            <p style={{ color: "#64748b", marginBottom: "16px", fontSize: "14px" }}>
              Upload your resume so interview questions are based on your projects and experience.
            </p>
            <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleResumeChange}
                style={{
                  padding: "12px",
                  border: "2px solid #e2e8f0",
                  borderRadius: "10px",
                  background: "#f8fafc",
                  cursor: "pointer",
                }}
              />
              <button
                onClick={uploadResume}
                disabled={resumeUploading || !resumeFile}
                style={{
                  padding: "12px 20px",
                  background: resumeUploading || !resumeFile ? "#94a3b8" : "#3b82f6",
                  color: "white",
                  border: "none",
                  borderRadius: "10px",
                  cursor: resumeUploading || !resumeFile ? "not-allowed" : "pointer",
                  fontWeight: "600",
                }}
              >
                {resumeUploading ? "Uploading..." : "Upload Resume"}
              </button>
              {resumeId && (
                <div style={{ background: "#dcfce7", border: "1px solid #86efac", borderRadius: "8px", padding: "10px 14px", color: "#15803d", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>✓</span>
                  <span>{resumeFile?.name || "Resume"} uploaded</span>
                </div>
              )}
            </div>
            {resumeText && (
              <div style={{ marginTop: "16px", padding: "14px", background: "#f1f5f9", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "12px", fontWeight: "bold", color: "#64748b", marginBottom: "6px" }}>Resume Text Preview:</div>
                <div style={{ fontSize: "13px", color: "#334155", maxHeight: "120px", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {resumeText.substring(0, 300)}{resumeText.length > 300 ? "..." : ""}
                </div>
              </div>
            )}
          </div>

          <div style={{ marginTop: "24px", background: "#ffffff", border: "2px solid #e2e8f0", borderRadius: "16px", padding: "24px" }}>
            <h3 style={{ margin: "0 0 16px", color: "#0f172a" }}>🎚️ Interview Module & Difficulty</h3>
            {selectedProfile?.modules?.length > 0 && (
              <label style={{ display: "block", marginBottom: "14px", color: "#475569", fontWeight: "600" }}>
                Select Module
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  style={{ width: "100%", marginTop: "8px", padding: "14px", border: "2px solid #fed7aa", borderRadius: "10px", color: "#334155", background: "#fffaf5" }}
                >
                  {selectedProfile.modules.map((module) => (
                    <option key={module} value={module}>{module}</option>
                  ))}
                </select>
              </label>
            )}
            <div style={{ display: "flex", gap: "10px" }}>
              {["easy", "medium", "hard"].map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  style={{
                    flex: 1,
                    padding: "14px",
                    background: difficulty === d ? (d === "hard" ? "#ea580c" : "#f97316") : "#f8fafc",
                    border: difficulty === d ? `2px solid ${categoryColor(selectedProfile?.category || "")}` : "2px solid #e2e8f0",
                    borderRadius: "10px",
                    color: difficulty === d ? "#ffffff" : "#64748b",
                    cursor: "pointer",
                    fontWeight: "bold",
                    fontSize: "15px",
                    textTransform: "uppercase",
                  }}
                >
                  {difficultyLabel(d)}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: "32px", textAlign: "center" }}>
            <button
              onClick={startInterview}
              disabled={!selectedProfile || startingInterview}
              style={{
                padding: "18px 48px",
                background: !selectedProfile || startingInterview ? "#94a3b8" : "linear-gradient(135deg, #f97316, #ea580c)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                cursor: !selectedProfile || startingInterview ? "not-allowed" : "pointer",
                fontWeight: "bold",
                fontSize: "18px",
              }}
            >
              {startingInterview ? "Generating random questions..." : "Start Interview"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ============== RENDER: INTERVIEW ==============
  if (view === "interview") {
    return (
      <section className="section" style={{ minHeight: "100vh", padding: "20px", background: "#ffffff" }}>
        <div style={{ maxWidth: "700px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
            <div>
              <h2 style={{ margin: "0 0 4px", color: "#0f172a", fontSize: "24px" }}>{jobProfile?.title}</h2>
              <p style={{ color: "#64748b", margin: "0" }}>
                {jobProfile?.category} • {difficultyLabel(difficulty)} • Question {currentQuestionIndex + 1} of {questions.length}
              </p>
              <span style={{ display: "inline-block", marginTop: "7px", color: questionSource === "groq-ai" ? "#c2410c" : "#92400e", background: "#fff7ed", padding: "4px 9px", borderRadius: "6px", fontSize: "12px" }}>
                {questionSource === "groq-ai" ? "Groq AI • randomized for selected module" : "Offline fallback • Groq unavailable"}
              </span>
            </div>
            <button onClick={() => setView("profile-selection")} style={{ color: "#ef4444", background: "none", border: "none", cursor: "pointer", fontWeight: "600" }}>
              Exit
            </button>
          </div>

          <div style={{ marginBottom: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#64748b", marginBottom: "8px" }}>
              <span>Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div style={{ height: "10px", background: "#e2e8f0", borderRadius: "5px", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${progress}%`,
                  background: `linear-gradient(90deg, ${ROUND_COLOR[currentRound]}, #10b981)`,
                  borderRadius: "5px",
                  transition: "width 0.3s",
                }}
              />
            </div>
          </div>

          <div style={{ background: "#ffffff", border: `2px solid ${ROUND_COLOR[currentRound]}`, borderRadius: "16px", padding: "32px", marginBottom: "24px", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}>
            <div style={{ display: "flex", alignItems: "start", gap: "16px" }}>
              <span style={{ fontSize: "32px" }}>❓</span>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                      color: ROUND_COLOR[currentRound],
                      background: ROUND_COLOR[currentRound] + "15",
                      padding: "4px 10px",
                      borderRadius: "6px",
                    }}
                  >
                    {ROUND_LABEL[currentRound]}
                  </span>
                  <span style={{ fontSize: "11px", color: "#64748b", background: "#f1f5f9", padding: "2px 8px", borderRadius: "4px" }}>
                    {currentQuestion?.difficulty}
                  </span>
                </div>
                <h3 style={{ margin: "0", color: "#0f172a", fontSize: "20px", lineHeight: "1.5" }}>{currentQuestion?.question}</h3>
              </div>
            </div>
          </div>

          {currentEvaluation && (
            <div style={{ background: "#f0fdf4", border: "2px solid #86efac", borderRadius: "16px", padding: "24px", marginBottom: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h4 style={{ margin: "0", color: "#15803d", fontSize: "18px" }}>📊 AI Evaluation</h4>
                <span
                  style={{
                    padding: "6px 16px",
                    borderRadius: "20px",
                    fontSize: "13px",
                    fontWeight: "bold",
                    background: currentEvaluation.correctness === "correct" ? "#dcfce7" : currentEvaluation.correctness === "partially_correct" ? "#fef3c7" : "#fee2e2",
                    color: currentEvaluation.correctness === "correct" ? "#15803d" : currentEvaluation.correctness === "partially_correct" ? "#92400e" : "#991b1b",
                  }}
                >
                  Score: {currentEvaluation.score}/100
                </span>
              </div>
              <p style={{ margin: "0 0 16px", color: "#334155", fontSize: "15px" }}>{currentEvaluation.feedback}</p>

              {currentEvaluation.marks && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(95px, 1fr))", gap: "8px", marginBottom: "16px" }}>
                  {[
                    ["Relevance", 25],
                    ["Depth", 25],
                    ["Structure", 15],
                    ["Evidence", 15],
                    ["Clarity", 20],
                  ].map(([label, max]) => (
                    <div key={label} style={{ background: "#ffffff", border: "1px solid #d1fae5", borderRadius: "10px", padding: "10px", textAlign: "center" }}>
                      <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</div>
                      <div style={{ fontSize: "18px", fontWeight: "bold", color: "#15803d" }}>
                        {currentEvaluation.marks[label.toLowerCase()] ?? 0}
                        <span style={{ fontSize: "11px", color: "#94a3b8" }}>/{max}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {currentEvaluation.keyPointsMissed?.length > 0 && (
                <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: "8px", padding: "12px", marginBottom: "14px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "bold", color: "#c2410c", marginBottom: "6px" }}>🔍 Key points to cover next time:</div>
                  <div style={{ fontSize: "13px", color: "#9a3412" }}>
                    {currentEvaluation.keyPointsMissed.join(" • ")}
                  </div>
                </div>
              )}

              {currentEvaluation.suggestedImprovement && (
                <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "8px", padding: "12px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "bold", color: "#1d4ed8", marginBottom: "6px" }}>💡 Suggested Improvement:</div>
                  <p style={{ margin: "0", color: "#1e40af", fontSize: "14px" }}>{currentEvaluation.suggestedImprovement}</p>
                </div>
              )}
              {currentEvaluation.moduleToLearn && (
                <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid #dbeafe" }}>
                  <div style={{ fontSize: "12px", fontWeight: "bold", color: "#1d4ed8", marginBottom: "4px" }}>📚 Module to Learn:</div>
                  <span style={{ background: "#dbeafe", color: "#1d4ed8", padding: "4px 10px", borderRadius: "6px", fontSize: "13px", fontWeight: "600" }}>
                    {currentEvaluation.moduleToLearn}
                  </span>
                </div>
              )}
            </div>
          )}

          <form onSubmit={submitAnswer} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {evaluationError && (
              <p role="alert" style={{ margin: 0, padding: "10px 14px", borderRadius: "8px", background: "#fef2f2", color: "#b91c1c" }}>
                {evaluationError}
              </p>
            )}
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <textarea
                value={currentAnswer}
                onChange={(e) => {
                  committedRef.current = e.target.value;
                  setCurrentAnswer(e.target.value);
                  setInterimTranscript("");
                }}
                placeholder="Type your answer here... or speak using voice input below"
                rows={5}
                disabled={evaluating || voiceActive || audioTranscribing}
                style={{
                  flex: 1,
                  padding: "16px",
                  border: "2px solid #e2e8f0",
                  borderRadius: "12px",
                  fontSize: "15px",
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
              />
              <button
                type="button"
                onClick={toggleVoice}
                disabled={evaluating || voiceStarting || audioTranscribing || !voiceSupported}
                style={{
                  padding: "16px 20px",
                  background: voiceActive ? "#ef4444" : "linear-gradient(135deg, #f97316, #ea580c)",
                  color: "white",
                  border: "none",
                  borderRadius: "12px",
                  cursor: evaluating || voiceStarting || audioTranscribing || !voiceSupported ? "not-allowed" : "pointer",
                  fontWeight: "bold",
                  fontSize: "14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {voiceActive ? "🔴 Stop & transcribe" : voiceStarting ? "Requesting mic..." : audioTranscribing ? "⏳ Transcribing..." : voiceSupported ? "🎙️ Record answer" : "🎙️ Voice needs HTTPS / supported browser"}
              </button>
              <select
                value={voiceLanguage}
                onChange={(e) => setVoiceLanguage(e.target.value)}
                disabled={voiceActive || audioTranscribing || evaluating}
                title="Voice language"
                aria-label="Voice language"
                style={{ padding: "14px 10px", border: "2px solid #e2e8f0", borderRadius: "12px", color: "#334155", background: "#ffffff", cursor: "pointer" }}
              >
                <option value="en-IN">English (IN)</option>
                <option value="en-US">English (US)</option>
                <option value="hi-IN">Hindi</option>
              </select>
            </div>
            {interimTranscript && (
              <div style={{ fontSize: "13px", color: "#64748b", fontStyle: "italic", paddingLeft: "4px", marginBottom: "4px" }}>
                👂 Hearing: "{interimTranscript}"
              </div>
            )}
            <button
              type="submit"
              disabled={evaluating || voiceStarting || voiceActive || audioTranscribing || !currentAnswer.trim() || Boolean(currentEvaluation)}
              style={{
                padding: "16px 24px",
                background: evaluating || voiceStarting || audioTranscribing || voiceActive || currentEvaluation ? "#94a3b8" : "linear-gradient(135deg, #f97316, #ea580c)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                cursor: evaluating || voiceStarting || audioTranscribing || voiceActive ? "not-allowed" : "pointer",
                fontWeight: "bold",
                fontSize: "16px",
              }}
            >
              {evaluating ? "⏳ Evaluating..." : "Submit Answer & Get Feedback"}
            </button>
          </form>

          {currentEvaluation && !isComplete && (
            <div style={{ marginTop: "24px", textAlign: "center" }}>
              <button
                onClick={goToNextQuestion}
                style={{
                  padding: "14px 32px",
                  background: "#10b981",
                  color: "white",
                  border: "none",
                  borderRadius: "10px",
                  cursor: "pointer",
                  fontWeight: "bold",
                  fontSize: "15px",
                }}
              >
                ➡️ Next Question
              </button>
            </div>
          )}

          {currentQuestionIndex > 0 && !isComplete && (
            <div style={{ marginTop: "24px", textAlign: "center" }}>
              <button
                onClick={finishEarly}
                style={{
                  padding: "14px 32px",
                  background: "#f59e0b",
                  color: "white",
                  border: "none",
                  borderRadius: "10px",
                  cursor: "pointer",
                  fontWeight: "bold",
                  fontSize: "15px",
                }}
              >
                ⏹️ Submit Test & See Results
              </button>
            </div>
          )}
        </div>
      </section>
    );
  }

  // ============== RENDER: RESULTS ==============
  if (view === "results") {
    const totalScore = answers.length > 0 ? Math.round(answers.reduce((sum, a) => sum + (a.score || 0), 0) / answers.length) : 0;
    const lastEval = answers[answers.length - 1];

    return (
      <section className="section" style={{ minHeight: "100vh", padding: "40px 20px", background: "#f8fafc" }}>
        <div style={{ maxWidth: "800px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
            <div>
              <h1 style={{ fontSize: "32px", marginBottom: "8px", color: "#0f172a" }}>📋 Interview Results</h1>
              <p style={{ color: "#64748b", margin: "0" }}>{jobProfile?.title} • {jobProfile?.category}</p>
            </div>
            <button onClick={restartInterview} style={{ color: "#3b82f6", background: "none", border: "none", cursor: "pointer", fontWeight: "600" }}>
              New Interview
            </button>
          </div>

          <div style={{ background: "linear-gradient(135deg, #3b82f6, #10b981)", borderRadius: "20px", padding: "36px", color: "white", marginBottom: "32px", textAlign: "center" }}>
            <div style={{ fontSize: "14px", textTransform: "uppercase", letterSpacing: "2px", opacity: 0.9, marginBottom: "12px" }}>Overall Score</div>
            <div style={{ fontSize: "72px", fontWeight: "bold", marginBottom: "12px" }}>{totalScore}</div>
            <div style={{ fontSize: "18px", opacity: 0.9 }}>{totalScore >= 80 ? "Excellent!" : totalScore >= 60 ? "Good!" : "Keep Practicing!"}</div>
            <div style={{ marginTop: "16px", fontSize: "14px", opacity: 0.8 }}>{answers.length} of {questions.length} questions answered</div>
          </div>

          <div style={{ background: "#ffffff", border: "2px solid #e2e8f0", borderRadius: "16px", padding: "28px", marginBottom: "32px" }}>
            <h3 style={{ margin: "0 0 16px", color: "#0f172a", fontSize: "22px" }}>📝 Question-wise Marking</h3>
            <div style={{ display: "grid", gap: "10px" }}>
              {answers.map((item, index) => (
                <div key={index} style={{ border: "1px solid #e2e8f0", borderRadius: "12px", padding: "14px 16px", background: "#f8fafc" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "flex-start" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px" }}>
                        Q{index + 1} • {item.topic || "General"}
                      </div>
                      <div style={{ fontSize: "14px", fontWeight: "600", color: "#0f172a" }}>{item.question}</div>
                    </div>
                    <div style={{ fontSize: "22px", fontWeight: "bold", color: (item.score || 0) >= 70 ? "#15803d" : "#dc2626" }}>
                      {item.score || 0}
                      <span style={{ fontSize: "12px", color: "#94a3b8" }}>/100</span>
                    </div>
                  </div>
                  {item.marks && (
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                      {Object.entries(item.marks).map(([key, value]) => (
                        <span key={key} style={{ fontSize: "11px", background: "#eef2ff", color: "#4338ca", borderRadius: "6px", padding: "3px 8px", textTransform: "capitalize" }}>
                          {key}: {value}
                        </span>
                      ))}
                    </div>
                  )}
                  {item.suggestedImprovement && (
                    <p style={{ margin: "10px 0 0", fontSize: "13px", color: "#475569" }}>💡 {item.suggestedImprovement}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {evolution && evolution.totalInterviews > 0 && (
            <div style={{ background: "#eef2ff", border: "1px solid #c7d2fe", borderRadius: "16px", padding: "24px", marginBottom: "32px" }}>
              <h3 style={{ margin: "0 0 12px", color: "#3730a3", fontSize: "20px" }}>📈 Your Interview Evolution</h3>
              <p style={{ margin: "0 0 14px", color: "#4338ca", fontSize: "14px" }}>
                {evolution.totalInterviews} interview{evolution.totalInterviews > 1 ? "s" : ""} completed • Average score {evolution.averageScore}/100 • Trend{" "}
                <strong style={{ color: evolution.trend >= 0 ? "#15803d" : "#dc2626" }}>
                  {evolution.trend >= 0 ? "+" : ""}{evolution.trend} points
                </strong>
              </p>
              <div style={{ display: "flex", alignItems: "flex-end", gap: "6px", height: "70px" }}>
                {(evolution.evolution || []).slice(-10).map((entry, i) => (
                  <div key={i} title={`${entry.jobProfile}: ${entry.overallScore || 0}/100`} style={{ flex: 1, minWidth: "14px", height: `${Math.max(6, entry.overallScore || 0)}%`, background: "linear-gradient(180deg, #6366f1, #a855f7)", borderRadius: "5px 5px 0 0" }} />
                ))}
              </div>
            </div>
          )}

          <div style={{ marginBottom: "32px" }}>
            <h3 style={{ marginBottom: "16px", color: "#0f172a", fontSize: "22px" }}>⚠️ Areas to Improve</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {answers.some((a) => a.weaknesses?.length) ? (
                [...new Set(answers.flatMap((a) => a.weaknesses || []))].slice(0, 8).map((w, i) => (
                  <div
                    key={i}
                    style={{
                      background: "#fee2e2",
                      border: "1px solid #fca5a5",
                      borderRadius: "10px",
                      padding: "14px 18px",
                      color: "#991b1b",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span>{w}</span>
                    <span style={{ fontSize: "11px", fontWeight: "bold", textTransform: "uppercase", background: "#fecaca", color: "#991b1b", padding: "2px 8px", borderRadius: "6px" }}>
                      Needs Work
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: "10px", padding: "14px 18px", color: "#15803d" }}>
                  Great job! No major weaknesses identified.
                </div>
              )}
            </div>
          </div>

          {answers.some((a) => a.strengths?.length) && (
            <div style={{ marginBottom: "32px" }}>
              <h3 style={{ marginBottom: "16px", color: "#0f172a", fontSize: "22px" }}>✅ Your Strengths</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {[...new Set(answers.flatMap((a) => a.strengths || []))].slice(0, 10).map((s, i) => (
                  <span
                    key={i}
                    style={{
                      background: "#dcfce7",
                      border: "1px solid #86efac",
                      borderRadius: "24px",
                      padding: "6px 14px",
                      color: "#15803d",
                      fontSize: "13px",
                      fontWeight: "500",
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div style={{ background: "#ffffff", border: "2px solid #e2e8f0", borderRadius: "16px", padding: "28px", marginBottom: "32px" }}>
            <h3 style={{ margin: "0 0 16px", color: "#0f172a", fontSize: "22px" }}>🎯 Recommended Learning Module</h3>
            <p style={{ color: "#64748b", margin: "0 0 16px" }}>
              Based on your interview performance, focus on:
            </p>
            <div style={{ background: "#f8fafc", border: "2px solid #bfdbfe", borderRadius: "12px", padding: "24px", textAlign: "center" }}>
              <div style={{ fontSize: "12px", fontWeight: "bold", color: "#64748b", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px" }}>Module to Learn</div>
              <div style={{ fontSize: "28px", fontWeight: "bold", color: "#1d4ed8", marginBottom: "12px" }}>
                {[...answers].sort((a, b) => (a.score || 0) - (b.score || 0))[0]?.moduleToLearn || lastEval?.moduleToLearn || "General Studies"}
              </div>
              <p style={{ color: "#64748b", fontSize: "14px", margin: "0" }}>
                Study this module to improve your score in the next interview.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px" }}>
            <button onClick={restartInterview} style={{ flex: 1, padding: "16px", background: "#3b82f6", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", fontSize: "15px" }}>
              Take Another Interview
            </button>
            <Link to="/" style={{ flex: 1, padding: "16px", background: "#f1f5f9", color: "#0f172a", border: "none", borderRadius: "10px", textAlign: "center", textDecoration: "none", fontWeight: "bold", fontSize: "15px", display: "flex", alignItems: "center", justifyContent: "center" }}>
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return null;
}
