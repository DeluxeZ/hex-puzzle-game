import { useEffect, useMemo, useRef, useState } from 'react'
import type React from 'react'
import {
  Puzzle,
  Trophy,
  CalendarClock,
  Flag,
  Timer,
  MousePointer2,
  Share2,
  Lightbulb,
  Eye,
  Home,
  Sparkles,
  Crown,
  Users,
  RefreshCw,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

import img1 from './assets/img1.jpg'
import img2 from './assets/img2.jpg'
import img3 from './assets/img3.jpg'
import img4 from './assets/img4.jpg'
import img5 from './assets/img5.jpg'
import img6 from './assets/img6.jpg'
import img7 from './assets/img7.jpg'
import img8 from './assets/img8.jpg'
import img9 from './assets/img9.jpg'
import img10 from './assets/img10.jpg'

import './App.css'
import { cn } from '@/lib/utils'

// --- Types & constants ---

type DifficultyKey = 'easy' | 'medium' | 'hard' | 'hell'
type LimitType = 'time' | 'moves'
type AdType = 'hint-one' | 'thumbnail' | 'revive-add-time' | 'revive-add-moves'

type DifficultyVariantKey = 'light' | 'normal' | 'dense'

type View = 'home' | 'daily' | 'campaignSelect' | 'play' | 'result' | 'leaderboard'

type ActiveGameMode = 'daily' | 'campaign'

type FailReason = 'time' | 'moves' | 'none'

interface DifficultyVariantMeta {
  key: DifficultyVariantKey
  label: string
  tileSizeFactor: number
  description: string
}

interface DifficultyMeta {
  key: DifficultyKey
  label: string
  colorClass: string
  description: string
  variants: DifficultyVariantMeta[]
  defaultVariantKey: DifficultyVariantKey
}

interface LevelMeta {
  id: number
  difficulty: DifficultyKey
  variantKey: DifficultyVariantKey
  name: string
  limitType: LimitType
}

interface GameConfig {
  mode: ActiveGameMode
  levelId: string
  displayName: string
  difficulty: DifficultyKey
  variantKey: DifficultyVariantKey
  imageIndex: number
  limitType: LimitType
  timeLimitSec?: number
  moveLimit?: number
  campaignLevelIndex?: number
  dayKey?: string
}

interface SlotPosition {
  index: number
  cx: number
  cy: number
  bgX: number
  bgY: number
}

interface GameRecord {
  levelId: string
  levelName: string
  mode: ActiveGameMode
  difficulty: DifficultyKey
  limitType: LimitType
  timeSec: number
  moves: number
  timestamp: number
}

interface RecordsState {
  playerName: string
  totalClears: number
  campaignUnlockedUntil: number
  campaignBestByLevel: Record<string, GameRecord>
  dailyBestByDay: Record<string, GameRecord>
}

interface HintState {
  lastOriginalPreviewAt?: number
  lastHintOneAt?: number
  permanentThumbUnlocked: boolean
  permanentThumbEnabled: boolean
}

interface ResultSummary {
  success: boolean
  reason: FailReason
  config: GameConfig
  timeSec: number
  moves: number
  isNewBest: boolean
}

interface FriendLevelStat {
  limitType: LimitType
  timeSec: number
  moves: number
}

interface FriendStats {
  id: string
  name: string
  totalClears: number
  dailyBestTimeSec: number
  perLevel: Record<string, FriendLevelStat>
}

interface DragState {
  fromIndex: number
  tileId: number
  currentX: number
  currentY: number
  isActive: boolean
}

interface DailyInfo {
  dayKey: string
  displayLabel: string
  difficulty: DifficultyKey
  variantKey: DifficultyVariantKey
  imageIndex: number
  estimatedSlots: number
}

const PUZZLE_IMAGES = [
  { src: img1, title: '粉蓝立体建筑泳池' },
  { src: img2, title: '多彩彩虹建筑外立面' },
  { src: img3, title: '太阳九宫格抽象拼贴' },
  { src: img4, title: '暗调复古静物桌景' },
  { src: img5, title: '生菜海洋与小船奇景' },
  { src: img6, title: '地质纹理抽象航拍' },
  { src: img7, title: '冰瀑与玄武岩峡谷' },
  { src: img8, title: '新西兰绿坡与羊群' },
  { src: img9, title: '苔藓缠绕的魔幻森林' },
  { src: img10, title: '绚丽日落与湖中倒影' },
]

const DIFFICULTIES: Record<DifficultyKey, DifficultyMeta> = {
  easy: {
    key: 'easy',
    label: '低级',
    colorClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: '块数较少，适合作为上手练习。',
    variants: [
      {
        key: 'light',
        label: '轻量',
        tileSizeFactor: 4,
        description: '块数最少，更偏向休闲体验。',
      },
      {
        key: 'normal',
        label: '标准',
        tileSizeFactor: 4.5,
        description: '默认块数，适合作为默认入门难度。',
      },
      {
        key: 'dense',
        label: '高密',
        tileSizeFactor: 5.2,
        description: '在低级难度下稍微增加块数，便于过渡。',
      },
    ],
    defaultVariantKey: 'normal',
  },
  medium: {
    key: 'medium',
    label: '中级',
    colorClass: 'bg-sky-100 text-sky-800 border-sky-200',
    description: '块数适中，需要一定观察与规划。',
    variants: [
      {
        key: 'light',
        label: '偏轻',
        tileSizeFactor: 5,
        description: '在中级难度下稍微减少块数，便于从低级过渡。',
      },
      {
        key: 'normal',
        label: '标准',
        tileSizeFactor: 5.5,
        description: '默认中级难度配置。',
      },
      {
        key: 'dense',
        label: '高密',
        tileSizeFactor: 6.2,
        description: '块数明显增加，接近高级难度。',
      },
    ],
    defaultVariantKey: 'normal',
  },
  hard: {
    key: 'hard',
    label: '高级',
    colorClass: 'bg-amber-100 text-amber-800 border-amber-200',
    description: '块数较多，考验专注与节奏。',
    variants: [
      {
        key: 'light',
        label: '偏轻',
        tileSizeFactor: 6,
        description: '在高级难度下略微减小块数，适合作为进阶起点。',
      },
      {
        key: 'normal',
        label: '标准',
        tileSizeFactor: 6.5,
        description: '默认高级难度配置。',
      },
      {
        key: 'dense',
        label: '高密',
        tileSizeFactor: 7.2,
        description: '块数进一步增加，接近地狱难度。',
      },
    ],
    defaultVariantKey: 'normal',
  },
  hell: {
    key: 'hell',
    label: '地狱',
    colorClass: 'bg-rose-100 text-rose-800 border-rose-200',
    description: '块数密集，极具挑战与成就感。',
    variants: [
      {
        key: 'light',
        label: '偏轻',
        tileSizeFactor: 7,
        description: '在地狱难度下略微减小块数，保留极高挑战同时可控。',
      },
      {
        key: 'normal',
        label: '标准',
        tileSizeFactor: 7.5,
        description: '默认地狱难度配置。',
      },
      {
        key: 'dense',
        label: '极密',
        tileSizeFactor: 8.2,
        description: '块数接近上限，适合追求极致挑战的玩家。',
      },
    ],
    defaultVariantKey: 'normal',
  },
}

const LEVELS: LevelMeta[] = [
  { id: 1, difficulty: 'easy', variantKey: 'light', name: '第 1 关 · 入门蜂巢', limitType: 'moves' },
  { id: 2, difficulty: 'easy', variantKey: 'normal', name: '第 2 关 · 暖身挑战', limitType: 'time' },
  { id: 3, difficulty: 'medium', variantKey: 'light', name: '第 3 关 · 渐入佳境', limitType: 'moves' },
  { id: 4, difficulty: 'medium', variantKey: 'normal', name: '第 4 关 · 节奏加快', limitType: 'time' },
  { id: 5, difficulty: 'medium', variantKey: 'dense', name: '第 5 关 · 密集蜂巢', limitType: 'time' },
  { id: 6, difficulty: 'hard', variantKey: 'light', name: '第 6 关 · 高能预警', limitType: 'moves' },
  { id: 7, difficulty: 'hard', variantKey: 'normal', name: '第 7 关 · 蜂巢迷阵', limitType: 'time' },
  { id: 8, difficulty: 'hell', variantKey: 'light', name: '第 8 关 · 炼狱前奏', limitType: 'moves' },
  { id: 9, difficulty: 'hell', variantKey: 'normal', name: '第 9 关 · 极限考验', limitType: 'time' },
  { id: 10, difficulty: 'hell', variantKey: 'dense', name: '第 10 关 · 终极蜂巢', limitType: 'time' },
]

const RECORDS_KEY = 'hex-puzzle-records-v1'
const HINTS_KEY = 'hex-puzzle-hints-v1'

const ORIGINAL_COOLDOWN_MS = 30_000
const HINT_COOLDOWN_MS = 30_000
const MAX_REVIVES_PER_GAME = 1
const REVIVE_EXTRA_TIME_SEC = 30
const REVIVE_EXTRA_MOVES = 10

const FRIENDS: FriendStats[] = [
  {
    id: 'f1',
    name: '小王',
    totalClears: 28,
    dailyBestTimeSec: 85,
    perLevel: {
      'level-1': { limitType: 'moves', moves: 7, timeSec: 38 },
      'level-2': { limitType: 'time', moves: 14, timeSec: 55 },
      'level-3': { limitType: 'moves', moves: 18, timeSec: 90 },
      'level-5': { limitType: 'time', moves: 24, timeSec: 150 },
    },
  },
  {
    id: 'f2',
    name: '阿喵',
    totalClears: 21,
    dailyBestTimeSec: 110,
    perLevel: {
      'level-1': { limitType: 'moves', moves: 9, timeSec: 45 },
      'level-2': { limitType: 'time', moves: 17, timeSec: 68 },
      'level-4': { limitType: 'time', moves: 25, timeSec: 135 },
      'level-6': { limitType: 'moves', moves: 32, timeSec: 260 },
    },
  },
  {
    id: 'f3',
    name: 'Coder-Z',
    totalClears: 34,
    dailyBestTimeSec: 95,
    perLevel: {
      'level-1': { limitType: 'moves', moves: 6, timeSec: 35 },
      'level-2': { limitType: 'time', moves: 12, timeSec: 49 },
      'level-3': { limitType: 'moves', moves: 16, timeSec: 80 },
      'level-4': { limitType: 'time', moves: 19, timeSec: 120 },
      'level-7': { limitType: 'time', moves: 35, timeSec: 260 },
    },
  },
]

// --- Helpers ---

function getDifficultyLimits(difficulty: DifficultyKey): { timeSec: number; moveLimit: number } {
  switch (difficulty) {
    case 'easy':
      return { timeSec: 60, moveLimit: 10 }
    case 'medium':
      return { timeSec: 120, moveLimit: 20 }
    case 'hard':
      return { timeSec: 240, moveLimit: 30 }
    case 'hell':
      return { timeSec: 420, moveLimit: 50 }
    default:
      return { timeSec: 120, moveLimit: 20 }
  }
}

function getDefaultRecords(): RecordsState {
  return {
    playerName: '蜂巢玩家',
    totalClears: 0,
    campaignUnlockedUntil: 1,
    campaignBestByLevel: {},
    dailyBestByDay: {},
  }
}

function loadRecords(): RecordsState {
  if (typeof window === 'undefined') return getDefaultRecords()
  try {
    const raw = window.localStorage.getItem(RECORDS_KEY)
    if (!raw) return getDefaultRecords()
    const parsed = JSON.parse(raw) as Partial<RecordsState>
    const base = getDefaultRecords()
    return {
      playerName: parsed.playerName ?? base.playerName,
      totalClears: parsed.totalClears ?? base.totalClears,
      campaignUnlockedUntil: Math.max(parsed.campaignUnlockedUntil ?? 1, 1),
      campaignBestByLevel: parsed.campaignBestByLevel ?? {},
      dailyBestByDay: parsed.dailyBestByDay ?? {},
    }
  } catch (e) {
    console.warn('Failed to load records', e)
    return getDefaultRecords()
  }
}

function getDefaultHints(): HintState {
  return {
    permanentThumbUnlocked: false,
    permanentThumbEnabled: false,
  }
}

function loadHints(): HintState {
  if (typeof window === 'undefined') return getDefaultHints()
  try {
    const raw = window.localStorage.getItem(HINTS_KEY)
    if (!raw) return getDefaultHints()
    const parsed = JSON.parse(raw) as Partial<HintState>
    return {
      lastOriginalPreviewAt: parsed.lastOriginalPreviewAt,
      lastHintOneAt: parsed.lastHintOneAt,
      permanentThumbUnlocked: !!parsed.permanentThumbUnlocked,
      permanentThumbEnabled: !!parsed.permanentThumbEnabled,
    }
  } catch (e) {
    console.warn('Failed to load hints', e)
    return getDefaultHints()
  }
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

function isBetterRecord(newRec: GameRecord, existing?: GameRecord): boolean {
  if (!existing) return true
  if (newRec.limitType === 'time') {
    return newRec.timeSec < existing.timeSec
  }
  return newRec.moves < existing.moves
}

function getDifficultyVariantMeta(
  difficulty: DifficultyKey,
  variantKey: DifficultyVariantKey,
): DifficultyVariantMeta {
  const meta = DIFFICULTIES[difficulty]
  const found =
    meta.variants.find((v) => v.key === variantKey) ??
    meta.variants.find((v) => v.key === meta.defaultVariantKey) ??
    meta.variants[0]
  return found
}

const ESTIMATE_BOARD_SIZE = 360

function estimateSlotsForDifficulty(
  difficulty: DifficultyKey,
  variantKey: DifficultyVariantKey,
  boardSize: number = ESTIMATE_BOARD_SIZE,
): number {
  const variant = getDifficultyVariantMeta(difficulty, variantKey)
  const tile = Math.max(24, boardSize / variant.tileSizeFactor)
  const slots = generateHexSlots(boardSize, tile)
  return slots.length
}

const MAX_LAYOUT_ROTATION_DEG = 3
const MAX_LAYOUT_OFFSET_FACTOR = 0.15

function getLayoutSeed(config: GameConfig): string {
  if (config.mode === 'daily' && config.dayKey) {
    return `${config.dayKey}|${config.difficulty}|${config.variantKey}|layout`
  }
  if (config.mode === 'campaign' && config.campaignLevelIndex) {
    return `campaign-${config.campaignLevelIndex}|${config.difficulty}|${config.variantKey}|layout`
  }
  return `${config.levelId}|${config.difficulty}|${config.variantKey}|layout`
}

function computeLayoutForConfig(config: GameConfig, tileSize: number): {
  rotationDeg: number
  offsetX: number
  offsetY: number
} {
  const seedStr = getLayoutSeed(config)
  let hash = 0
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0
  }

  const rotationNorm = (hash & 0xffff) / 0xffff
  const rotationDeg = (rotationNorm * 2 - 1) * MAX_LAYOUT_ROTATION_DEG

  const offsetNormX = ((hash >>> 8) & 0xffff) / 0xffff
  const offsetNormY = ((hash >>> 16) & 0xffff) / 0xffff
  const maxOffset = tileSize * MAX_LAYOUT_OFFSET_FACTOR
  const offsetX = (offsetNormX * 2 - 1) * maxOffset
  const offsetY = (offsetNormY * 2 - 1) * maxOffset

  return { rotationDeg, offsetX, offsetY }
}

function getAdTotalSeconds(type: AdType | null): number {
  if (type === 'hint-one') return 10
  if (type === 'thumbnail') return 30
  if (type === 'revive-add-time' || type === 'revive-add-moves') return 30
  return 1
}

function generateHexSlots(boardSize: number, tileSize: number): SlotPosition[] {
  const slots: SlotPosition[] = []

  const w = tileSize
  const R = w / 2
  const H = Math.sqrt(3) * R

  const horizontalStep = (3 / 4) * w
  const verticalStep = H

  const minCx = R
  const maxCx = boardSize - R
  const minCy = H / 2
  const maxCy = boardSize - H / 2

  let index = 0

  for (let col = 0; ; col++) {
    const cx = minCx + col * horizontalStep
    if (cx > maxCx) break

    const isOddCol = col % 2 === 1

    for (let row = 0; ; row++) {
      const cy = minCy + row * verticalStep + (isOddCol ? H / 2 : 0)
      if (cy > maxCy) break
      if (cy < minCy) continue

      const bgX = cx - w / 2
      const bgY = cy - H / 2

      slots.push({ index, cx, cy, bgX, bgY })
      index++
    }
  }

  return slots
}

function createShuffledPlacement(count: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i)
  if (count <= 1) return arr

  let shuffled = [...arr]
  let attempts = 0
  do {
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    attempts++
    if (attempts > 20) break
  } while (shuffled.every((id, idx) => id === idx))

  return shuffled
}

