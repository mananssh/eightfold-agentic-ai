"use client";
import { useState, useEffect, useRef } from "react";
import { Send, Sparkles, Clock, CheckCircle, TrendingUp, Briefcase } from "lucide-react";

interface Message {
  sender: "user" | "bot";
  text: string;
  timestamp: number;
}

interface InterviewState {
  role: string;
  questionCount: number;
  conversationHistory: any[];
  done: boolean;
  initialized: boolean;
  currentPhase?: string;
  roundsCompleted?: string[];
  startTime?: number;
  duration?: number;
}

const ROLES = [
  { id: "software-engineer", name: "Software Engineer", icon: "💻", color: "from-blue-500 to-cyan-500" },
  { id: "product-manager", name: "Product Manager", icon: "📊", color: "from-purple-500 to-pink-500" },
  { id: "data-analyst", name: "Data Analyst", icon: "📈", color: "from-green-500 to-emerald-500" },
  { id: "sales-executive", name: "Sales Executive", icon: "💼", color: "from-orange-500 to-red-500" },
  { id: "ux-designer", name: "UX Designer", icon: "🎨", color: "from-pink-500 to-rose-500" },
  { id: "marketing-manager", name: "Marketing Manager", icon: "📱", color: "from-indigo-500 to-purple-500" }
];

