"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Save, Monitor, Trash2, X, Wifi, Play, RotateCcw } from "lucide-react"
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
  actualStartTime?: string | null
}

const PROGRAMS = [
  { id: "BDS", name: "Bom Dia Sábado", logo: "/images/bds.png" },
  { id: "Daqui", name: "Daqui", logo: "/images/daqui.png" },
  { id: "BDM", name: "Bom Dia Maranhão", logo: "/images/bdm.png" },
  { id: "JM2", name: "JM2", logo: "/images/jm2.png" },
  { id: "JM1", name: "JM1", logo: "/images/jm1.png" },
  { id: "GEMA", name: "Globo Esporte Maranhão", logo: "/images/gema.png" },
]

export default function ConfigPage() {
  const router = useRouter()
  const [selectedProgram, setSelectedProgram] = useState("")
  const [startTime, setStartTime] = useState("00:00:00")
  const [productionTime, setProductionTime] = useState("01:00:00")
  const [blocks, setBlocks] = useState<Block[]>(
    Array(6)
      .fill(null)
      .map(() => ({ duration: "00:00:00" })),
  )
  const [ip, setIp] = useState("00:00:00")
  const [fade, setFade] = useState("00:00:00")
  const [isSyncing, setIsSyncing] = useState(false)
  const [lastSync, setLastSync] = useState<string>("")
  const [programStarted, setProgramStarted] = useState(false)
  const [actualStartTime, setActualStartTime] = useState<string | null>(null)

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const response = await fetch("/api/tv-config")
        if (response.ok) {
          const config: ProgramConfig = await response.json()
          if (config.startTime) {
            setSelectedProgram(config.program || "")
            setStartTime(config.startTime)
            setProductionTime(config.productionTime)
            setBlocks(config.blocks)
            setIp(config.ip || "00:00:00")
            setFade(config.fade || "00:00:00")
            setProgramStarted(config.programStarted || false)
            setActualStartTime(config.actualStartTime || null)
          }
        }
      } catch (error) {
        console.error("Erro ao carregar configuração:", error)
      }
    }
    loadConfig()
  }, [])

  const handleBlockChange = (index: number, value: string) => {
    const newBlocks = [...blocks]
    newBlocks[index] = { duration: value }
    setBlocks(newBlocks)
  }

  const saveConfig = async () => {
    setIsSyncing(true)
    try {
      const config: ProgramConfig = {
        program: selectedProgram,
        startTime,
        productionTime,
        blocks,
        ip,
        fade,
        programStarted: programStarted,
        actualStartTime: actualStartTime,
      }

      const response = await fetch("/api/tv-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })

      if (response.ok) {
        setLastSync(new Date().toLocaleTimeString("pt-BR"))
        alert("Configuração salva e sincronizada com sucesso!")
      } else {
        throw new Error("Falha ao salvar")
      }
    } catch (error) {
      console.error("Erro ao salvar:", error)
      alert("Erro ao salvar configuração. Tente novamente.")
    } finally {
      setIsSyncing(false)
    }
  }

  const handleStartProgram = async () => {
    const now = new Date()
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`

    setProgramStarted(true)
    setActualStartTime(timeStr)

    setIsSyncing(true)
    try {
      const config: ProgramConfig = {
        program: selectedProgram,
        startTime,
        productionTime,
        blocks,
        ip,
        fade,
        programStarted: true,
        actualStartTime: timeStr,
      }

      await fetch("/api/tv-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })

      alert("Programa iniciado!")
    } catch (error) {
      console.error("Erro ao iniciar programa:", error)
    } finally {
      setIsSyncing(false)
    }
  }

  const handleResetProgram = async () => {
    setProgramStarted(false)
    setActualStartTime(null)

    setIsSyncing(true)
    try {
      const config: ProgramConfig = {
        program: selectedProgram,
        startTime,
        productionTime,
        blocks,
        ip,
        fade,
        programStarted: false,
        actualStartTime: null,
      }

      await fetch("/api/tv-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })

      alert("Programa resetado!")
    } catch (error) {
      console.error("Erro ao resetar programa:", error)
    } finally {
      setIsSyncing(false)
    }
  }

  const clearConfig = async () => {
    if (confirm("Tem certeza que deseja limpar toda a configuração?")) {
      setIsSyncing(true)
      try {
        await fetch("/api/tv-config", { method: "DELETE" })

        setSelectedProgram("")
        setStartTime("00:00:00")
        setProductionTime("01:00:00")
        setBlocks(
          Array(6)
            .fill(null)
            .map(() => ({ duration: "00:00:00" })),
        )
        setIp("00:00:00")
        setFade("00:00:00")
        setProgramStarted(false)
        setActualStartTime(null)
        setLastSync("")
        alert("Configuração limpa com sucesso!")
      } catch (error) {
        console.error("Erro ao limpar:", error)
        alert("Erro ao limpar configuração.")
      } finally {
        setIsSyncing(false)
      }
    }
  }

  const goToDisplay = () => {
    router.push("/")
  }

  const toggleProgram = (programId: string) => {
    if (selectedProgram === programId) {
      setSelectedProgram("")
    } else {
      setSelectedProgram(programId)
    }
  }

  const hasValidConfig = startTime !== "00:00:00"

  return (
    <main className="min-h-screen bg-black text-white overflow-y-auto">
      <div className="border-b border-zinc-800/50 bg-linear-to-r from-zinc-950 via-zinc-900 to-zinc-950 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Configuração de Programa
            </h1>
            {lastSync && (
              <p className="text-xs text-emerald-500 mt-1 flex items-center gap-1">
                <Wifi className="w-3 h-3" />
                Sincronizado {lastSync}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              onClick={saveConfig}
              disabled={isSyncing}
              className="bg-linear-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
            >
              {isSyncing ? (
                <>
                  <Wifi className="w-4 h-4 mr-2 animate-pulse" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Salvar
                </>
              )}
            </Button>
            <Button
              onClick={goToDisplay}
              className="bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Monitor className="w-4 h-4 mr-2" />
              Visualizar
            </Button>
            <Button
              onClick={clearConfig}
              disabled={isSyncing}
              variant="outline"
              className="border-2 border-zinc-700 bg-zinc-900/50 hover:bg-red-950 hover:border-red-700 text-zinc-300 hover:text-red-400"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-4 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Seleção de Programa */}
          <Card className="bg-linear-to-br from-zinc-900 to-zinc-950 border-2 border-zinc-800/70 p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-6 bg-linear-to-b from-blue-500 to-purple-500 rounded-full" />
              <h2 className="text-lg font-bold text-zinc-200">Programa</h2>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PROGRAMS.map((program) => (
                <button
                  key={program.id}
                  onClick={() => toggleProgram(program.id)}
                  className={`relative rounded-lg overflow-hidden border-2 transition-all duration-300 hover:scale-105 ${
                    selectedProgram === program.id
                      ? "border-blue-500 shadow-lg shadow-blue-500/30"
                      : "border-zinc-800/50 hover:border-zinc-700"
                  }`}
                >
                  <div className="aspect-video bg-linear-to-br from-zinc-800 to-zinc-900 p-2 flex items-center justify-center">
                    <img
                      src={program.logo || "/placeholder.svg"}
                      alt={program.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  {selectedProgram === program.id && (
                    <div className="absolute inset-0 bg-blue-500/10 backdrop-blur-[1px] flex items-center justify-center">
                      <div className="bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                        <X className="w-3 h-3" />
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </Card>

          {/* Configuração de Tempo */}
          <Card className="bg-linear-to-br from-zinc-900 to-zinc-950 border-2 border-zinc-800/70 p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-6 bg-linear-to-b from-purple-500 to-pink-500 rounded-full" />
              <h2 className="text-lg font-bold text-zinc-200">Tempos</h2>
            </div>
            <div className="space-y-3">
              <div>
                <Label htmlFor="start-time" className="text-zinc-300 text-sm">
                  Horário de Início
                </Label>
                <Input
                  id="start-time"
                  type="text"
                  placeholder="HH:MM:SS"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="bg-black/60 border-2 border-zinc-800 focus:border-purple-500 text-white text-xl font-mono h-11 mt-1"
                  maxLength={8}
                />
              </div>
              <div>
                <Label htmlFor="production-time" className="text-zinc-300 text-sm">
                  Tempo Total de Produção
                </Label>
                <Input
                  id="production-time"
                  type="text"
                  placeholder="HH:MM:SS"
                  value={productionTime}
                  onChange={(e) => setProductionTime(e.target.value)}
                  className="bg-black/60 border-2 border-zinc-800 focus:border-purple-500 text-white text-xl font-mono h-11 mt-1"
                  maxLength={8}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="ip" className="text-zinc-300 text-sm">
                    IP Total
                  </Label>
                  <Input
                    id="ip"
                    type="text"
                    placeholder="HH:MM:SS"
                    value={ip}
                    onChange={(e) => setIp(e.target.value)}
                    className="bg-black/60 border-2 border-zinc-800 focus:border-cyan-500 text-white text-lg font-mono h-11 mt-1"
                    maxLength={8}
                  />
                </div>
                <div>
                  <Label htmlFor="fade" className="text-zinc-300 text-sm">
                    Comerciais
                  </Label>
                  <Input
                    id="fade"
                    type="text"
                    placeholder="HH:MM:SS"
                    value={fade}
                    onChange={(e) => setFade(e.target.value)}
                    className="bg-black/60 border-2 border-zinc-800 focus:border-pink-500 text-white text-lg font-mono h-11 mt-1"
                    maxLength={8}
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Blocos */}
          <Card className="bg-linear-to-br from-zinc-900 to-zinc-950 border-2 border-zinc-800/70 p-4 lg:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-6 bg-linear-to-b from-amber-500 to-orange-500 rounded-full" />
              <h2 className="text-lg font-bold text-zinc-200">Blocos</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {blocks.map((block, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Label htmlFor={`block-${index}`} className="text-zinc-400 text-sm min-w-15">
                    Bloco {index + 1}
                  </Label>
                  <Input
                    id={`block-${index}`}
                    type="text"
                    placeholder="HH:MM:SS"
                    value={block.duration}
                    onChange={(e) => handleBlockChange(index, e.target.value)}
                    className="bg-black/60 border-2 border-zinc-800 focus:border-amber-500 text-white font-mono text-base h-10"
                    maxLength={8}
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Controle do Programa */}
          {hasValidConfig && (
            <Card className="bg-linear-to-br from-emerald-950 to-emerald-900/30 border-2 border-emerald-700/50 p-4 lg:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-1 h-6 bg-linear-to-b from-emerald-500 to-green-500 rounded-full" />
                <h2 className="text-lg font-bold text-zinc-200">Controle</h2>
              </div>
              <div className="flex gap-3">
                {!programStarted ? (
                  <Button
                    onClick={handleStartProgram}
                    disabled={isSyncing}
                    size="lg"
                    className="flex-1 bg-linear-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Iniciar Programa Agora
                  </Button>
                ) : (
                  <>
                    <div className="flex-1 h-11 flex items-center justify-center bg-emerald-950/50 rounded-lg border-2 border-emerald-700">
                      <span className="text-emerald-400 font-semibold text-sm">
                        ✓ Em andamento desde {actualStartTime}
                      </span>
                    </div>
                    <Button
                      onClick={handleResetProgram}
                      disabled={isSyncing}
                      variant="outline"
                      className="border-2 border-amber-700 bg-amber-900/50 hover:bg-amber-950 text-amber-400"
                    >
                      <RotateCcw className="w-5 h-5 mr-2" />
                      Resetar
                    </Button>
                  </>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </main>
  )
}