function getDailyInfo(): DailyInfo {
  const now = new Date()
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (now.getHours() < 12) {
    base.setDate(base.getDate() - 1)
  }
  const y = base.getFullYear()
  const m = base.getMonth() + 1
  const d = base.getDate()
  const dayKey = `${y}-${m.toString().padStart(2, '0')}-${d
    .toString()
    .padStart(2, '0')}`

  const seedStr = `${dayKey}|HEX_HIVE`
  let hash = 0
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0
  }

  const difficulties: DifficultyKey[] = ['easy', 'medium', 'hard', 'hell']
  const difficulty = difficulties[hash % difficulties.length]
  const imageIndex = hash % PUZZLE_IMAGES.length

  const variants = DIFFICULTIES[difficulty].variants
  const variantIndex = (hash >> 3) % variants.length
  const variantKey = variants[variantIndex]?.key ?? DIFFICULTIES[difficulty].defaultVariantKey
  const estimatedSlots = estimateSlotsForDifficulty(difficulty, variantKey)

  return {
    dayKey,
    displayLabel: dayKey,
    difficulty,
    variantKey,
    imageIndex,
    estimatedSlots,
  }
}

function getDailyLevelKey(dayKey: string): string {
  return `daily-${dayKey}`
}

// --- Main App ---