export default function InterviewPage() {
  const [state, setState] = useState<InterviewState>({
    role: "software-engineer",
    questionCount: 0,
    conversationHistory: [],
    done: false,
    initialized: false
  });

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!loading && inputRef.current) {
      inputRef.current.focus();
    }
  }, [loading]);

  async function startInterview() {
    setStarted(true);
    setLoading(true);

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, userMessage: "start" })
      });

      const data = await res.json();
      setMessages([{ sender: "bot", text: data.reply, timestamp: Date.now() }]);
      setState(data.state);
    } catch (error) {
      console.error("Error starting interview:", error);
      setMessages([{ 
        sender: "bot", 
        text: "Sorry, there was an error starting the interview. Please try again.", 
        timestamp: Date.now() 
      }]);
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage() {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { sender: "user", text: userMessage, timestamp: Date.now() }]);
    setLoading(true);

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, userMessage })
      });

      const data = await res.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      setMessages(prev => [...prev, { sender: "bot", text: data.reply, timestamp: Date.now() }]);
      setState(data.state);
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [...prev, { 
        sender: "bot", 
        text: "Sorry, I encountered an error. Please try again.", 
        timestamp: Date.now() 
      }]);
    } finally {
      setLoading(false);
    }
  }

  function resetInterview() {
    setState({
      role: state.role,
      questionCount: 0,
      conversationHistory: [],
      done: false,
      initialized: false
    });
    setMessages([]);
    setStarted(false);
    setInput("");
  }

  const selectedRole = ROLES.find(r => r.id === state.role) || ROLES[0];

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      {/* Header */}
      <div className="border-b border-white/10 bg-black/20 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold">AI Interview Practice</h1>
                <p className="text-sm text-gray-400">Master your next interview</p>
              </div>
            </div>
            
            {started && !state.done && state.initialized && (
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <span className="text-gray-300">{state.questionCount} questions asked</span>
                </div>
                {state.currentPhase && (
                  <div className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-500/30 text-sm text-blue-300">
                    {state.currentPhase}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {!started ? (
          /* Setup Screen */
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold mb-4 bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Choose Your Interview Role
              </h2>
              <p className="text-gray-400 text-lg">
                Practice with AI-powered interviews tailored to your target position
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {ROLES.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setState(prev => ({ ...prev, role: role.id }))}
                  className={`group relative p-6 rounded-2xl border-2 transition-all duration-300 ${
                    state.role === role.id
                      ? "border-blue-500 bg-blue-500/10 scale-105"
                      : "border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`text-4xl p-3 rounded-xl bg-linear-to-br ${role.color} bg-opacity-20`}>
                      {role.icon}
                    </div>
                    <div className="flex-1 text-left">
                      <h3 className="text-xl font-semibold mb-1">{role.name}</h3>
                      <p className="text-sm text-gray-400">
                        Realistic interview questions & scenarios
                      </p>
                    </div>
                    {state.role === role.id && (
                      <CheckCircle className="w-6 h-6 text-blue-400" />
                    )}
                  </div>
                </button>
              ))}
            </div>

            <div className="bg-linear-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                  {selectedRole.icon}
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-2">{selectedRole.name}</h3>
                  <p className="text-gray-300">
                    Experience a dynamic, adaptive interview that flows naturally based on your answers.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-white/5 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                    <span className="font-semibold">Dynamic Flow</span>
                  </div>
                  <p className="text-sm text-gray-400">AI decides when to dive deeper or move on</p>
                </div>
                <div className="bg-white/5 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-5 h-5 text-green-400" />
                    <span className="font-semibold">Adaptive Questions</span>
                  </div>
                  <p className="text-sm text-gray-400">Questions tailored to your responses</p>
                </div>
                <div className="bg-white/5 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Briefcase className="w-5 h-5 text-blue-400" />
                    <span className="font-semibold">Real Interview Feel</span>
                  </div>
                  <p className="text-sm text-gray-400">Covers all key rounds naturally</p>
                </div>
                <div className="bg-white/5 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                    <span className="font-semibold">Detailed Feedback</span>
                  </div>
                  <p className="text-sm text-gray-400">Comprehensive evaluation at the end</p>
                </div>
              </div>

              <button
                onClick={startInterview}
                disabled={loading}
                className="w-full py-4 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 font-semibold text-lg transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-blue-500/25"
              >
                {loading ? "Starting Interview..." : "Start Interview"}
              </button>
            </div>
          </div>
        ) : (
          /* Interview Screen */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Chat */}
            <div className="lg:col-span-2">
              <div className="bg-gray-800/50 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl flex flex-col h-[calc(100vh-200px)]">
                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {messages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"} animate-fade-in`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-6 py-4 ${
                          msg.sender === "user"
                            ? "bg-linear-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/25"
                            : "bg-gray-700/50 border border-white/10 text-gray-100"
                        }`}
                      >
                        <div className="whitespace-pre-wrap leading-relaxed">
                          {msg.text}
                        </div>
                        <div className={`text-xs mt-2 ${msg.sender === "user" ? "text-blue-100" : "text-gray-400"}`}>
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-gray-700/50 border border-white/10 rounded-2xl px-6 py-4">
                        <div className="flex gap-2">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                {!state.done && (
                  <div className="p-6 border-t border-white/10 bg-gray-900/50">
                    <div className="flex gap-3">
                      <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                        placeholder="Type your answer..."
                        disabled={loading}
                        className="flex-1 bg-gray-800 border border-white/10 rounded-xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      />
                      <button
                        onClick={sendMessage}
                        disabled={loading || !input.trim()}
                        className="px-6 py-4 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-105 shadow-lg shadow-blue-500/25"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-3">
                      Press Enter to send • Take your time and answer thoughtfully
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Role Info */}
              <div className="bg-linear-to-br from-gray-800/80 to-gray-800/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`text-3xl p-2 rounded-xl bg-linear-to-br ${selectedRole.color} bg-opacity-20`}>
                    {selectedRole.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-gray-400">Current Role</h3>
                    <p className="text-lg font-bold">{selectedRole.name}</p>
                  </div>
                </div>
                <button
                  onClick={resetInterview}
                  className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-all text-sm font-medium"
                >
                  Change Role
                </button>
              </div>

              {/* Progress Stats */}
              {state.initialized && !state.done && (
                <div className="bg-linear-to-br from-gray-800/80 to-gray-800/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-400" />
                    Interview Progress
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400 text-sm">Questions Asked</span>
                      <span className="text-2xl font-bold text-blue-400">{state.questionCount}</span>
                    </div>
                    
                    {state.currentPhase && (
                      <div className="pt-3 border-t border-white/10">
                        <span className="text-gray-400 text-sm block mb-2">Current Phase</span>
                        <div className="px-3 py-2 rounded-lg bg-linear-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 text-center">
                          <span className="font-semibold text-blue-300">{state.currentPhase}</span>
                        </div>
                      </div>
                    )}

                    {state.roundsCompleted && state.roundsCompleted.length > 0 && (
                      <div className="pt-3 border-t border-white/10">
                        <span className="text-gray-400 text-sm block mb-2">Completed Rounds</span>
                        <div className="flex flex-wrap gap-2">
                          {state.roundsCompleted.map((round, i) => (
                            <div key={i} className="px-2 py-1 rounded-md bg-green-500/20 border border-green-500/30 text-xs text-green-300">
                              ✓ {round}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tips */}
              <div className="bg-linear-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-2xl p-6">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-blue-400" />
                  Interview Tips
                </h3>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-400 mt-1">•</span>
                    <span>Use the STAR method for behavioral questions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-400 mt-1">•</span>
                    <span>Provide specific examples from experience</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-400 mt-1">•</span>
                    <span>Think out loud to show your process</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-400 mt-1">•</span>
                    <span>Ask clarifying questions when needed</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}