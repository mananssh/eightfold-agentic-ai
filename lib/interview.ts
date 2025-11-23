import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const llm = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  apiKey: process.env.GOOGLE_API_KEY!
});

// Role-specific interview configurations
const ROLE_CONFIGS: Record<string, { rounds: string[]; focus: string[]; typical_duration: string }> = {
  "software-engineer": {
    rounds: ["Technical Screening", "Data Structures & Algorithms", "System Design", "Behavioral"],
    focus: ["coding problems", "algorithmic thinking", "system architecture", "teamwork"],
    typical_duration: "45-60 minutes"
  },
  "product-manager": {
    rounds: ["Product Sense", "Analytical Thinking", "Leadership", "Behavioral"],
    focus: ["product strategy", "metrics & analytics", "stakeholder management", "prioritization"],
    typical_duration: "45-60 minutes"
  },
  "data-analyst": {
    rounds: ["SQL & Data Manipulation", "Statistical Analysis", "Business Intelligence", "Behavioral"],
    focus: ["data querying", "statistical methods", "visualization", "business insights"],
    typical_duration: "45-60 minutes"
  },
  "sales-executive": {
    rounds: ["Sales Strategy", "Objection Handling", "Client Management", "Behavioral"],
    focus: ["deal closing", "relationship building", "negotiation", "quota achievement"],
    typical_duration: "30-45 minutes"
  },
  "ux-designer": {
    rounds: ["Portfolio Review", "Design Thinking", "User Research", "Behavioral"],
    focus: ["design process", "user empathy", "prototyping", "collaboration"],
    typical_duration: "45-60 minutes"
  },
  "marketing-manager": {
    rounds: ["Campaign Strategy", "Growth Tactics", "Analytics", "Behavioral"],
    focus: ["brand positioning", "customer acquisition", "ROI optimization", "cross-functional leadership"],
    typical_duration: "45-60 minutes"
  }
};

function clean(content: any): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map(x => x.text ?? x.content ?? "").join("\n");
  }
  if (typeof content === "object") {
    return content.text ?? content.content ?? JSON.stringify(content);
  }
  return String(content);
}

