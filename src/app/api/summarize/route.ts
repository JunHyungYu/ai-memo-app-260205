import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'

export async function POST(request: NextRequest) {
  try {
    const { content } = await request.json()

    if (!content) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 }
      )
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured' },
        { status: 500 }
      )
    }

    const genAI = new GoogleGenAI({ apiKey })
    
    // The user requested gemini-2.5-flash-lite
    // Note: If this specific model version is not available, we might need to fallback or check docs.
    // Based on the prompt, we use exactly what was requested.
    const model = 'gemini-2.5-flash-lite'

    const response = await genAI.models.generateContent({
      model: model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `다음 메모 내용을 간단명료하게 요약해줘:\n\n${content}`,
            },
          ],
        },
      ],
    })

    const summary = response.text

    return NextResponse.json({ summary })
  } catch (error) {
    console.error('Error in summarize API:', error)
    return NextResponse.json(
      { error: 'Failed to summarize memo' },
      { status: 500 }
    )
  }
}