function App() {
  const [view, setView] = useState<View>('home')
  const [records, setRecords] = useState<RecordsState>(() => loadRecords())
  const [hints, setHints] = useState<HintState>(() => loadHints())

  const [boardSize, setBoardSize] = useState<number>(360)
  const [slotPositions, setSlotPositions] = useState<SlotPosition[]>([])
  const [placement, setPlacement] = useState<number[]>([])
  const [tileSize, setTileSize] = useState<number>(0)

  const [layoutOffset, setLayoutOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  })

  const boardRef = useRef<HTMLDivElement | null>(null)

  const [dragState, setDragState] = useState<DragState | null>(null)
  const [hoverSlotIndex, setHoverSlotIndex] = useState<number | null>(null)

  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null)
  const [moves, setMoves] = useState<number>(0)
  const [elapsedSec, setElapsedSec] = useState<number>(0)
  const [status, setStatus] = useState<'idle' | 'playing' | 'success' | 'fail' | 'revive-pending'>(
    'idle',
  )
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null)

  const [reviveUsed, setReviveUsed] = useState<boolean>(false)
  const [reviveDialog, setReviveDialog] = useState<{
    open: boolean
    reason: FailReason | null
  }>({ open: false, reason: null })
  const [highlightedHint, setHighlightedHint] = useState<
    | {
        tileId: number
        targetSlotIndex: number
      }
    | null
  >(null)

  const [showOriginalOverlay, setShowOriginalOverlay] = useState(false)

  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [adState, setAdState] = useState<{
    type: AdType | null
    open: boolean
    remaining: number
  }>({ type: null, open: false, remaining: 0 })

  const [lastResult, setLastResult] = useState<ResultSummary | null>(null)
  const [nameInput, setNameInput] = useState<string>(records.playerName)
  const [leaderboardLevelId, setLeaderboardLevelId] = useState<string>('level-1')

  // global ticking for timers / cooldowns
  const [nowTs, setNowTs] = useState<number>(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  // responsive board size
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      const base = Math.min(w, h) - 72
      const size = Math.max(260, Math.min(base, 480))
      setBoardSize(size)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  // persist records & hints
  useEffect(() => {
    try {
      window.localStorage.setItem(RECORDS_KEY, JSON.stringify(records))
    } catch (e) {
      console.warn('Failed to save records', e)
    }
  }, [records])

  useEffect(() => {
    try {
      window.localStorage.setItem(HINTS_KEY, JSON.stringify(hints))
    } catch (e) {
      console.warn('Failed to save hints', e)
    }
  }, [hints])

  useEffect(() => {
    setNameInput(records.playerName)
  }, [records.playerName])

  // game timer
  useEffect(() => {
    if (status !== 'playing' || adState.open) return
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [status, adState.open])

  // time limit fail
  useEffect(() => {
    if (!gameConfig || status !== 'playing') return
    if (gameConfig.limitType !== 'time' || !gameConfig.timeLimitSec) return
    if (elapsedSec >= gameConfig.timeLimitSec) {
      handleGameFailOrRevive('time')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsedSec, gameConfig, status])

  // ad countdown effect
  useEffect(() => {
    if (!adState.open || !adState.type || adState.remaining <= 0) return
    const id = window.setTimeout(() => {
      setAdState((prev) => {
        if (!prev.open || !prev.type) return prev
        if (prev.remaining <= 1) {
          if (prev.type === 'hint-one') {
            handleHintOneAfterAd()
          } else if (prev.type === 'thumbnail') {
            handleThumbnailAfterAd()
          } else if (prev.type === 'revive-add-time') {
            handleReviveAfterAd('time')
          } else if (prev.type === 'revive-add-moves') {
            handleReviveAfterAd('moves')
          }
          return { type: null, open: false, remaining: 0 }
        }
        return { ...prev, remaining: prev.remaining - 1 }
      })
    }, 1000)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adState])

  const dailyInfo = useMemo(() => getDailyInfo(), [])

  const currentImage = useMemo(() => {
    if (!gameConfig) return null
    return PUZZLE_IMAGES[gameConfig.imageIndex]
  }, [gameConfig])

  const cooldownOriginalMs = hints.lastOriginalPreviewAt
    ? Math.max(0, ORIGINAL_COOLDOWN_MS - (nowTs - hints.lastOriginalPreviewAt))
    : 0
  const cooldownHintMs = hints.lastHintOneAt
    ? Math.max(0, HINT_COOLDOWN_MS - (nowTs - hints.lastHintOneAt))
    : 0

  const currentLevelMeta: LevelMeta | null = useMemo(() => {
    if (!gameConfig || gameConfig.mode !== 'campaign' || !gameConfig.campaignLevelIndex)
      return null
    return LEVELS.find((l) => l.id === gameConfig.campaignLevelIndex) ?? null
  }, [gameConfig])

  function startGame(config: GameConfig) {
    const variantMeta = getDifficultyVariantMeta(config.difficulty, config.variantKey)
    let tile = Math.max(24, boardSize / variantMeta.tileSizeFactor)
    let slots = generateHexSlots(boardSize, tile)

    if (slots.length === 0) {
      // fallback：加大块尺寸避免空棋盘
      const fallbackTile = boardSize / 4
      tile = fallbackTile
      slots = generateHexSlots(boardSize, fallbackTile)
    }

    setTileSize(tile)
    setSlotPositions(slots)
    setPlacement(createShuffledPlacement(slots.length))

    const layout = computeLayoutForConfig(config, tile)
    setLayoutOffset({ x: layout.offsetX, y: layout.offsetY })

    setGameConfig(config)
    setMoves(0)
    setElapsedSec(0)
    setStatus('playing')
    setDragFromIndex(null)
    setDragState(null)
    setHoverSlotIndex(null)
    setReviveUsed(false)
    setReviveDialog({ open: false, reason: null })
    setHighlightedHint(null)
    setShowOriginalOverlay(false)
    setLastResult(null)
    setView('play')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function startDailyGame() {
    const limits = getDifficultyLimits(dailyInfo.difficulty)
    const config: GameConfig = {
      mode: 'daily',
      levelId: getDailyLevelKey(dailyInfo.dayKey),
      dayKey: dailyInfo.dayKey,
      displayName: `${dailyInfo.displayLabel} · 每日挑战`,
      difficulty: dailyInfo.difficulty,
      variantKey: dailyInfo.variantKey,
      imageIndex: dailyInfo.imageIndex,
      limitType: 'time',
      timeLimitSec: limits.timeSec,
      moveLimit: limits.moveLimit,
    }
    startGame(config)
  }

  function startCampaignGame(levelId: number) {
    const meta = LEVELS.find((l) => l.id === levelId)
    if (!meta) return
    const limits = getDifficultyLimits(meta.difficulty)
    const config: GameConfig = {
      mode: 'campaign',
      levelId: `level-${meta.id}`,
      campaignLevelIndex: meta.id,
      displayName: meta.name,
      difficulty: meta.difficulty,
      variantKey: meta.variantKey,
      imageIndex: (meta.id - 1) % PUZZLE_IMAGES.length,
      limitType: meta.limitType,
      timeLimitSec: meta.limitType === 'time' ? limits.timeSec : undefined,
      moveLimit: meta.limitType === 'moves' ? limits.moveLimit : undefined,
    }
    startGame(config)
  }

  function handleGameFailOrRevive(reason: FailReason) {
    if (!gameConfig) return
    if (status !== 'playing') return

    if (reviveUsed || MAX_REVIVES_PER_GAME <= 0) {
      handleGameFail(reason)
      return
    }

    setStatus('revive-pending')
    setDragFromIndex(null)
    setDragState(null)
    setHoverSlotIndex(null)
    setHighlightedHint(null)
    setReviveDialog({ open: true, reason })
  }

  function handleGameFail(reason: FailReason) {
    if (!gameConfig) return
    if (status === 'success' || status === 'fail') return
    setStatus('fail')
    setDragFromIndex(null)
    setHighlightedHint(null)

    const summary: ResultSummary = {
      success: false,
      reason,
      config: gameConfig,
      timeSec: elapsedSec,
      moves,
      isNewBest: false,
    }
    setLastResult(summary)
    setView('result')
  }

  function handleGameSuccess(finalMoves: number) {
    if (!gameConfig) return
    if (status !== 'playing') return

    const record: GameRecord = {
      levelId:
        gameConfig.mode === 'campaign' && gameConfig.campaignLevelIndex
          ? `level-${gameConfig.campaignLevelIndex}`
          : gameConfig.levelId,
      levelName: gameConfig.displayName,
      mode: gameConfig.mode,
      difficulty: gameConfig.difficulty,
      limitType: gameConfig.limitType,
      timeSec: elapsedSec,
      moves: finalMoves,
      timestamp: Date.now(),
    }

    let isNewBest = false

    setRecords((prev) => {
      const next: RecordsState = {
        playerName: prev.playerName,
        totalClears: prev.totalClears + 1,
        campaignUnlockedUntil: prev.campaignUnlockedUntil,
        campaignBestByLevel: { ...prev.campaignBestByLevel },
        dailyBestByDay: { ...prev.dailyBestByDay },
      }

      if (gameConfig.mode === 'campaign' && gameConfig.campaignLevelIndex) {
        const key = `level-${gameConfig.campaignLevelIndex}`
        const existing = next.campaignBestByLevel[key]
        if (isBetterRecord(record, existing)) {
          next.campaignBestByLevel[key] = record
          isNewBest = true
        }
        const nextUnlock = Math.min(10, gameConfig.campaignLevelIndex + 1)
        next.campaignUnlockedUntil = Math.max(prev.campaignUnlockedUntil, nextUnlock)
      } else if (gameConfig.mode === 'daily' && gameConfig.dayKey) {
        const key = getDailyLevelKey(gameConfig.dayKey)
        const existing = next.dailyBestByDay[key]
        if (isBetterRecord(record, existing)) {
          next.dailyBestByDay[key] = record
          isNewBest = true
        }
      }

      return next
    })

    setStatus('success')
    setDragFromIndex(null)

    const summary: ResultSummary = {
      success: true,
      reason: 'none',
      config: gameConfig,
      timeSec: elapsedSec,
      moves: finalMoves,
      isNewBest,
    }
    setLastResult(summary)
    setView('result')
  }

  function findSlotIndexAtPoint(x: number, y: number): number | null {
    if (tileSize <= 0 || slotPositions.length === 0) return null
    const hexHeight = (Math.sqrt(3) * tileSize) / 2
    for (let i = 0; i < slotPositions.length; i++) {
      const slot = slotPositions[i]
      if (
        x >= slot.bgX &&
        x <= slot.bgX + tileSize &&
        y >= slot.bgY &&
        y <= slot.bgY + hexHeight
      ) {
        return i
      }
    }
    return null
  }

  function performSwap(fromIndex: number, toIndex: number) {
    if (!gameConfig || status !== 'playing') return
    if (fromIndex === toIndex) return

    const nextPlacement = [...placement]
    ;[nextPlacement[fromIndex], nextPlacement[toIndex]] = [
      nextPlacement[toIndex],
      nextPlacement[fromIndex],
    ]
    const newMoves = moves + 1
    setPlacement(nextPlacement)
    setMoves(newMoves)
    setHighlightedHint(null)

    const solved = nextPlacement.every((tileId, idx) => tileId === idx)
    if (solved) {
      handleGameSuccess(newMoves)
      return
    }

    if (
      gameConfig.limitType === 'moves' &&
      gameConfig.moveLimit !== undefined &&
      newMoves >= gameConfig.moveLimit
    ) {
      handleGameFailOrRevive('moves')
    }
  }

  function handleSlotPointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    index: number,
  ) {
    if (status !== 'playing') return
    if (!boardRef.current) return
    const rect = boardRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const tileId = placement[index]

    setDragState({
      fromIndex: index,
      tileId,
      currentX: x,
      currentY: y,
      isActive: true,
    })
    setDragFromIndex(index)
    setHighlightedHint(null)
    e.preventDefault()
  }

  function handleBoardPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragState || !boardRef.current) return
    const rect = boardRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    setDragState((prev) => (prev ? { ...prev, currentX: x, currentY: y } : prev))
    const targetIndex = findSlotIndexAtPoint(x, y)
    setHoverSlotIndex(targetIndex)
  }

  function handleBoardPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragState || !boardRef.current) return
    const rect = boardRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const targetIndex = findSlotIndexAtPoint(x, y)
    if (
      targetIndex !== null &&
      targetIndex !== dragState.fromIndex &&
      status === 'playing'
    ) {
      performSwap(dragState.fromIndex, targetIndex)
    }

    setDragState(null)
    setHoverSlotIndex(null)
    setDragFromIndex(null)
  }

  function handleBoardPointerLeave() {
    if (!dragState) return
    setDragState(null)
    setHoverSlotIndex(null)
    setDragFromIndex(null)
  }

  function triggerOriginalPreview() {
    if (!gameConfig || !currentImage) return
    setHints((prev) => ({ ...prev, lastOriginalPreviewAt: Date.now() }))
    setShowOriginalOverlay(true)
    window.setTimeout(() => {
      setShowOriginalOverlay(false)
    }, 2000)
  }

  function handleHintOneAfterAd() {
    if (!gameConfig || status !== 'playing') return
    if (placement.length === 0) return

    const incorrectIndices: number[] = []
    placement.forEach((tileId, idx) => {
      if (tileId !== idx) incorrectIndices.push(idx)
    })

    if (incorrectIndices.length === 0) {
      setHighlightedHint(null)
      return
    }

    const pickIndex =
      incorrectIndices[Math.floor(Math.random() * incorrectIndices.length)]
    const tileId = placement[pickIndex]

    setHighlightedHint({ tileId, targetSlotIndex: tileId })
    setHints((prev) => ({ ...prev, lastHintOneAt: Date.now() }))
  }

  function handleReviveAfterAd(bonus: 'time' | 'moves') {
    if (!gameConfig) return

    setReviveUsed(true)
    setReviveDialog({ open: false, reason: null })
    setDragFromIndex(null)
    setDragState(null)
    setHoverSlotIndex(null)
    setHighlightedHint(null)

    if (bonus === 'time') {
      setGameConfig((prev) => {
        if (!prev) return prev
        const limits = getDifficultyLimits(prev.difficulty)
        const baseLimit = prev.timeLimitSec ?? limits.timeSec
        return { ...prev, timeLimitSec: baseLimit + REVIVE_EXTRA_TIME_SEC }
      })
    } else {
      setGameConfig((prev) => {
        if (!prev) return prev
        const limits = getDifficultyLimits(prev.difficulty)
        const baseLimit = prev.moveLimit ?? limits.moveLimit
        return { ...prev, moveLimit: baseLimit + REVIVE_EXTRA_MOVES }
      })
    }

    setStatus('playing')
  }

  function handleThumbnailAfterAd() {
    setHints((prev) => ({
      ...prev,
      permanentThumbUnlocked: true,
      permanentThumbEnabled: true,
    }))
  }

  function openAd(type: AdType, seconds: number) {
    setAdState({ type, open: true, remaining: seconds })
  }

  function handleOriginalPreviewClick() {
    if (status !== 'playing') return
    if (cooldownOriginalMs > 0) return
    setShareDialogOpen(true)
  }

  function handleShareDone() {
    setShareDialogOpen(false)
    triggerOriginalPreview()
  }

  function handleHintOneClick() {
    if (status !== 'playing') return
    if (cooldownHintMs > 0) return
    if (!placement.some((tileId, idx) => tileId !== idx)) return
    openAd('hint-one', 10)
  }

  function handleReviveChoice(bonus: 'time' | 'moves') {
    if (!gameConfig) return
    if (reviveUsed || MAX_REVIVES_PER_GAME <= 0) return
    const adType: AdType = bonus === 'time' ? 'revive-add-time' : 'revive-add-moves'
    setReviveDialog((prev) => ({ ...prev, open: false }))
    openAd(adType, REVIVE_EXTRA_TIME_SEC)
  }

  function handleGiveUpRevive() {
    if (!reviveDialog.reason) return
    setReviveDialog({ open: false, reason: null })
    handleGameFail(reviveDialog.reason)
  }

  function handleThumbnailClick() {
    if (status !== 'playing') return
    if (hints.permanentThumbUnlocked) return
    openAd('thumbnail', 30)
  }

  function handleToggleThumbnail() {
    if (!hints.permanentThumbUnlocked) return
    setHints((prev) => ({
      ...prev,
      permanentThumbEnabled: !prev.permanentThumbEnabled,
    }))
  }

  function handleSaveName() {
    const cleaned = nameInput.trim()
    setRecords((prev) => ({
      ...prev,
      playerName: cleaned || '蜂巢玩家',
    }))
  }

  const overallLeaderboard = useMemo(() => {
    const userName = records.playerName || '你'
    const entries = [
      {
        id: 'user',
        name: userName,
        totalClears: records.totalClears,
        isUser: true,
      },
      ...FRIENDS.map((f) => ({
        id: f.id,
        name: f.name,
        totalClears: f.totalClears,
        isUser: false,
      })),
    ]

    return entries.sort((a, b) => b.totalClears - a.totalClears)
  }, [records])

  const dailyLeaderboard = useMemo(() => {
    const key = getDailyLevelKey(dailyInfo.dayKey)
    const entries: { id: string; name: string; timeSec: number; isUser: boolean }[] = []

    const rec = records.dailyBestByDay[key]
    if (rec && rec.limitType === 'time') {
      entries.push({
        id: 'user',
        name: records.playerName || '你',
        timeSec: rec.timeSec,
        isUser: true,
      })
    }

    FRIENDS.forEach((f) => {
      if (f.dailyBestTimeSec > 0) {
        entries.push({
          id: f.id,
          name: f.name,
          timeSec: f.dailyBestTimeSec,
          isUser: false,
        })
      }
    })

    return entries.sort((a, b) => a.timeSec - b.timeSec)
  }, [dailyInfo.dayKey, records])

  const levelLeaderboard = useMemo(() => {
    const levelMeta = LEVELS.find((l) => `level-${l.id}` === leaderboardLevelId)
    if (!levelMeta) return [] as {
      id: string
      name: string
      value: number
      suffix: string
      isUser: boolean
    }[]

    const limitType = levelMeta.limitType
    const rows: {
      id: string
      name: string
      value: number
      suffix: string
      isUser: boolean
    }[] = []

    const userRec = records.campaignBestByLevel[leaderboardLevelId]
    if (userRec) {
      const value = limitType === 'time' ? userRec.timeSec : userRec.moves
      const suffix = limitType === 'time' ? '秒' : '步'
      rows.push({
        id: 'user',
        name: records.playerName || '你',
        value,
        suffix,
        isUser: true,
      })
    }

    FRIENDS.forEach((f) => {
      const stat = f.perLevel[leaderboardLevelId]
      if (!stat || stat.limitType !== limitType) return
      const value = limitType === 'time' ? stat.timeSec : stat.moves
      const suffix = limitType === 'time' ? '秒' : '步'
      rows.push({
        id: f.id,
        name: f.name,
        value,
        suffix,
        isUser: false,
      })
    })

    return rows.sort((a, b) => a.value - b.value)
  }, [leaderboardLevelId, records])

  const currentSlotsCount = slotPositions.length
  const remainingRevives = reviveUsed ? 0 : MAX_REVIVES_PER_GAME

  const currentLimits = useMemo(() => {
    if (!gameConfig) return null
    const limits = getDifficultyLimits(gameConfig.difficulty)
    return {
      timeLimit: gameConfig.timeLimitSec ?? limits.timeSec,
      moveLimit: gameConfig.moveLimit ?? limits.moveLimit,
    }
  }, [gameConfig])

  const remainingTime =
    gameConfig && gameConfig.limitType === 'time' && currentLimits
      ? Math.max(0, currentLimits.timeLimit - elapsedSec)
      : 0

  const timeProgress =
    gameConfig && gameConfig.limitType === 'time' && currentLimits
      ? Math.min(100, (elapsedSec / currentLimits.timeLimit) * 100)
      : 0

  const movesProgress =
    gameConfig && gameConfig.limitType === 'moves' && currentLimits
      ? Math.min(100, (moves / currentLimits.moveLimit) * 100)
      : 0

  const difficultyMeta = gameConfig ? DIFFICULTIES[gameConfig.difficulty] : null

  const canUseOriginal = status === 'playing' && cooldownOriginalMs <= 0
  const canUseHintOne = status === 'playing' && cooldownHintMs <= 0
  const canUseThumbnail =
    status === 'playing' && !hints.permanentThumbUnlocked && !adState.open

  const isGameActive = status === 'playing'

  // --- Render helpers ---

  const renderDifficultyBadge = (difficulty: DifficultyKey) => {
    const meta = DIFFICULTIES[difficulty]
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium',
          meta.colorClass,
        )}
      >
        {meta.label}
      </span>
    )
  }

  const renderLimitTag = (config: GameConfig) => {
    const limits = getDifficultyLimits(config.difficulty)
    if (config.limitType === 'time') {
      return (
        <Badge variant='secondary' className='gap-1'>
          <Timer className='h-3 w-3' />
          时间限制 {limits.timeSec / 60} 分钟
        </Badge>
      )
    }
    return (
      <Badge variant='secondary' className='gap-1'>
        <MousePointer2 className='h-3 w-3' />
        步数限制 {limits.moveLimit} 步
      </Badge>
    )
  }

  const renderHomeView = () => {
    const nextCampaignLevel = records.campaignUnlockedUntil
    const nextLevelMeta = LEVELS.find((l) => l.id === nextCampaignLevel)
    const dailyVariantMeta = getDifficultyVariantMeta(
      dailyInfo.difficulty,
      dailyInfo.variantKey,
    )

    return (
      <div className='space-y-6'>
        <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
          <div className='space-y-2'>
            <div className='inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600'>
              <Puzzle className='h-3 w-3' />
              蜂窝六边形拼图 · Web 试玩版
            </div>
            <h1 className='flex items-center gap-3 text-2xl font-semibold tracking-tight md:text-3xl'>
              <span className='inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-rose-400 text-white shadow-lg'>
                <Sparkles className='h-6 w-6' />
              </span>
              蜂窝六边形拼图
            </h1>
            <p className='max-w-2xl text-sm text-zinc-600'>
              将精美图片切成等边六边形蜂窝块，通过拖拽交换位置还原原图。支持每日挑战与 10 关闯关模式，内置提示系统与本地好友排行榜。
            </p>
          </div>
          <Card className='w-full max-w-sm border-amber-200 bg-amber-50/60 shadow-sm'>
            <CardHeader className='pb-3'>
              <CardTitle className='flex items-center justify-between text-sm'>
                <span className='inline-flex items-center gap-2'>
                  <Crown className='h-4 w-4 text-amber-500' />
                  我的战绩
                </span>
                <Badge variant='secondary' className='gap-1 bg-white'>
                  <Trophy className='h-3 w-3 text-amber-500' />
                  总过关 {records.totalClears}
                </Badge>
              </CardTitle>
              <CardDescription className='text-xs text-zinc-500'>
                设置一个昵称，和本地好友一起卷排行榜。
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-3 pt-0'>
              <div className='flex items-center gap-2'>
                <Input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder='输入你的昵称'
                  className='h-8 text-xs'
                />
                <Button size='sm' className='h-8 px-3 text-xs' onClick={handleSaveName}>
                  保存
                </Button>
              </div>
              <div className='flex items-center justify-between text-xs text-zinc-600'>
                <span>下一关：{nextLevelMeta ? nextLevelMeta.name : '全部通关'}</span>
                <button
                  type='button'
                  className='inline-flex items-center gap-1 text-[11px] text-amber-600 underline-offset-2 hover:underline'
                  onClick={() => setView('leaderboard')}
                >
                  <Users className='h-3 w-3' /> 查看排行榜
                </button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className='grid gap-4 md:grid-cols-2'>
          <Card className='relative overflow-hidden border-zinc-200'>
            <div className='pointer-events-none absolute inset-0 bg-gradient-to-br from-sky-50/60 via-transparent to-amber-50/60' />
            <CardHeader className='relative flex flex-row items-center justify-between space-y-0 pb-3'>
              <div className='space-y-1'>
                <CardTitle className='flex items-center gap-2 text-base'>
                  <CalendarClock className='h-4 w-4 text-sky-500' />
                  每日挑战
                </CardTitle>
                <CardDescription className='text-xs'>
                  每天 12:00 刷新一张图片与难度，全服同步。
                </CardDescription>
              </div>
              <Badge variant='secondary' className='gap-1 bg-white/90'>
                {renderDifficultyBadge(dailyInfo.difficulty)}
              </Badge>
            </CardHeader>
            <CardContent className='relative flex items-center gap-3 pb-4 pt-0'>
              <div className='relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white shadow-sm'>
                <img
                  src={PUZZLE_IMAGES[dailyInfo.imageIndex].src}
                  alt={PUZZLE_IMAGES[dailyInfo.imageIndex].title}
                  className='h-full w-full object-cover'
                />
              </div>
              <div className='flex-1 space-y-2 text-xs'>
                <div className='flex items-center justify-between'>
                  <span className='font-medium text-zinc-700'>
                    今日：{dailyInfo.displayLabel}
                  </span>
                  <Badge variant='outline' className='gap-1'>
                    <Timer className='h-3 w-3' /> 以用时排行
                  </Badge>
                </div>
                <p className='text-zinc-500'>
                  完成后将记录今日最快用时，并参与本地好友每日榜。
                </p>
                <div className='flex flex-wrap items-center justify-between gap-y-1 pt-1 text-[11px] text-zinc-500'>
                  <span>
                    难度：{DIFFICULTIES[dailyInfo.difficulty].label} · {dailyVariantMeta.label}
                  </span>
                  <span>预估块数：约 {dailyInfo.estimatedSlots} 块</span>
                </div>
                <div className='flex items-center justify-between pt-1'>
                  <Button size='sm' className='gap-1' onClick={startDailyGame}>
                    <CalendarClock className='h-4 w-4' />
                    开始今日挑战
                  </Button>
                  <div className='text-right text-[11px] text-zinc-500'>
                    <div>
                      我的最好：
                      {(() => {
                        const rec = records.dailyBestByDay[
                          getDailyLevelKey(dailyInfo.dayKey)
                        ]
                        if (!rec) return '尚未通关'
                        return `${formatTime(rec.timeSec)}`
                      })()}
                    </div>
                    <div>刷新时间：每天 12:00</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className='border-zinc-200'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
              <div className='space-y-1'>
                <CardTitle className='flex items-center gap-2 text-base'>
                  <Flag className='h-4 w-4 text-emerald-500' />
                  闯关模式 · 10 关
                </CardTitle>
                <CardDescription className='text-xs'>
                  难度递进的 10 关蜂窝拼图，完成一关解锁下一关。
                </CardDescription>
              </div>
              <Badge variant='secondary' className='gap-1 bg-white'>
                <Puzzle className='h-3 w-3' />
                已解锁至第 {records.campaignUnlockedUntil} 关
              </Badge>
            </CardHeader>
            <CardContent className='space-y-3 pb-4 pt-0 text-xs'>
              <p className='text-zinc-500'>
                低级 / 中级 / 高级 / 地狱 四档难度，块数随难度明显递增。每关采用时间或步数限制其一，失败可随时重试。
              </p>
              <div className='grid gap-2 text-[11px] text-zinc-600 md:grid-cols-2'>
                <div className='space-y-1'>
                  <div className='font-medium text-zinc-700'>难度与块数建议</div>
                  <ul className='list-disc space-y-0.5 pl-4'>
                    <li>低级：约 18–26 块，快速上手；</li>
                    <li>中级：约 30–40 块，需要规划；</li>
                    <li>高级：约 40–55 块，考验专注；</li>
                    <li>地狱：约 55–70 块，极限挑战。</li>
                  </ul>
                </div>
                <div className='space-y-1'>
                  <div className='font-medium text-zinc-700'>限制参数</div>
                  <ul className='list-disc space-y-0.5 pl-4'>
                    <li>时间：1 / 2 / 4 / 7 分钟（随难度递增）；</li>
                    <li>步数：10 / 20 / 30 / 50 步；</li>
                    <li>每关固定采用其中一种限制方式。</li>
                  </ul>
                </div>
              </div>
              <div className='flex items-center justify-between pt-1'>
                <Button size='sm' className='gap-1' onClick={() => setView('campaignSelect')}>
                  <Flag className='h-4 w-4' />
                  进入关卡选择
                </Button>
                <button
                  type='button'
                  className='inline-flex items-center gap-1 text-[11px] text-zinc-500 underline-offset-2 hover:underline'
                  onClick={() => setView('leaderboard')}
                >
                  <Trophy className='h-3 w-3' />
                  查看本地排行榜
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const renderDailyView = () => {
    const limits = getDifficultyLimits(dailyInfo.difficulty)
    const best = records.dailyBestByDay[getDailyLevelKey(dailyInfo.dayKey)]
    const variantMeta = getDifficultyVariantMeta(dailyInfo.difficulty, dailyInfo.variantKey)

    return (
      <div className='space-y-4'>
        <Button
          variant='ghost'
          size='sm'
          className='inline-flex items-center gap-1 text-xs text-zinc-500'
          onClick={() => setView('home')}
        >
          <Home className='h-3 w-3' /> 返回首页
        </Button>
        <div className='grid gap-4 md:grid-cols-[minmax(0,2.2fr)_minmax(0,2.8fr)] md:items-start'>
          <Card className='overflow-hidden border-zinc-200'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
              <div className='space-y-1'>
                <CardTitle className='flex items-center gap-2 text-base'>
                  <CalendarClock className='h-4 w-4 text-sky-500' />
                  今日每日挑战
                </CardTitle>
                <CardDescription className='text-xs'>
                  基于本地日期 {dailyInfo.displayLabel} 与固定盐生成，图片与难度稳定且所有玩家一致。
                </CardDescription>
              </div>
              {renderDifficultyBadge(dailyInfo.difficulty)}
            </CardHeader>
            <CardContent className='space-y-3 pb-5 pt-0 text-xs'>
              <div className='space-y-1'>
                <div className='font-medium text-zinc-700'>今日配置</div>
                <ul className='list-disc space-y-0.5 pl-4 text-zinc-600'>
                  <li>日期：{dailyInfo.displayLabel}</li>
                  <li>难度：{DIFFICULTIES[dailyInfo.difficulty].label}</li>
                  <li>子档：{variantMeta.label}（{variantMeta.description}）</li>
                  <li>预估蜂窝块数：约 {dailyInfo.estimatedSlots} 块，实际会随屏幕宽度略有浮动；</li>
                  <li>限制方式：时间限制（失败后可重试）；</li>
                  <li>限制时间：{limits.timeSec / 60} 分钟；</li>
                  <li>用于排行榜的计分指标：通关用时。</li>
                </ul>
              </div>
              <div className='space-y-1'>
                <div className='font-medium text-zinc-700'>我的记录</div>
                <div className='rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                  {best ? (
                    <>
                      <div>
                        最快用时：
                        <span className='font-semibold text-zinc-800'>
                          {formatTime(best.timeSec)}
                        </span>
                      </div>
                      <div>同步写入“每日闯关榜”，仅在本地生效。</div>
                    </>
                  ) : (
                    <>
                      <div>当前尚未通关今日挑战。</div>
                      <div>首次通关即记录最快用时。</div>
                    </>
                  )}
                </div>
              </div>
              <Button className='mt-1 w-full gap-2' size='sm' onClick={startDailyGame}>
                <CalendarClock className='h-4 w-4' />
                立即开始今日挑战
              </Button>
            </CardContent>
          </Card>

          <Card className='border-zinc-200'>
            <CardHeader className='pb-3'>
              <CardTitle className='flex items-center justify-between text-sm'>
                <span className='inline-flex items-center gap-2'>
                  <Eye className='h-4 w-4 text-zinc-600' />
                  今日题图预览（缩略）
                </span>
                {renderDifficultyBadge(dailyInfo.difficulty)}
              </CardTitle>
              <CardDescription className='text-xs'>
                实际游戏中将被拆分为等边六边形蜂窝块，边缘不足一整块的区域会被裁掉。
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-3 pb-5 pt-0'>
              <div className='relative mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-sm'>
                <img
                  src={PUZZLE_IMAGES[dailyInfo.imageIndex].src}
                  alt={PUZZLE_IMAGES[dailyInfo.imageIndex].title}
                  className='h-full w-full object-cover'
                />
                <div className='pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent px-3 pb-3 pt-8 text-xs text-zinc-50'>
                  <div className='font-medium'>
                    {PUZZLE_IMAGES[dailyInfo.imageIndex].title}
                  </div>
                  <div className='text-[11px] text-zinc-200'>
                    每天 12:00 刷新题图与难度，基于日期+盐生成，前端即可稳定复现。
                  </div>
                </div>
              </div>
              <p className='text-[11px] text-zinc-500'>
                实际拼图时使用 CSS clip-path + 背景位移方式在前端裁出蜂窝格，图片在构建阶段本地化打包，无需网络请求。
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const renderCampaignSelectView = () => {
    return (
      <div className='space-y-4'>
        <Button
          variant='ghost'
          size='sm'
          className='inline-flex items-center gap-1 text-xs text-zinc-500'
          onClick={() => setView('home')}
        >
          <Home className='h-3 w-3' /> 返回首页
        </Button>
        <Card className='border-zinc-200'>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
            <div className='space-y-1'>
              <CardTitle className='flex items-center gap-2 text-base'>
                <Flag className='h-4 w-4 text-emerald-500' />
                闯关模式 · 关卡选择
              </CardTitle>
              <CardDescription className='text-xs'>
                一共 10 关，完成上一关即可解锁下一关。可随时回头刷分，刷新本地最佳成绩。
              </CardDescription>
            </div>
            <Badge variant='secondary' className='gap-1 bg-white'>
              <Puzzle className='h-3 w-3' /> 已解锁至第 {records.campaignUnlockedUntil} 关
            </Badge>
          </CardHeader>
          <CardContent className='space-y-3 pb-5 pt-0'>
            <div className='grid gap-3 md:grid-cols-2'>
              {LEVELS.map((level) => {
                const locked = level.id > records.campaignUnlockedUntil
                const levelKey = `level-${level.id}`
                const best = records.campaignBestByLevel[levelKey]
                const limits = getDifficultyLimits(level.difficulty)
                const limitTag =
                  level.limitType === 'time'
                    ? `${limits.timeSec / 60} 分钟内通关`
                    : `${limits.moveLimit} 步内通关`
                const variantMeta = getDifficultyVariantMeta(level.difficulty, level.variantKey)
                const estimatedSlots = estimateSlotsForDifficulty(
                  level.difficulty,
                  level.variantKey,
                )

                return (
                  <Card
                    key={level.id}
                    className={cn(
                      'relative overflow-hidden border-zinc-200 bg-white/70 transition-shadow hover:shadow-md',
                      locked && 'opacity-60',
                    )}
                  >
                    <div className='pointer-events-none absolute inset-0 bg-gradient-to-br from-zinc-50/60 via-transparent to-amber-50/40' />
                    <CardHeader className='relative space-y-2 pb-2'>
                      <div className='flex items-center justify-between gap-2'>
                        <CardTitle className='text-sm'>{level.name}</CardTitle>
                        {renderDifficultyBadge(level.difficulty)}
                      </div>
                      <CardDescription className='space-y-1 text-[11px] text-zinc-500'>
                        <div className='flex items-center justify-between'>
                          <span>限制方式：{limitTag}</span>
                          {best ? (
                            <span>
                              我的最好：
                              <span className='font-medium text-zinc-700'>
                                {level.limitType === 'time'
                                  ? formatTime(best.timeSec)
                                  : `${best.moves} 步`}
                              </span>
                            </span>
                          ) : (
                            <span>尚未通关</span>
                          )}
                        </div>
                        <div className='flex items-center justify-between'>
                          <span>
                            难度子档：{DIFFICULTIES[level.difficulty].label} · {variantMeta.label}
                          </span>
                          <span>预估块数：约 {estimatedSlots} 块</span>
                        </div>
                      </CardDescription>
                    </CardHeader>
                    <CardFooter className='relative flex items-center justify-between pt-1'>
                      <Button
                        size='sm'
                        className='gap-1'
                        disabled={locked}
                        onClick={() => startCampaignGame(level.id)}
                      >
                        {locked ? (
                          <>
                            <LockIcon className='h-4 w-4' /> 未解锁
                          </>
                        ) : (
                          <>
                            <Flag className='h-4 w-4' />
                            开始挑战
                          </>
                        )}
                      </Button>
                      <div className='text-[11px] text-zinc-500'>
                        第 {level.id} 关 · {DIFFICULTIES[level.difficulty].label}
                      </div>
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderGameView = () => {
    if (!gameConfig || !currentImage || !currentLimits) return null

    const isTimeLimit = gameConfig.limitType === 'time'
    const boardTransform = `translate(${layoutOffset.x}px, ${layoutOffset.y}px)`
    const variantMeta = getDifficultyVariantMeta(gameConfig.difficulty, gameConfig.variantKey)
    const hexHeight = (Math.sqrt(3) * tileSize) / 2

    return (
      <div className='space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex items-center gap-2 text-xs text-zinc-500'>
            <Button
              variant='ghost'
              size='sm'
              className='inline-flex items-center gap-1 text-xs text-zinc-500'
              onClick={() => setView(gameConfig.mode === 'daily' ? 'daily' : 'campaignSelect')}
            >
              <Home className='h-3 w-3' /> 返回
            </Button>
            <span className='inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600'>
              <Puzzle className='h-3 w-3' />
              当前难度：{difficultyMeta?.label ?? ''} · {variantMeta.label} · 约 {currentSlotsCount} 块
            </span>
          </div>
          <div className='flex items-center gap-2 text-[11px] text-zinc-500'>
            <span className='inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5'>
              <Sparkles className='h-3 w-3 text-amber-500' />
              按住并拖拽一块到另一块上方松开即可交换位置
            </span>
          </div>
        </div>

        <div className='grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start'>
          <Card className='border-zinc-200'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
              <div className='space-y-1'>
                <CardTitle className='flex items-center gap-2 text-base'>
                  <span className='inline-flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-400 text-white shadow-sm'>
                    <Puzzle className='h-4 w-4' />
                  </span>
                  {gameConfig.displayName}
                </CardTitle>
                <CardDescription className='text-xs'>
                  完成所有六边形块的归位，即可视为过关。
                </CardDescription>
              </div>
              <div className='flex flex-col items-end gap-1 text-xs'>
                {difficultyMeta && renderDifficultyBadge(difficultyMeta.key)}
                {renderLimitTag(gameConfig)}
              </div>
            </CardHeader>
            <CardContent className='space-y-3 pb-5 pt-0'>
              <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
                <div className='flex items-center gap-3 text-xs text-zinc-600'>
                  <div className='inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-1'>
                    <Timer className='h-3 w-3 text-zinc-700' />
                    已用时
                    <span className='font-semibold text-zinc-900'>
                      {formatTime(elapsedSec)}
                    </span>
                  </div>
                  <div className='inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-1'>
                    <MousePointer2 className='h-3 w-3 text-zinc-700' />
                    已步数
                    <span className='font-semibold text-zinc-900'>{moves}</span>
                  </div>
                </div>
                <div className='flex items-center gap-2 text-[11px] text-zinc-500'>
                  <span>当前图片：</span>
                  <span className='max-w-[180px] truncate font-medium text-zinc-700'>
                    {currentImage.title}
                  </span>
                </div>
              </div>

              <div className='space-y-2 text-xs'>
                {isTimeLimit ? (
                  <div className='space-y-1'>
                    <div className='flex items-center justify-between text-[11px] text-zinc-600'>
                      <span className='inline-flex items-center gap-1'>
                        <Timer className='h-3 w-3' /> 时间限制：
                        <span className='font-medium text-zinc-800'>
                          {currentLimits.timeLimit / 60} 分钟
                        </span>
                      </span>
                      <span>
                        剩余：
                        <span
                          className={cn(
                            'font-semibold',
                            remainingTime <= 10 ? 'text-rose-600' : 'text-zinc-800',
                          )}
                        >
                          {formatTime(remainingTime)}
                        </span>
                      </span>
                    </div>
                    <Progress value={timeProgress} />
                  </div>
                ) : (
                  <div className='space-y-1'>
                    <div className='flex items-center justify-between text-[11px] text-zinc-600'>
                      <span className='inline-flex items-center gap-1'>
                        <MousePointer2 className='h-3 w-3' /> 步数限制：
                        <span className='font-medium text-zinc-800'>
                          {currentLimits.moveLimit} 步
                        </span>
                      </span>
                      <span>
                        剩余：
                        <span
                          className={cn(
                            'font-semibold',
                            currentLimits.moveLimit - moves <= 3
                              ? 'text-rose-600'
                              : 'text-zinc-800',
                          )}
                        >
                          {Math.max(0, currentLimits.moveLimit - moves)} 步
                        </span>
                      </span>
                    </div>
                    <Progress value={movesProgress} />
                  </div>
                )}
              </div>

              <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
                <div className='relative mx-auto flex items-center justify-center'>
                  <div
                    ref={boardRef}
                    className='relative overflow-hidden rounded-3xl border border-zinc-200 bg-gradient-to-b from-zinc-50 to-zinc-100 shadow-inner touch-none select-none'
                    style={{ width: boardSize, height: boardSize, transform: boardTransform }}
                    onPointerMove={handleBoardPointerMove}
                    onPointerUp={handleBoardPointerUp}
                    onPointerLeave={handleBoardPointerLeave}
                  >
                    <div className='absolute inset-0 bg-[radial-gradient(circle_at_0_0,rgba(255,255,255,0.8),transparent_55%),radial-gradient(circle_at_100%_100%,rgba(255,255,255,0.8),transparent_55%)]' />

                    {slotPositions.map((slot, index) => {
                      const tileId = placement[index]
                      const correctSlot = slotPositions[tileId]
                      const isSelected = dragFromIndex === index
                      const isHintWrong =
                        highlightedHint &&
                        tileId === highlightedHint.tileId &&
                        index !== highlightedHint.targetSlotIndex
                      const isHintTarget =
                        highlightedHint && index === highlightedHint.targetSlotIndex
                      const isDragSource = dragFromIndex === index && !!dragState
                      const isHoverTarget = hoverSlotIndex === index && !!dragState

                      return (
                        <div
                          key={slot.index}
                          className={cn(
                            'absolute cursor-pointer rounded-xl transition-transform duration-150 hover:-translate-y-0.5',
                            isSelected && 'ring-2 ring-amber-400',
                            isHintWrong && 'ring-2 ring-rose-500',
                            isHintTarget && 'ring-2 ring-emerald-500',
                            isHoverTarget && !isHintTarget && 'ring-2 ring-sky-400',
                            isDragSource && 'opacity-40',
                          )}
                          style={{
                            left: slot.bgX,
                            top: slot.bgY,
                            width: tileSize,
                            height: hexHeight,
                            backgroundImage: `url(${currentImage.src})`,
                            backgroundSize: `${boardSize}px ${boardSize}px`,
                            backgroundPosition: `-${correctSlot?.bgX ?? 0}px -${
                              correctSlot?.bgY ?? 0
                            }px`,
                            clipPath:
                              'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
                            boxShadow:
                              '0 4px 6px rgba(15,23,42,0.12), 0 1px 2px rgba(15,23,42,0.08)',
                          }}
                          onPointerDown={(e) => handleSlotPointerDown(e, index)}
                        />
                      )
                    })}

                    {dragState && currentImage && slotPositions[dragState.tileId] && (
                      <div
                        className='pointer-events-none absolute z-30 rounded-xl shadow-lg'
                        style={{
                          left: dragState.currentX - tileSize / 2,
                          top: dragState.currentY - hexHeight / 2,
                          width: tileSize,
                          height: hexHeight,
                          backgroundImage: `url(${currentImage.src})`,
                          backgroundSize: `${boardSize}px ${boardSize}px`,
                          backgroundPosition: `-${
                            slotPositions[dragState.tileId]?.bgX ?? 0
                          }px -${slotPositions[dragState.tileId]?.bgY ?? 0}px`,
                          clipPath:
                            'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
                          opacity: 0.8,
                        }}
                      />
                    )}

                    {showOriginalOverlay && (
                      <div className='pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-3xl border-2 border-amber-300/70 bg-black/30 backdrop-blur-sm'>
                        <img
                          src={currentImage.src}
                          alt='原图预览'
                          className='h-full w-full object-cover opacity-95'
                        />
                        <div className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-3 pt-6 text-xs text-amber-100'>
                          <div className='inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[11px]'>
                            <Eye className='h-3 w-3' /> 原图预览 · 2 秒
                          </div>
                        </div>
                      </div>
                    )}

                    {hints.permanentThumbUnlocked && hints.permanentThumbEnabled && (
                      <div className='pointer-events-none absolute bottom-2 right-2 z-10 h-20 w-20 overflow-hidden rounded-xl border border-white/80 bg-white/70 shadow-lg'>
                        <img
                          src={currentImage.src}
                          alt='缩略原图'
                          className='h-full w-full object-cover opacity-90'
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className='flex w-full max-w-xs flex-col gap-3 text-xs'>
                  <Card className='border-zinc-200 bg-zinc-50/80'>
                    <CardHeader className='pb-2'>
                      <CardTitle className='flex items-center justify-between text-xs'>
                        <span className='inline-flex items-center gap-2'>
                          <Lightbulb className='h-4 w-4 text-amber-500' />
                          提示系统
                        </span>
                        <span className='text-[11px] text-zinc-500'>
                          冷却与状态在本地持久
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className='space-y-2 pb-3 pt-0'>
                      <TooltipProvider>
                        <div className='space-y-1'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className='flex items-center gap-2'>
                                <Button
                                  size='sm'
                                  variant={canUseOriginal ? 'outline' : 'ghost'}
                                  className='flex-1 justify-start gap-2 text-xs'
                                  disabled={!canUseOriginal}
                                  onClick={handleOriginalPreviewClick}
                                >
                                  <Share2 className='h-3.5 w-3.5' />
                                  查看原图 2 秒
                                </Button>
                                <span className='w-16 text-right text-[11px] text-zinc-500'>
                                  {cooldownOriginalMs > 0
                                    ? `${Math.ceil(cooldownOriginalMs / 1000)}s 冷却`
                                    : '可用'}
                                </span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side='left' className='max-w-xs text-[11px]'>
                              需先完成一次“分享”模拟（复制链接 + 点击“完成分享”），随后展示 2 秒原图大图。使用间隔有冷却时间，冷却状态保存在 localStorage 中。
                            </TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className='flex items-center gap-2'>
                                <Button
                                  size='sm'
                                  variant={canUseHintOne ? 'outline' : 'ghost'}
                                  className='flex-1 justify-start gap-2 text-xs'
                                  disabled={!canUseHintOne || !isGameActive}
                                  onClick={handleHintOneClick}
                                >
                                  <Lightbulb className='h-3.5 w-3.5' />
                                  提示一块（广告 10s）
                                </Button>
                                <span className='w-16 text-right text-[11px] text-zinc-500'>
                                  {cooldownHintMs > 0
                                    ? `${Math.ceil(cooldownHintMs / 1000)}s 冷却`
                                    : '可用'}
                                </span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side='left' className='max-w-xs text-[11px]'>
                              播放 10 秒广告倒计时后，随机选取一块放错位置的蜂窝块，用红框高亮该块，并用绿框标注其正确位置。冷却间隔同样持久化在本地。
                            </TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className='flex items-center gap-2'>
                                <Button
                                  size='sm'
                                  variant={
                                    hints.permanentThumbUnlocked ? 'secondary' : 'outline'
                                  }
                                  className='flex-1 justify-start gap-2 text-xs'
                                  disabled={!canUseThumbnail}
                                  onClick={
                                    hints.permanentThumbUnlocked
                                      ? handleToggleThumbnail
                                      : handleThumbnailClick
                                  }
                                >
                                  <Eye className='h-3.5 w-3.5' />
                                  {hints.permanentThumbUnlocked
                                    ? hints.permanentThumbEnabled
                                      ? '隐藏右下角缩略图'
                                      : '显示右下角缩略图'
                                    : '永久缩略原图（广告 30s）'}
                                </Button>
                                <span className='w-16 text-right text-[11px] text-zinc-500'>
                                  {hints.permanentThumbUnlocked ? '已解锁' : '一次性解锁'}
                                </span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side='left' className='max-w-xs text-[11px]'>
                              播放 30 秒广告倒计时完成后，在右下角解锁半透明原图缩略图，解锁状态持久化在 localStorage，后续对局都可开启或关闭该缩略图。
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TooltipProvider>
                      {highlightedHint && (
                        <div className='mt-2 rounded-md bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800'>
                          提示：请将红色边框高亮的蜂窝块拖动到绿色边框位置。
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className='border-zinc-200'>
                    <CardHeader className='pb-2'>
                      <CardTitle className='flex items-center justify-between text-xs'>
                        <span className='inline-flex items-center gap-2'>
                          <Trophy className='h-4 w-4 text-amber-500' />
                          实时进度
                        </span>
                        <button
                          type='button'
                          className='inline-flex items-center gap-1 text-[11px] text-zinc-500 underline-offset-2 hover:underline'
                          onClick={() => setView('leaderboard')}
                        >
                          <Users className='h-3 w-3' /> 排行榜
                        </button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className='space-y-2 pb-3 pt-0 text-[11px] text-zinc-600'>
                      <div className='flex items-center justify-between'>
                        <span>当前模式：</span>
                        <span className='font-medium text-zinc-800'>
                          {gameConfig.mode === 'daily' ? '每日挑战' : '闯关模式'}
                        </span>
                      </div>
                      <div className='flex items-center justify-between'>
                        <span>当前关卡：</span>
                        <span className='font-medium text-zinc-800'>
                          {gameConfig.mode === 'daily'
                            ? dailyInfo.displayLabel
                            : currentLevelMeta?.name ?? ''}
                        </span>
                      </div>
                      <div className='flex items-center justify-between'>
                        <span>蜂窝块总数（近似）：</span>
                        <span className='font-medium text-zinc-800'>
                          {currentSlotsCount} 块
                        </span>
                      </div>
                      <div className='flex items-center justify-between'>
                        <span>本局限制：</span>
                        <span className='font-medium text-zinc-800'>
                          {gameConfig.limitType === 'time'
                            ? `${currentLimits.timeLimit / 60} 分钟内通关`
                            : `${currentLimits.moveLimit} 步内通关`}
                        </span>
                      </div>
                      <div className='flex items-center justify-between'>
                        <span>本局复活次数：</span>
                        <span className='font-medium text-zinc-800'>
                          {remainingRevives} / {MAX_REVIVES_PER_GAME}
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  <div className='flex items-center justify-between text-[11px] text-zinc-500'>
                    <span>
                      若遇到无解局面，可使用浏览器刷新或点击重开（保留累计战绩及解锁进度）。
                    </span>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-7 w-7'
                      onClick={() => {
                        if (gameConfig.mode === 'daily') startDailyGame()
                        else if (gameConfig.campaignLevelIndex)
                          startCampaignGame(gameConfig.campaignLevelIndex)
                      }}
                    >
                      <RefreshCw className='h-3.5 w-3.5' />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const renderResultView = () => {
    if (!lastResult) return null
    const { success, reason, config, timeSec, moves: finalMoves, isNewBest } = lastResult

    const limits = getDifficultyLimits(config.difficulty)
    const isTime = config.limitType === 'time'
    const limitValue = isTime ? limits.timeSec : limits.moveLimit
    const variantMeta = getDifficultyVariantMeta(config.difficulty, config.variantKey)
    const estimatedSlots = estimateSlotsForDifficulty(config.difficulty, config.variantKey)
    
    const titleIcon = success ? (
      <span className='inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-emerald-400 text-white shadow-lg'>
        <Sparkles className='h-6 w-6' />
      </span>
    ) : (
      <span className='inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-400 to-amber-400 text-white shadow-lg'>
        <Timer className='h-6 w-6' />
      </span>
    )

    const titleText = success ? '恭喜通关！' : reason === 'time' ? '时间已耗尽' : '步数已用完'
    const descText = success
      ? isNewBest
        ? '刷新了本地最佳成绩，数据已写入排行榜。'
        : '成绩已记录，可继续冲击更好用时 / 步数。'
      : '本局挑战失败，可以选择重试或返回关卡列表。'

    return (
      <div className='space-y-4'>
        <Button
          variant='ghost'
          size='sm'
          className='inline-flex items-center gap-1 text-xs text-zinc-500'
          onClick={() =>
            setView(config.mode === 'daily' ? 'daily' : 'campaignSelect')
          }
        >
          <Home className='h-3 w-3' /> 返回
        </Button>
        <Card className='border-zinc-200'>
          <CardHeader className='flex flex-row items-center gap-3 space-y-0 pb-3'>
            {titleIcon}
            <div className='space-y-1'>
              <CardTitle className='text-xl font-semibold'>{titleText}</CardTitle>
              <CardDescription className='text-xs text-zinc-600'>
                {descText}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className='grid gap-4 pb-5 pt-0 md:grid-cols-[minmax(0,2.2fr)_minmax(0,2.8fr)] md:items-start'>
            <div className='space-y-3 text-xs'>
              <div className='rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                <div className='flex items-center justify-between'>
                  <span>模式：</span>
                  <span className='font-medium text-zinc-800'>
                    {config.mode === 'daily' ? '每日挑战' : '闯关模式'}
                  </span>
                </div>
                <div className='flex items-center justify-between'>
                  <span>关卡：</span>
                  <span className='font-medium text-zinc-800'>
                    {config.displayName}
                  </span>
                </div>
                <div className='flex items-center justify-between'>
                  <span>难度：</span>
                  <span className='font-medium text-zinc-800'>
                    {DIFFICULTIES[config.difficulty].label} · {variantMeta.label}（约 {estimatedSlots} 块）
                  </span>
                </div>
              </div>

              <div className='grid gap-3 md:grid-cols-2'>
                <div className='space-y-1 rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                  <div className='flex items-center justify-between'>
                    <span className='inline-flex items-center gap-1'>
                      <Timer className='h-3 w-3' /> 实际用时
                    </span>
                    <span className='font-semibold text-zinc-900'>
                      {formatTime(timeSec)}
                    </span>
                  </div>
                  <div className='flex items-center justify-between'>
                    <span>时间限制：</span>
                    <span className='font-medium text-zinc-800'>
                      {limits.timeSec / 60} 分钟
                    </span>
                  </div>
                </div>
                <div className='space-y-1 rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                  <div className='flex items-center justify-between'>
                    <span className='inline-flex items-center gap-1'>
                      <MousePointer2 className='h-3 w-3' /> 实际步数
                    </span>
                    <span className='font-semibold text-zinc-900'>{finalMoves}</span>
                  </div>
                  <div className='flex items-center justify-between'>
                    <span>步数限制：</span>
                    <span className='font-medium text-zinc-800'>
                      {limits.moveLimit} 步
                    </span>
                  </div>
                </div>
              </div>

              {success && (
                <div className='rounded-lg bg-emerald-50 px-3 py-2 text-[11px] text-emerald-700'>
                  <div className='inline-flex items-center gap-1 font-medium'>
                    <Crown className='h-3 w-3' />
                    已计入本地排行榜
                  </div>
                  <div>
                    排序规则：
                    {isTime ? '按通关用时升序；' : '按通关步数升序；'}
                    若无好友成绩，则仅展示你的成绩。
                  </div>
                </div>
              )}

              {!success && (
                <div className='rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-700'>
                  <div className='inline-flex items-center gap-1 font-medium'>
                    <Timer className='h-3 w-3' />
                    本局未通关
                  </div>
                  <div>
                    可以尝试更保守的拖拽策略，先锁定边缘与明显特征块，优先完成结构框架后再填补细节。
                  </div>
                </div>
              )}
            </div>

            <div className='space-y-3 text-xs'>
              <div className='rounded-lg border border-dashed border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                <div className='mb-1 flex items-center justify-between'>
                  <span className='inline-flex items-center gap-1'>
                    <Trophy className='h-3 w-3 text-amber-500' />
                    简要对比
                  </span>
                  <button
                    type='button'
                    className='inline-flex items-center gap-1 text-[11px] text-amber-600 underline-offset-2 hover:underline'
                    onClick={() => setView('leaderboard')}
                  >
                    <Users className='h-3 w-3' /> 查看排行榜
                  </button>
                </div>
                <div className='space-y-1'>
                  <div>
                    当前关卡采用 {isTime ? '时间限制' : '步数限制'}：
                    {isTime ? `${limits.timeSec / 60} 分钟内通关` : `${limitValue} 步内通关`}。
                  </div>
                  <div>
                    你的本次成绩：{isTime ? `${formatTime(timeSec)}` : `${finalMoves} 步`}。
                  </div>
                  {success && (
                    <div>
                      已将本次成绩与本地好友示例数据一起参与排序，用于“每关榜”展示。
                    </div>
                  )}
                </div>
              </div>

              <div className='flex flex-wrap gap-2'>
                <Button
                  size='sm'
                  className='gap-1'
                  onClick={() => {
                    if (config.mode === 'daily') startDailyGame()
                    else if (config.campaignLevelIndex)
                      startCampaignGame(config.campaignLevelIndex)
                  }}
                >
                  <RefreshCw className='h-4 w-4' />
                  再来一局
                </Button>
                {config.mode === 'campaign' && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='gap-1'
                    onClick={() => setView('campaignSelect')}
                  >
                    <Flag className='h-4 w-4' />
                    返回关卡选择
                  </Button>
                )}
                {config.mode === 'daily' && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='gap-1'
                    onClick={() => setView('daily')}
                  >
                    <CalendarClock className='h-4 w-4' />
                    返回今日挑战页
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderLeaderboardView = () => {
    return (
      <div className='space-y-4'>
        <Button
          variant='ghost'
          size='sm'
          className='inline-flex items-center gap-1 text-xs text-zinc-500'
          onClick={() => setView('home')}
        >
          <Home className='h-3 w-3' /> 返回首页
        </Button>
        <Card className='border-zinc-200'>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
            <div className='space-y-1'>
              <CardTitle className='flex items-center gap-2 text-base'>
                <Trophy className='h-4 w-4 text-amber-500' />
                本地好友排行榜
              </CardTitle>
              <CardDescription className='text-xs'>
                所有数据仅存储在浏览器 localStorage 中，用于本地体验“好友榜”。未来可平滑接入后端接口替换数据源。
              </CardDescription>
            </div>
            <Badge variant='secondary' className='gap-1 bg-white'>
              <Users className='h-3 w-3' />
              玩家 + {FRIENDS.length} 位本地好友示例
            </Badge>
          </CardHeader>
          <CardContent className='space-y-4 pb-5 pt-0 text-xs'>
            <Tabs defaultValue='overall' className='w-full'>
              <TabsList className='mb-3 grid w-full grid-cols-3'>
                <TabsTrigger value='overall' className='text-[11px]'>
                  过关总数榜
                </TabsTrigger>
                <TabsTrigger value='daily' className='text-[11px]'>
                  每日闯关榜
                </TabsTrigger>
                <TabsTrigger value='per-level' className='text-[11px]'>
                  每关榜
                </TabsTrigger>
              </TabsList>

              <TabsContent value='overall' className='mt-0 space-y-2'>
                <div className='rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                  统计所有模式下的累计通关次数（不区分关卡与模式），按总过关数从高到低排序。
                </div>
                <div className='overflow-hidden rounded-lg border border-zinc-200 bg-white'>
                  <table className='min-w-full border-collapse text-[11px]'>
                    <thead className='bg-zinc-50 text-zinc-500'>
                      <tr>
                        <th className='px-2 py-1.5 text-left font-medium'>排名</th>
                        <th className='px-2 py-1.5 text-left font-medium'>昵称</th>
                        <th className='px-2 py-1.5 text-right font-medium'>总过关数</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overallLeaderboard.map((row, index) => (
                        <tr
                          key={row.id}
                          className={cn(
                            'border-t border-zinc-100',
                            row.isUser && 'bg-amber-50/60',
                          )}
                        >
                          <td className='px-2 py-1.5 text-left'>
                            <span
                              className={cn(
                                'inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold',
                                index === 0
                                  ? 'bg-amber-500 text-white'
                                  : index === 1
                                    ? 'bg-zinc-800 text-white'
                                    : index === 2
                                      ? 'bg-amber-200 text-amber-900'
                                      : 'bg-zinc-100 text-zinc-700',
                              )}
                            >
                              {index + 1}
                            </span>
                          </td>
                          <td className='px-2 py-1.5 text-left'>
                            <span className='inline-flex items-center gap-1'>
                              {row.isUser && (
                                <Badge
                                  variant='outline'
                                  className='border-amber-300 bg-amber-50 px-1 text-[10px] text-amber-800'
                                >
                                  我
                                </Badge>
                              )}
                              <span className='font-medium text-zinc-800'>
                                {row.name}
                              </span>
                            </span>
                          </td>
                          <td className='px-2 py-1.5 text-right text-zinc-800'>
                            {row.totalClears}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              <TabsContent value='daily' className='mt-0 space-y-2'>
                <div className='rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                  当前仅展示“今日每日挑战”的最快用时榜，所有玩家题图与难度一致，仅比较用时。
                </div>
                <div className='flex items-center justify-between text-[11px] text-zinc-500'>
                  <span>
                    今日日期：{dailyInfo.displayLabel}，难度：
                    {DIFFICULTIES[dailyInfo.difficulty].label}
                  </span>
                  <span>排序规则：通关用时升序（秒）</span>
                </div>
                <div className='overflow-hidden rounded-lg border border-zinc-200 bg-white'>
                  <table className='min-w-full border-collapse text-[11px]'>
                    <thead className='bg-zinc-50 text-zinc-500'>
                      <tr>
                        <th className='px-2 py-1.5 text-left font-medium'>排名</th>
                        <th className='px-2 py-1.5 text-left font-medium'>昵称</th>
                        <th className='px-2 py-1.5 text-right font-medium'>最快用时</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyLeaderboard.length === 0 && (
                        <tr>
                          <td
                            className='px-2 py-4 text-center text-[11px] text-zinc-500'
                            colSpan={3}
                          >
                            尚无任何成绩，先去完成一局今日挑战吧。
                          </td>
                        </tr>
                      )}
                      {dailyLeaderboard.map((row, index) => (
                        <tr
                          key={row.id}
                          className={cn(
                            'border-t border-zinc-100',
                            row.isUser && 'bg-amber-50/60',
                          )}
                        >
                          <td className='px-2 py-1.5 text-left'>
                            <span
                              className={cn(
                                'inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold',
                                index === 0
                                  ? 'bg-amber-500 text-white'
                                  : index === 1
                                    ? 'bg-zinc-800 text-white'
                                    : index === 2
                                      ? 'bg-amber-200 text-amber-900'
                                      : 'bg-zinc-100 text-zinc-700',
                              )}
                            >
                              {index + 1}
                            </span>
                          </td>
                          <td className='px-2 py-1.5 text-left'>
                            <span className='inline-flex items-center gap-1'>
                              {row.isUser && (
                                <Badge
                                  variant='outline'
                                  className='border-amber-300 bg-amber-50 px-1 text-[10px] text-amber-800'
                                >
                                  我
                                </Badge>
                              )}
                              <span className='font-medium text-zinc-800'>
                                {row.name}
                              </span>
                            </span>
                          </td>
                          <td className='px-2 py-1.5 text-right text-zinc-800'>
                            {row.timeSec} 秒
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              <TabsContent value='per-level' className='mt-0 space-y-2'>
                <div className='rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                  可按关卡分别查看排行榜。若该关卡为时间限制，则按用时升序；若为步数限制，则按步数升序。
                </div>
                <div className='flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500'>
                  <div className='flex items-center gap-2'>
                    <span>选择关卡：</span>
                    <select
                      className='h-8 rounded-md border border-zinc-200 bg-white px-2 text-xs text-zinc-800 shadow-sm'
                      value={leaderboardLevelId}
                      onChange={(e) => setLeaderboardLevelId(e.target.value)}
                    >
                      {LEVELS.map((l) => (
                        <option key={l.id} value={`level-${l.id}`}>
                          第 {l.id} 关 · {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {(() => {
                    const meta = LEVELS.find((l) => `level-${l.id}` === leaderboardLevelId)
                    if (!meta) return null
                    const limits = getDifficultyLimits(meta.difficulty)
                    const desc =
                      meta.limitType === 'time'
                        ? `时间限制：${limits.timeSec / 60} 分钟内通关`
                        : `步数限制：${limits.moveLimit} 步内通关`
                    return <span>当前关卡：{desc}</span>
                  })()}
                </div>
                <div className='overflow-hidden rounded-lg border border-zinc-200 bg-white'>
                  <table className='min-w-full border-collapse text-[11px]'>
                    <thead className='bg-zinc-50 text-zinc-500'>
                      <tr>
                        <th className='px-2 py-1.5 text-left font-medium'>排名</th>
                        <th className='px-2 py-1.5 text-left font-medium'>昵称</th>
                        <th className='px-2 py-1.5 text-right font-medium'>成绩</th>
                      </tr>
                    </thead>
                    <tbody>
                      {levelLeaderboard.length === 0 && (
                        <tr>
                          <td
                            className='px-2 py-4 text-center text-[11px] text-zinc-500'
                            colSpan={3}
                          >
                            暂无该关卡成绩，先去通关试试吧。
                          </td>
                        </tr>
                      )}
                      {levelLeaderboard.map((row, index) => (
                        <tr
                          key={row.id}
                          className={cn(
                            'border-t border-zinc-100',
                            row.isUser && 'bg-amber-50/60',
                          )}
                        >
                          <td className='px-2 py-1.5 text-left'>
                            <span
                              className={cn(
                                'inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold',
                                index === 0
                                  ? 'bg-amber-500 text-white'
                                  : index === 1
                                    ? 'bg-zinc-800 text-white'
                                    : index === 2
                                      ? 'bg-amber-200 text-amber-900'
                                      : 'bg-zinc-100 text-zinc-700',
                              )}
                            >
                              {index + 1}
                            </span>
                          </td>
                          <td className='px-2 py-1.5 text-left'>
                            <span className='inline-flex items-center gap-1'>
                              {row.isUser && (
                                <Badge
                                  variant='outline'
                                  className='border-amber-300 bg-amber-50 px-1 text-[10px] text-amber-800'
                                >
                                  我
                                </Badge>
                              )}
                              <span className='font-medium text-zinc-800'>
                                {row.name}
                              </span>
                            </span>
                          </td>
                          <td className='px-2 py-1.5 text-right text-zinc-800'>
                            {row.value} {row.suffix}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <TooltipProvider>
      <div className='min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 text-zinc-900'>
        <div className='mx-auto flex max-w-6xl flex-col px-4 pb-8 pt-4 md:pt-6'>
          <header className='mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3'>
            <div className='flex items-center gap-2'>
              <button
                type='button'
                className='inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 shadow-sm ring-1 ring-zinc-200 hover:bg-zinc-50'
                onClick={() => setView('home')}
              >
                <span className='inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-rose-400 text-white shadow-sm'>
                  <Puzzle className='h-4 w-4' />
                </span>
                <span className='flex flex-col items-start leading-tight'>
                  <span>蜂窝六边形拼图</span>
                  <span className='text-[10px] font-normal text-zinc-500'>React · Vite · TS · Tailwind · shadcn/ui</span>
                </span>
              </button>
            </div>
            <nav className='flex items-center gap-2 text-xs'>
              <Button
                variant={view === 'home' ? 'default' : 'ghost'}
                size='sm'
                className='gap-1'
                onClick={() => setView('home')}
              >
                <Home className='h-3.5 w-3.5' /> 首页
              </Button>
              <Button
                variant={view === 'daily' ? 'default' : 'ghost'}
                size='sm'
                className='gap-1'
                onClick={() => setView('daily')}
              >
                <CalendarClock className='h-3.5 w-3.5' /> 每日挑战
              </Button>
              <Button
                variant={
                  view === 'campaignSelect' || view === 'play'
                    ? 'default'
                    : 'ghost'
                }
                size='sm'
                className='gap-1'
                onClick={() => setView('campaignSelect')}
              >
                <Flag className='h-3.5 w-3.5' /> 闯关模式
              </Button>
              <Button
                variant={view === 'leaderboard' ? 'default' : 'ghost'}
                size='sm'
                className='gap-1'
                onClick={() => setView('leaderboard')}
              >
                <Trophy className='h-3.5 w-3.5' /> 排行榜
              </Button>
            </nav>
          </header>

          <main className='flex-1 space-y-4'>
            {view === 'home' && renderHomeView()}
            {view === 'daily' && renderDailyView()}
            {view === 'campaignSelect' && renderCampaignSelectView()}
            {view === 'play' && renderGameView()}
            {view === 'result' && renderResultView()}
            {view === 'leaderboard' && renderLeaderboardView()}
          </main>
        </div>

        <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className='flex items-center gap-2 text-sm'>
                <Share2 className='h-4 w-4 text-sky-500' />
                分享完成后解锁原图预览 2 秒
              </DialogTitle>
              <DialogDescription className='text-xs text-zinc-500'>
                这里实现一个“分享”模拟弹窗，点击下方按钮复制当前页面链接，并点击“完成分享”即可视为分享成功。
              </DialogDescription>
            </DialogHeader>
            <div className='space-y-3 text-xs'>
              <div className='rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                <div className='font-medium text-zinc-800'>操作说明：</div>
                <ol className='list-decimal space-y-0.5 pl-4'>
                  <li>点击“复制链接”，将当前页面地址复制到剪贴板；</li>
                  <li>在任意社交平台上粘贴分享；</li>
                  <li>回到本页点击“完成分享”，立即触发 2 秒原图预览。</li>
                </ol>
              </div>
              <div className='flex items-center gap-2'>
                <Button
                  size='sm'
                  variant='outline'
                  className='gap-1'
                  onClick={() => {
                    try {
                      const url = window.location.href
                      void navigator.clipboard?.writeText(url)
                    } catch (e) {
                      console.warn('copy failed', e)
                    }
                  }}
                >
                  复制链接
                </Button>
                <div className='text-[11px] text-zinc-500'>
                  实际项目中可接入真实分享 SDK，这里以内置模拟流程代替。
                </div>
              </div>
            </div>
            <DialogFooter className='mt-2 flex items-center justify-end gap-2'>
              <Button variant='ghost' size='sm' onClick={() => setShareDialogOpen(false)}>
                取消
              </Button>
              <Button size='sm' className='gap-1' onClick={handleShareDone}>
                完成分享并查看原图
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={reviveDialog.open} onOpenChange={() => {}}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className='flex items-center gap-2 text-sm'>
                <Sparkles className='h-4 w-4 text-amber-500' />
                失败啦，要复活继续本局吗？
              </DialogTitle>
              <DialogDescription className='text-xs text-zinc-500'>
                本局可复活 {MAX_REVIVES_PER_GAME} 次，当前剩余 {remainingRevives} 次。选择一种奖励并观看 30 秒模拟广告后，将在本局中生效，通关判定与排行榜仍按真实用时 / 步数统计。
              </DialogDescription>
            </DialogHeader>
            <div className='space-y-3 text-xs'>
              <div className='rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                <div className='font-medium text-zinc-800'>本局数据概览</div>
                <div className='mt-1 space-y-1'>
                  <div className='flex items-center justify-between'>
                    <span>已用时：</span>
                    <span className='font-semibold text-zinc-900'>{formatTime(elapsedSec)}</span>
                  </div>
                  <div className='flex items-center justify-between'>
                    <span>已步数：</span>
                    <span className='font-semibold text-zinc-900'>{moves} 步</span>
                  </div>
                  {reviveDialog.reason === 'time' && (
                    <div className='text-rose-600'>
                      本局因时间耗尽失败，可选择增加 30 秒或额外 10 步后继续挑战。
                    </div>
                  )}
                  {reviveDialog.reason === 'moves' && (
                    <div className='text-rose-600'>
                      本局因步数用完失败，可选择增加 10 步或额外 30 秒后继续挑战。
                    </div>
                  )}
                </div>
              </div>
              <div className='grid gap-2 md:grid-cols-2'>
                {(reviveDialog.reason === 'moves' ||
                  (!reviveDialog.reason && gameConfig?.limitType === 'moves')) && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='gap-1'
                    disabled={remainingRevives <= 0}
                    onClick={() => handleReviveChoice('moves')}
                  >
                    <MousePointer2 className='h-3 w-3' />
                    复活：加 10 步
                  </Button>
                )}
                {(reviveDialog.reason === 'time' ||
                  (!reviveDialog.reason && gameConfig?.limitType === 'time')) && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='gap-1'
                    disabled={remainingRevives <= 0}
                    onClick={() => handleReviveChoice('time')}
                  >
                    <Timer className='h-3 w-3' />
                    复活：加 30 秒
                  </Button>
                )}
              </div>
            </div>
            <DialogFooter className='mt-2 flex items-center justify-between'>
              <span className='text-[11px] text-zinc-500'>
                提示：复活仅影响本局限制，不会重置已用时 / 步数。
              </span>
              <div className='flex gap-2'>
                <Button variant='ghost' size='sm' onClick={handleGiveUpRevive}>
                  放弃，本局结算
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={adState.open} onOpenChange={() => {}}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className='flex items-center gap-2 text-sm'>
                <Sparkles className='h-4 w-4 text-amber-500' />
                模拟广告播放中
              </DialogTitle>
              <DialogDescription className='text-xs text-zinc-500'>
                为避免影响核心玩法，这里仅以倒计时展示“观看广告”流程。倒计时结束后将自动生效对应提示效果。
              </DialogDescription>
            </DialogHeader>
            <div className='space-y-3 text-xs'>
              <div className='flex items-center justify-between text-[11px] text-zinc-600'>
                <span>
                  当前广告类型：
                  {adState.type === 'hint-one'
                    ? '提示一块（10 秒）'
                    : adState.type === 'thumbnail'
                      ? '永久缩略原图（30 秒）'
                      : adState.type === 'revive-add-time'
                        ? '复活：加 30 秒（30 秒）'
                        : adState.type === 'revive-add-moves'
                          ? '复活：加 10 步（30 秒）'
                          : ''}
                </span>
                <span>
                  剩余时间：
                  <span className='font-semibold text-zinc-900'>
                    {adState.remaining} 秒
                  </span>
                </span>
              </div>
              <Progress
                value={
                  ((getAdTotalSeconds(adState.type) - adState.remaining) /
                    getAdTotalSeconds(adState.type)) *
                  100
                }
              />
              <div className='rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600'>
                <div className='font-medium text-zinc-800'>设计说明：</div>
                <ul className='list-disc space-y-0.5 pl-4'>
                  <li>倒计时期间禁止跳过，仅用于模拟观看行为；</li>
                  <li>结束后自动关闭弹窗并触发提示效果；</li>
                  <li>提示的冷却与永久解锁状态均写入 localStorage。</li>
                </ul>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  )
}

function LockIcon(props: { className?: string }) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={props.className}
    >
      <path
        d='M7 10V8a5 5 0 0 1 10 0v2'
        stroke='currentColor'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <rect
        x='5'
        y='10'
        width='14'
        height='10'
        rx='2'
        stroke='currentColor'
        strokeWidth='1.6'
      />
      <circle cx='12' cy='15' r='1.5' fill='currentColor' />
    </svg>
  )
}

export default App
