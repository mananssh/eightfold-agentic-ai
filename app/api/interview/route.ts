import { NextRequest, NextResponse } from "next/server";
import { interviewAgent } from "@/lib/interview";

export async function POST(req: NextRequest) {
  const { state, userMessage } = await req.json();

  const { reply, state: newState } = await interviewAgent(state, userMessage);

  return NextResponse.json({
    reply,
    state: newState
  });
}
