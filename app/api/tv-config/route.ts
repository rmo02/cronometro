import { NextResponse } from "next/server"

interface Block {
  duration: string
}

interface ProgramConfig {
  program: string
  startTime: string
  productionTime: string
  blocks: Block[]
  ip: string
  fade: string
  programStarted?: boolean
  actualStartTime?: string
}

let sharedConfig: ProgramConfig | null = null

export async function GET() {
  return NextResponse.json(
    sharedConfig || {
      program: "",
      startTime: "00:00:00",
      productionTime: "01:00:00",
      blocks: Array(6)
        .fill(null)
        .map(() => ({ duration: "00:00:00" })),
      ip: "00:00:00",
      fade: "00:00:00",
      programStarted: false,
      actualStartTime: null,
    },
  )
}

export async function POST(request: Request) {
  try {
    const config: ProgramConfig = await request.json()
    sharedConfig = config
    return NextResponse.json({ success: true, config: sharedConfig })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Invalid data" }, { status: 400 })
  }
}

export async function DELETE() {
  sharedConfig = null
  return NextResponse.json({ success: true, message: "Config cleared" })
}