export async function interviewAgent(state: any, userInput: string) {
  const roleConfig = ROLE_CONFIGS[state.role] || ROLE_CONFIGS["software-engineer"];

  // 0. Initialize interview
  if (!state.initialized) {
    const initPrompt = `
You are an expert ${state.role} interviewer conducting a realistic interview.

Interview structure for ${state.role}:
- Typical rounds: ${roleConfig.rounds.join(", ")}
- Key focus areas: ${roleConfig.focus.join(", ")}
- Duration: ${roleConfig.typical_duration}

Your task: Generate the FIRST question to start this interview.
- Make it a strong opening question (not "tell me about yourself")
- For software engineers: Consider starting with a technical screening question
- For product managers: Consider a product sense or strategy question
- For data analysts: Consider a SQL or data interpretation question
- Make it realistic and engaging

Respond with ONLY the question, nothing else.
`;

    const res = await llm.invoke(initPrompt);
    const firstQuestion = clean(res.content).trim();

    return {
      reply: `Welcome to your ${state.role} interview! 🎯\n\nI'll be conducting a dynamic interview covering: ${roleConfig.rounds.join(", ")}.\n\nThe interview will adapt based on your responses. Let's begin!\n\n**Question 1:**\n${firstQuestion}`,
      state: {
        ...state,
        initialized: true,
        questionCount: 1,
        conversationHistory: [
          { role: "interviewer", content: firstQuestion }
        ],
        currentPhase: roleConfig.rounds[0],
        startTime: Date.now(),
        roundsCompleted: []
      }
    };
  }

  // Build conversation context
  const conversationContext = state.conversationHistory
    .map((msg: any) => {
      if (msg.role === "interviewer") return `Interviewer: ${msg.content}`;
      if (msg.role === "candidate") return `Candidate: ${msg.content}`;
      return "";
    })
    .join("\n\n");

  // 1. Process candidate's answer and decide next action
  const answer = userInput;
  
  const decisionPrompt = `
You are interviewing a candidate for a ${state.role} position.

Interview context:
- Current phase: ${state.currentPhase}
- Questions asked so far: ${state.questionCount}
- Rounds to cover: ${roleConfig.rounds.join(", ")}
- Completed rounds: ${state.roundsCompleted.join(", ") || "None yet"}
- Focus areas: ${roleConfig.focus.join(", ")}

Conversation so far:
${conversationContext}

Candidate's latest answer: "${answer}"

Analyze the answer and decide the BEST next action:

1. **FOLLOW_UP** - If the answer needs deeper probing or clarification
2. **NEXT_QUESTION** - If satisfied with the answer, move to a new question in the same round
3. **NEXT_ROUND** - If the current round is complete, transition to the next round
4. **FINISH** - If you've covered all key areas comprehensively (typically after 6-10 questions total)

Consider:
- Quality and depth of the answer
- Whether you've explored this area enough
- If you need to cover other important aspects
- Natural interview flow and time

Respond in this EXACT format:
ACTION: [FOLLOW_UP|NEXT_QUESTION|NEXT_ROUND|FINISH]
REASONING: [1-2 sentences explaining why]
${state.questionCount < 3 ? "\nNOTE: Interview just started, don't finish yet" : ""}
${state.questionCount >= 12 ? "\nNOTE: Interview is getting long, consider wrapping up if key areas are covered" : ""}
`;

  const decisionRes = await llm.invoke(decisionPrompt);
  const decisionText = clean(decisionRes.content);
  
  const actionMatch = decisionText.match(/ACTION:\s*(FOLLOW_UP|NEXT_QUESTION|NEXT_ROUND|FINISH)/i);
  const action = actionMatch ? actionMatch[1].toUpperCase() : "NEXT_QUESTION";

  // Update conversation history
  const updatedHistory = [
    ...state.conversationHistory,
    { role: "candidate", content: answer }
  ];

  // Handle FINISH action
  if (action === "FINISH") {
    const duration = Math.round((Date.now() - state.startTime) / 60000);
    
    const finalPrompt = `
Complete ${state.role} interview transcript:

${updatedHistory.map((msg: any, i: number) => 
  msg.role === "interviewer" ? `\nQ${Math.floor(i/2) + 1}: ${msg.content}` : `A: ${msg.content}`
).join("\n")}

Total questions: ${state.questionCount}
Duration: ${duration} minutes

Provide a comprehensive evaluation:

**Overall Performance Summary:**
[2-3 sentences on overall impression]

**Key Strengths:**
- [List 3-4 specific strengths with examples from their answers]

**Areas for Improvement:**
- [List 2-3 areas with specific, actionable advice]

**Detailed Scores:**
- Technical/Domain Knowledge: X/10 [brief justification]
- Problem-Solving & Critical Thinking: X/10 [brief justification]
- Communication & Clarity: X/10 [brief justification]
- Cultural Fit & Behavioral: X/10 [brief justification]

**Overall Score: X.X/10**

**Hiring Recommendation:**
[Strong Hire / Hire / Maybe / No Hire] 

**Justification:**
[2-3 sentences explaining the recommendation]

**Development Recommendations:**
[3-4 specific things they should work on for future interviews]

Be honest, specific, and constructive. Base everything on actual answers provided.
`;

    const final = await llm.invoke(finalPrompt);

    return {
      reply: `**Interview Complete!** ✨\n\nThank you for your time. You answered ${state.questionCount} questions over ${duration} minutes.\n\n---\n\n${clean(final.content)}`,
      state: {
        ...state,
        conversationHistory: updatedHistory,
        done: true,
        duration
      }
    };
  }

  // Generate next question/follow-up
  let nextPrompt = "";
  let updatedState = { ...state };

  if (action === "FOLLOW_UP") {
    nextPrompt = `
Based on the candidate's answer: "${answer}"

Generate ONE concise follow-up question (1-2 sentences) that:
- Probes deeper into a specific aspect they mentioned
- Tests practical application or asks for a concrete example
- Challenges them to think critically
- Stays relevant to ${state.currentPhase}

Make it natural and conversational. Respond with ONLY the question.
`;
    updatedState.questionCount = state.questionCount;
  } 
  else if (action === "NEXT_ROUND") {
    const nextRoundIndex = state.roundsCompleted.length;
    const nextRound = roleConfig.rounds[nextRoundIndex + 1] || roleConfig.rounds[nextRoundIndex];
    
    nextPrompt = `
The candidate has completed the ${state.currentPhase} round.

Now transition to: ${nextRound}

Generate a NEW question for this round that:
- Clearly belongs to ${nextRound}
- Is challenging and realistic for a ${state.role} interview
- Is different from what you've asked before
- Tests a different skill/area

For context, here's what you've covered:
${conversationContext.substring(0, 500)}...

Respond with ONLY the question.
`;
    updatedState = {
      ...state,
      questionCount: state.questionCount + 1,
      currentPhase: nextRound,
      roundsCompleted: [...state.roundsCompleted, state.currentPhase]
    };
  }
  else { // NEXT_QUESTION
    nextPrompt = `
You're still in the ${state.currentPhase} round.

Previous questions in this round:
${conversationContext.substring(Math.max(0, conversationContext.length - 800))}

Generate a NEW question that:
- Covers a different aspect of ${state.currentPhase}
- Is realistic for a ${state.role} interview
- Builds on the conversation naturally
- Tests something you haven't fully explored yet

Respond with ONLY the question.
`;
    updatedState.questionCount = state.questionCount + 1;
  }

  const nextRes = await llm.invoke(nextPrompt);
  const nextContent = clean(nextRes.content).trim();

  updatedState.conversationHistory = [
    ...updatedHistory,
    { role: "interviewer", content: nextContent }
  ];

  // Format response
  let formattedReply = "";
  
  if (action === "NEXT_ROUND") {
    formattedReply = `**Moving to: ${updatedState.currentPhase}** 🎯\n\n**Question ${updatedState.questionCount}:**\n${nextContent}`;
  } else if (action === "FOLLOW_UP") {
    formattedReply = `**Follow-up:**\n${nextContent}`;
  } else {
    formattedReply = `**Question ${updatedState.questionCount}:**\n${nextContent}`;
  }

  return {
    reply: formattedReply,
    state: updatedState
  };
}

export function getAvailableRoles() {
  return Object.keys(ROLE_CONFIGS).map(key => ({
    id: key,
    name: key.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
    rounds: ROLE_CONFIGS[key].rounds
  }));
}