"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Settings, Wifi } from "lucide-react"
import { useRouter } from "next/navigation"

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

const PROGRAMS = [
  { id: "BDS", name: "Bom Dia Sábado", logo: "/images/bds.png" },
  { id: "Daqui", name: "Daqui", logo: "/images/daqui.png" },
  { id: "BDM", name: "Bom Dia Maranhão", logo: "/images/bdm.png" },
  { id: "JM2", name: "JM2", logo: "/images/jm2.png" },
  { id: "JM1", name: "JM1", logo: "/images/jm1.png" },
  { id: "GEMA", name: "Globo Esporte Maranhão", logo: "/images/gema.png" },
]

const getLastFilledBlock = (blocks: Block[]): { index: number; duration: string } => {
  let lastIndex = -1
  let lastDuration = "00:00:00"

  blocks.forEach((block, index) => {
    if (block.duration !== "00:00:00") {
      lastIndex = index
      lastDuration = block.duration
    }
  })

  return { index: lastIndex, duration: lastDuration }
}

export default function TVTimer() {
  const router = useRouter()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [config, setConfig] = useState<ProgramConfig | null>(null)
  const [isConnected, setIsConnected] = useState(true)
  const [mounted, setMounted] = useState(false)
  const [timeStatus, setTimeStatus] = useState("ok")

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const response = await fetch("/api/tv-config")
        if (response.ok) {
          const data = await response.json()
          setConfig(data)
          setIsConnected(true)
        } else {
          setIsConnected(false)
        }
      } catch (error) {
        console.error("Erro ao carregar configuração:", error)
        setIsConnected(false)
      }
    }

    loadConfig()
    const interval = setInterval(loadConfig, 2000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatTime = (date: Date) => {
    const hours = String(date.getHours()).padStart(2, "0")
    const minutes = String(date.getMinutes()).padStart(2, "0")
    const seconds = String(date.getSeconds()).padStart(2, "0")
    return `${hours}:${minutes}:${seconds}`
  }

  const formatDuration = (seconds: number) => {
    const h = Math.floor(Math.abs(seconds) / 3600)
    const m = Math.floor((Math.abs(seconds) % 3600) / 60)
    const s = Math.abs(seconds) % 60
    const sign = seconds < 0 ? "-" : ""
    return `${sign}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
  }

  const formatDate = (date: Date) => {
    const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]
    const day = days[date.getDay()]
    const dateStr = date.toLocaleDateString("pt-BR")
    return `${day}, ${dateStr}`
  }

  const timeToSeconds = (timeStr: string): number => {
    const parts = timeStr.split(":")
    if (parts.length !== 3) return 0
    const hours = Number.parseInt(parts[0]) || 0
    const minutes = Number.parseInt(parts[1]) || 0
    const seconds = Number.parseInt(parts[2]) || 0
    return hours * 3600 + minutes * 60 + seconds
  }

  const getTotalBlockTime = (): number => {
    if (!config) return 0
    return config.blocks.reduce((total, block) => total + timeToSeconds(block.duration), 0)
  }

  const hasBlocks = (): boolean => {
    if (!config) return false
    return config.blocks.some((block) => block.duration !== "00:00:00")
  }

  const getRemainingProductionTime = (): number => {
    if (!config) return 0

    const totalProduction = timeToSeconds(config.productionTime)
    const ipTime = config.ip ? timeToSeconds(config.ip) : 0
    const fadeTime = config.fade ? timeToSeconds(config.fade) : 0

    const baseProduction = totalProduction - ipTime - fadeTime

    const blockTime = getTotalBlockTime()
    const remaining = baseProduction - blockTime

    return remaining
  }

  const getProgramTime = (): number => {
    if (!config) return 0

    const totalProduction = timeToSeconds(config.productionTime)
    const ipTime = config.ip ? timeToSeconds(config.ip) : 0
    const fadeTime = config.fade ? timeToSeconds(config.fade) : 0
    const baseProduction = totalProduction - ipTime - fadeTime

    const programTime = baseProduction + fadeTime

    if (config.programStarted && config.actualStartTime) {
      const actualStartSeconds = timeToSeconds(config.actualStartTime)
      const currentSeconds = currentTime.getHours() * 3600 + currentTime.getMinutes() * 60 + currentTime.getSeconds()
      const elapsedSeconds = currentSeconds - actualStartSeconds

      return programTime - elapsedSeconds
    }

    return programTime
  }

  const getTimeUntilStart = (): number => {
    if (!config) return 0
    const startSeconds = timeToSeconds(config.startTime)
    const currentSeconds = currentTime.getHours() * 3600 + currentTime.getMinutes() * 60 + currentTime.getSeconds()
    let timeUntil = startSeconds - currentSeconds

    if (timeUntil < -12 * 3600) {
      timeUntil += 24 * 3600
    }

    if (!config.programStarted && timeUntil < 0) {
      return 0
    }

    return timeUntil
  }

  const timeUntilStart = getTimeUntilStart()

  const hasValidConfig = config && config.startTime !== "00:00:00"

  const selectedProgram = PROGRAMS.find((p) => p.id === config?.program)

  const goToConfig = () => {
    router.push("/config")
  }

  const getStartAlertStatus = () => {
    if (!config || config.programStarted) return null
    if (timeUntilStart <= 0) return "waiting"
    if (timeUntilStart <= 60) return "critical" // 1 minuto - crítico
    if (timeUntilStart <= 180) return "red" // 3 minutos - vermelho
    if (timeUntilStart <= 300) return "orange" // 5 minutos - laranja
    if (timeUntilStart <= 600) return "yellow" // 10 minutos - amarelo
    return null
  }

  const startAlertStatus = getStartAlertStatus()

  useEffect(() => {
    if (hasValidConfig) {
      if (!config) return

      const remainingProductionTime = getRemainingProductionTime()
      if (remainingProductionTime < -300) {
        setTimeStatus("danger")
      } else if (remainingProductionTime < 0) {
        setTimeStatus("warning")
      } else {
        setTimeStatus("ok")
      }
    }
  }, [config, currentTime])

  if (!mounted) {
    return (
      <main className="min-h-screen bg-black text-white">
        <header className="relative h-40 overflow-hidden">
          <img src="/images/mira.png" alt="logo do programa" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/60" />
        </header>
        <div className="container mx-auto px-6 py-12 max-w-475 flex items-center justify-center min-h-[calc(100vh-10rem)]">
          <div className="text-zinc-500 text-xl">Carregando...</div>
        </div>
      </main>
    )
  }

  return (
    <main className="h-screen bg-black text-white flex flex-col overflow-hidden relative px-6">
      {startAlertStatus === "critical" && (
        <div className="absolute inset-0 bg-red-500/10 animate-pulse z-0 pointer-events-none" />
      )}

      <header className="relative h-28 overflow-hidden shrink-0 z-10">
        <div className="absolute inset-0 bg-black/98 backdrop-blur-xl border-b border-slate-800/50" />

        {selectedProgram && (
          <div className="absolute left-10 top-1/2 -translate-y-1/2 z-10">
            <div className="relative">
              <div className="absolute inset-0 blur-2xl bg-blue-500/20 rounded-full scale-150" />
              <img
                src={selectedProgram.logo || "/placeholder.svg"}
                alt={selectedProgram.name}
                className="relative h-16 w-auto object-contain drop-shadow-2xl"
              />
            </div>
          </div>
        )}

        <div className="absolute top-5 left-5 flex items-center gap-2 text-xs z-20">
          {isConnected ? (
            <span className="flex items-center gap-2 text-emerald-300 bg-emerald-950/95 backdrop-blur-2xl px-4 py-2 rounded-full border border-emerald-400/30 shadow-2xl shadow-emerald-500/10">
              <Wifi className="w-3.5 h-3.5" />
              <span className="font-semibold">Online</span>
            </span>
          ) : (
            <span className="flex items-center gap-2 text-red-300 bg-red-950/95 backdrop-blur-2xl px-4 py-2 rounded-full border border-red-400/30 shadow-2xl shadow-red-500/10">
              <Wifi className="w-3.5 h-3.5" />
              <span className="font-semibold">Offline</span>
            </span>
          )}
        </div>

        <Button
          onClick={goToConfig}
          size="sm"
          className="absolute top-5 right-5 bg-slate-900/95 hover:bg-slate-800/95 border border-slate-600/40 backdrop-blur-2xl shadow-2xl shadow-slate-900/50 transition-all hover:scale-105 hover:shadow-blue-500/20 z-20"
        >
          <Settings className="w-4 h-4 mr-2" />
          <span className="font-semibold">Config</span>
        </Button>
      </header>

      <div className="relative flex-1 flex flex-col px-8 py-6 gap-6 overflow-hidden z-10">
        <div className="grid grid-cols-3 gap-6 h-[35%]">
          <Card className="relative overflow-hidden bg-linear-to-br from-slate-950/98 via-black to-slate-950/98 backdrop-blur-xl border border-slate-800/60 p-6 shadow-2xl shadow-black/80 flex flex-col justify-center group hover:shadow-blue-500/20 transition-all">
            <div className="absolute inset-0 bg-linear-to-br from-blue-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/60" />
            <div className="relative space-y-2">
              <h3 className="text-lg font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Hora Atual</h3>
              <div className="text-7xl font-mono font-black text-white tabular-nums tracking-tighter leading-none drop-shadow-2xl">
                {formatTime(currentTime)}
              </div>
              <div className="text-sm text-slate-400 font-semibold pt-2 tracking-wide">{formatDate(currentTime)}</div>
            </div>
          </Card>

          <Card
            className={`relative col-span-2 border-2 p-10 shadow-2xl transition-all duration-300 flex flex-col justify-center overflow-hidden group ${
              startAlertStatus === "critical"
                ? "bg-linear-to-br from-red-950/95 via-black to-red-950/80 border-red-400/30 shadow-red-500/60 animate-pulse"
                : startAlertStatus === "red"
                  ? "bg-linear-to-br from-red-950/90 via-black to-red-950/80 border-red-500/70 shadow-red-500/40 animate-pulse"
                  : startAlertStatus === "orange"
                    ? "bg-linear-to-br from-orange-950/90 via-black to-orange-950/80 border-orange-500/70 shadow-orange-500/40 animate-pulse"
                    : startAlertStatus === "yellow"
                      ? "bg-linear-to-br from-yellow-950/90 via-black to-yellow-950/80 border-yellow-500/70 shadow-yellow-500/40 animate-pulse"
                      : startAlertStatus === "waiting"
                        ? "bg-linear-to-br from-purple-950/95 via-black to-purple-950/80 border-purple-500/70 shadow-purple-500/60 animate-pulse"
                        : config?.programStarted
                          ? "bg-linear-to-br from-emerald-950/90 via-black to-emerald-950/80 border-emerald-500/60 shadow-emerald-500/30 hover:shadow-emerald-500/40"
                          : "bg-linear-to-br from-slate-950/90 via-black to-slate-950/80 border-slate-600/70 backdrop-blur-xl shadow-slate-500/20"
            }`}
          >
            {startAlertStatus && startAlertStatus !== "waiting" && (
              <div
                className={`absolute top-0 left-0 right-0 h-12 animate-pulse ${
                  startAlertStatus === "critical"
                    ? "bg-red-500"
                    : startAlertStatus === "red"
                      ? "bg-red-500/80"
                      : startAlertStatus === "orange"
                        ? "bg-orange-500/80"
                        : "bg-yellow-500/80"
                }`}
              />
            )}

            <div
              className={`absolute inset-0 opacity-30 ${
                startAlertStatus === "critical"
                  ? "bg-linear-to-r from-red-500/40 via-transparent to-red-500/40 animate-pulse"
                  : startAlertStatus === "red"
                    ? "bg-linear-to-r from-red-500/20 via-transparent to-red-500/20 animate-pulse"
                    : startAlertStatus === "orange"
                      ? "bg-linear-to-r from-orange-500/20 via-transparent to-orange-500/20 animate-pulse"
                      : startAlertStatus === "yellow"
                        ? "bg-linear-to-r from-yellow-500/20 via-transparent to-yellow-500/20 animate-pulse"
                        : startAlertStatus === "waiting"
                          ? "bg-linear-to-r from-purple-500/20 via-transparent to-purple-500/20 animate-pulse"
                          : config?.programStarted
                            ? "bg-linear-to-r from-emerald-500/20 via-transparent to-emerald-500/20"
                            : "bg-linear-to-r from-slate-500/10 via-transparent to-slate-500/10"
              }`}
            />

            <div className="relative space-y-5">
              {startAlertStatus && startAlertStatus !== "waiting" && !config?.programStarted && (
                <div
                  className={`absolute -top-2.5 right-0 px-4 py-2.5 rounded-full text-sm font-black uppercase tracking-wider animate-pulse ${
                    startAlertStatus === "critical"
                      ? "bg-red-500 text-white"
                      : startAlertStatus === "red"
                        ? "bg-red-500/80 text-red-100"
                        : startAlertStatus === "orange"
                          ? "bg-orange-500/80 text-orange-100"
                          : "bg-yellow-500/80 text-yellow-100"
                  }`}
                >
                  {startAlertStatus === "critical"
                    ? "ATENÇÃO!"
                    : startAlertStatus === "red"
                      ? "PREPARE-SE"
                      : startAlertStatus === "orange"
                        ? "EM BREVE"
                        : "AGUARDE"}
                </div>
              )}

              <h3
                className={`text-center text-xl font-black uppercase tracking-[0.35em] drop-shadow-lg ${
                  startAlertStatus === "critical"
                    ? "text-red-100"
                    : startAlertStatus === "red"
                      ? "text-red-200"
                      : startAlertStatus === "orange"
                        ? "text-orange-200"
                        : startAlertStatus === "yellow"
                          ? "text-yellow-200"
                          : startAlertStatus === "waiting"
                            ? "text-purple-200"
                            : config?.programStarted
                              ? "text-emerald-200"
                              : "text-slate-300"
                }`}
              >
                {config?.programStarted ? "FIM DO PROGRAMA" : "INÍCIO DO PROGRAMA"}
              </h3>
              <div
                className={`text-center font-mono font-black tabular-nums tracking-tight leading-none drop-shadow-2xl ${
                  startAlertStatus === "critical"
                    ? "text-9xl text-red-100"
                    : startAlertStatus === "red"
                      ? "text-9xl text-red-200"
                      : startAlertStatus === "orange"
                        ? "text-9xl text-orange-200"
                        : startAlertStatus === "yellow"
                          ? "text-9xl text-yellow-200"
                          : startAlertStatus === "waiting"
                            ? "text-9xl text-purple-200"
                            : config?.programStarted
                              ? "text-9xl text-emerald-200"
                              : "text-9xl text-slate-300"
                }`}
              >
                {hasValidConfig
                  ? config?.programStarted
                    ? formatDuration(getProgramTime())
                    : formatDuration(timeUntilStart)
                  : "00:00:00"}
              </div>

              {startAlertStatus === "waiting" && (
                <div className="text-center">
                  <div className="inline-block px-6 py-2 bg-purple-500/50 border-2 border-purple-300/60 rounded-xl animate-pulse backdrop-blur-xl shadow-lg shadow-purple-500/30">
                    <p className="text-purple-50 font-black text-lg uppercase tracking-[0.2em]">AGUARDANDO INÍCIO</p>
                  </div>
                </div>
              )}

              {startAlertStatus && startAlertStatus !== "waiting" && !config?.programStarted && (
                <div className="text-center pt-2">
                  <span
                    className={`text-lg font-semibold ${
                      startAlertStatus === "critical"
                        ? "text-red-200"
                        : startAlertStatus === "red"
                          ? "text-red-300"
                          : startAlertStatus === "orange"
                            ? "text-orange-300"
                            : "text-yellow-300"
                    }`}
                  >
                    {startAlertStatus === "critical"
                      ? "MENOS DE 1 MINUTO!"
                      : startAlertStatus === "red"
                        ? "Menos de 3 minutos"
                        : startAlertStatus === "orange"
                          ? "Menos de 5 minutos"
                          : "Menos de 10 minutos"}
                  </span>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-6 flex-1 min-h-0">
          <Card className="relative overflow-hidden bg-linear-to-br from-blue-950/90 via-black to-blue-950/80 backdrop-blur-xl border-2 border-blue-500/60 p-10 shadow-2xl shadow-blue-500/30 flex flex-col justify-center group hover:shadow-blue-500/40 transition-all">
            <div className="absolute inset-0 bg-linear-to-br from-blue-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative space-y-4">
              <h3 className="text-center text-2xl font-black text-blue-300 uppercase tracking-[0.35em] drop-shadow-lg">
                {hasValidConfig && config.blocks.length > 0 && getLastFilledBlock(config.blocks).index >= 0
                  ? `BLOCO ${getLastFilledBlock(config.blocks).index + 1}`
                  : "BLOCO"}
              </h3>
              <div className="text-center text-9xl font-mono font-black text-blue-200 tabular-nums tracking-tight leading-none drop-shadow-2xl">
                {hasValidConfig && config.blocks.length > 0 ? getLastFilledBlock(config.blocks).duration : "00:00:00"}
              </div>
              <div className="text-center pt-4">
                <span className="text-blue-400/90 text-5xl font-bold tracking-wide">
                  Total Blocos:{" "}
                  <span className="text-blue-100 font-mono font-black">{formatDuration(getTotalBlockTime())}</span>
                </span>
              </div>
            </div>
          </Card>

          <Card
            className={`relative overflow-hidden border-2 p-10 shadow-2xl flex flex-col justify-center group transition-all ${
              timeStatus === "danger"
                ? "bg-linear-to-br from-red-950/90 via-black to-red-950/80 border-red-500/60 shadow-red-500/30 hover:shadow-red-500/40"
                : timeStatus === "warning"
                  ? "bg-linear-to-br from-yellow-950/90 via-black to-yellow-950/80 border-yellow-500/60 shadow-yellow-500/30 hover:shadow-yellow-500/40"
                  : "bg-linear-to-br from-emerald-950/90 via-black to-emerald-950/80 border-emerald-500/60 shadow-emerald-500/30 hover:shadow-emerald-500/40"
            }`}
          >
            <div
              className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${
                timeStatus === "danger"
                  ? "bg-linear-to-br from-red-400/10 to-transparent"
                  : timeStatus === "warning"
                    ? "bg-linear-to-br from-yellow-400/10 to-transparent"
                    : "bg-linear-to-br from-emerald-400/10 to-transparent"
              }`}
            />
            <div
              className={`absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 ${
                timeStatus === "danger"
                  ? "bg-red-500/10"
                  : timeStatus === "warning"
                    ? "bg-yellow-500/10"
                    : "bg-emerald-500/10"
              }`}
            />
            <div className="relative space-y-4">
              <h3
                className={`text-center text-2xl font-black uppercase tracking-[0.35em] drop-shadow-lg ${
                  timeStatus === "danger"
                    ? "text-red-300"
                    : timeStatus === "warning"
                      ? "text-yellow-300"
                      : "text-emerald-300"
                }`}
              >
                {hasBlocks() ? "TEMPO DE VOLTA" : "PRODUÇÃO"}
              </h3>
              <div
                className={`text-center text-9xl font-mono font-black tabular-nums tracking-tight leading-none drop-shadow-2xl ${
                  timeStatus === "danger"
                    ? "text-red-200"
                    : timeStatus === "warning"
                      ? "text-yellow-200"
                      : "text-emerald-200"
                }`}
              >
                {hasValidConfig ? formatDuration(getRemainingProductionTime()) : "00:00:00"}
              </div>
              <div className="text-center pt-4">
                <span
                  className={`text-5xl font-bold tracking-wide ${
                    timeStatus === "danger"
                      ? "text-red-400/90"
                      : timeStatus === "warning"
                        ? "text-yellow-400/90"
                        : "text-emerald-400/90"
                  }`}
                >
                  Tempo Total:{" "}
                  <span
                    className={`font-mono font-black ${
                      timeStatus === "danger"
                        ? "text-red-100"
                        : timeStatus === "warning"
                          ? "text-yellow-100"
                          : "text-emerald-100"
                    }`}
                  >
                    {hasValidConfig
                      ? formatDuration(
                          timeToSeconds(config.productionTime) -
                            (config.ip ? timeToSeconds(config.ip) : 0) -
                            (config.fade ? timeToSeconds(config.fade) : 0),
                        )
                      : "00:00:00"}
                  </span>
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </main>
  )
}
