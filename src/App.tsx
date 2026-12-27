import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FilePlus2,
  FileUp,
  ImageDown,
  Maximize2,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Save,
  Share2,
  Sun,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  BASE_PDF_SCALE,
  DEFAULT_PAGE_HEIGHT_PT,
  DEFAULT_PAGE_WIDTH_PT,
  clampZoom,
  clonePage,
  countAnnotations,
  createDefaultProject,
  createEmptyPage,
  parseProject,
  serializeProject,
  toPersianDigits,
  type BlinkPalette,
  type BlinkSpeed,
  type BlinkStyle,
  type DrawingTool,
  type GraphRecord,
  type PageAnnotations,
  type ScratchpadMode,
  type SpotlightMode,
  type StampKind,
  type SyPadProject,
  type TextLineBox,
  type TextRecord,
} from './lib/sypadCore';
import { getSampleMathTextBoxes, SAMPLE_MATH_PAGES } from './lib/sampleMathPages';
import { CanvasStage } from './components/CanvasStage';
import { ProRibbonToolbar } from './components/ProRibbonToolbar';
import { DocumentTabs } from './components/DocumentTabs';
import { ScratchpadModal } from './components/ScratchpadModal';
import { WindowsProjectView } from './components/WindowsProjectView';
import { SyPadLogo } from './components/SyPadLogo';
import { ObsFloatingToolbar } from './components/ObsFloatingToolbar';
import { SpotlightOverlay } from './components/SpotlightOverlay';
import { ExerciseTimer } from './components/ExerciseTimer';
import { ScientificCalculator } from './components/ScientificCalculator';
import { MathToolsPanel, type MathPanelTab } from './components/MathToolsPanel';
import { PdfSearchBar, type SearchMatch } from './components/PdfSearchBar';
import { StartScreen } from './components/StartScreen';
import { QuickAccessDock } from './components/QuickAccessDock';
import { QuickColorBar } from './components/QuickColorBar';
import { ObsTopControlBar } from './components/ObsTopControlBar';
import { useObsStudio } from './hooks/useObsStudio';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const STORAGE_KEY = 'sypad_autosave_v1';

type AppTab = 'teach' | 'windows';

interface DocTabState {
  id: string;
  title: string;
  project: SyPadProject;
  currentPage: number;
  zoom: number;
  pdfPageCount: number | null;
  pdfPageSize: { widthPt: number; heightPt: number } | null;
  pdfTextBoxes: Record<number, TextLineBox[]>;
  isUploadedPdf: boolean;
  isBlankSheet?: boolean;
  blankPageCount?: number;
}

const EMPTY_TEXT_BOXES: Record<number, TextLineBox[]> = {};

function readPreviousSessionMeta(): { exists: boolean; title?: string; pages?: number } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { exists: false };
    const parsed = parseProject(saved);
    if (!parsed) return { exists: false };
    return {
      exists: true,
      title: parsed.title || 'جزوه ریاضی هفتم',
      pages: parsed.pageCount || SAMPLE_MATH_PAGES.length,
    };
  } catch {
    return { exists: false };
  }
}

const SAMPLE_PAGE_SEARCH_TEXTS: string[] = [
  'فصل دوم اعداد صحیح جمع و تفریق روی محور اعداد قاعده کلیدی حرکت به راست چپ فعالیت کلاسی (+2) (-3)',
  'فصل چهارم هندسه و استدلال زاویه های متمم مکمل متقابل به راس نقاله مجازی 90 180',
  'فصل هفتم توان و جذر ساده کردن عبارت های توانی جذرهای کامل ریشه دوم 49 81 144 225',
];

function createInitialTab(): DocTabState {
  let loaded: SyPadProject | null = null;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      loaded = parseProject(saved);
    }
  } catch {
    // Ignore storage failures
  }
  const project = loaded ?? createDefaultProject();
  return {
    id: 'tab-initial',
    title: project.title || 'جزوه ریاضی هفتم',
    project,
    currentPage: project.lastPageIndex || 0,
    zoom: project.zoom || 1,
    pdfPageCount: null,
    pdfPageSize: null,
    pdfTextBoxes: {},
    isUploadedPdf: false,
  };
}

export default function App() {
  const obs = useObsStudio();
  const [activeTab, setActiveTab] = useState<AppTab>('teach');
  const [showStartScreen, setShowStartScreen] = useState<boolean>(() => {
    try {
      return !new URLSearchParams(window.location.search).has('autostart');
    } catch {
      return true;
    }
  });
  const [docTabs, setDocTabs] = useState<DocTabState[]>(() => [createInitialTab()]);
  const [activeDocTabId, setActiveDocTabId] = useState<string>('tab-initial');
  const fallbackProjectRef = useRef<SyPadProject>(createDefaultProject('برگه سفید', 1));

  const activeDoc = docTabs.find((t) => t.id === activeDocTabId) ?? docTabs[0] ?? null;
  const activeDocId = activeDoc?.id ?? '';
  const project = activeDoc?.project ?? fallbackProjectRef.current;
  const currentPage = activeDoc?.currentPage ?? 0;
  const zoom = activeDoc?.zoom ?? 1;
  const pdfPageCount = activeDoc?.pdfPageCount ?? null;
  const pdfPageSize = activeDoc?.pdfPageSize ?? null;
  const pdfTextBoxes = activeDoc?.pdfTextBoxes ?? EMPTY_TEXT_BOXES;
  const isBlankSheet = Boolean(activeDoc?.isBlankSheet);

  const [activeTool, setActiveTool] = useState<DrawingTool>('pen');
  const [activeColor, setActiveColor] = useState<string>('#0369A1');
  const [activeThickness, setActiveThickness] = useState<number>(3.0);
  const [smartHighlighter, setSmartHighlighter] = useState<boolean>(true);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(false);
  const [blinkStyle, setBlinkStyle] = useState<BlinkStyle>('rainbow');
  const [blinkPalette, setBlinkPalette] = useState<BlinkPalette>('vivid');
  const [blinkSpeed, setBlinkSpeed] = useState<BlinkSpeed>('normal');
  const [blinkAutoShape, setBlinkAutoShape] = useState<boolean>(true);
  const [selectedStamp, setSelectedStamp] = useState<StampKind>('check');
  const [autoShape, setAutoShape] = useState<boolean>(true);
  const [spotlightMode, setSpotlightMode] = useState<SpotlightMode>('off');
  const [timerOpen, setTimerOpen] = useState<boolean>(false);
  const [calcOpen, setCalcOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [mathPanelOpen, setMathPanelOpen] = useState<boolean>(false);
  const [mathPanelTab, setMathPanelTab] = useState<MathPanelTab>('numberTheory');
  const [customColors, setCustomColors] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sypad_custom_colors_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((c) => typeof c === 'string');
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [palmRejection, setPalmRejection] = useState<boolean>(() => docTabs[0]?.project.palmRejection ?? true);
  const [touchScrollMode, setTouchScrollMode] = useState<boolean>(true);
  const [obsPanelOpen, setObsPanelOpen] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showRuler, setShowRuler] = useState(false);
  const [showProtractor, setShowProtractor] = useState(false);
  const [showSetSquare, setShowSetSquare] = useState(false);
  const [scratchpadMode, setScratchpadMode] = useState<ScratchpadMode>('hidden');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [obsMode, setObsMode] = useState(false);
  const [obsToolsOpen, setObsToolsOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sypad_theme_v1') === 'dark';
    } catch {
      return false;
    }
  });
  const [surfaceEraserActive, setSurfaceEraserActive] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('آماده تدریس — SyPad Pro');

  // Per-tab PDF documents & search text cache
  const pdfDocsRef = useRef<Record<string, pdfjsLib.PDFDocumentProxy | null>>({});
  const pdfSearchCacheRef = useRef<Record<string, Record<number, string>>>({});
  const blankTabCounterRef = useRef<number>(1);

  // Per-tab per-page undo/redo stacks (lightweight vector snapshots only)
  const undoStacksRef = useRef<Record<string, Record<number, PageAnnotations[]>>>({});
  const redoStacksRef = useRef<Record<string, Record<number, PageAnnotations[]>>>({});
  const [historyTick, setHistoryTick] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tpadInputRef = useRef<HTMLInputElement | null>(null);
  const exportCanvasRef = useRef<(() => string | null) | null>(null);

  const activePdfDoc = activeDocId ? (pdfDocsRef.current[activeDocId] ?? null) : null;
  const totalPages = isBlankSheet ? (activeDoc?.blankPageCount ?? 1) : (pdfPageCount ?? SAMPLE_MATH_PAGES.length);
  const safePageIndex = Math.min(currentPage, Math.max(0, totalPages - 1));
  const currentAnnotations = project.pages[safePageIndex] ?? createEmptyPage();
  const pageCountOfInk = countAnnotations(currentAnnotations);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('sypad_theme_v1', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const updateActiveDoc = useCallback(
    (updater: (doc: DocTabState) => DocTabState) => {
      if (!activeDocId) return;
      setDocTabs((prev) => prev.map((t) => (t.id === activeDocId ? updater(t) : t)));
    },
    [activeDocId],
  );

  const setCurrentPage = useCallback(
    (next: number | ((prev: number) => number)) => {
      updateActiveDoc((doc) => {
        const nextIdx = typeof next === 'function' ? next(doc.currentPage) : next;
        const docTotal = doc.isBlankSheet
          ? (doc.blankPageCount ?? 1)
          : (doc.pdfPageCount ?? SAMPLE_MATH_PAGES.length);
        const maxIdx = Math.max(0, docTotal - 1);
        return { ...doc, currentPage: Math.max(0, Math.min(maxIdx, nextIdx)) };
      });
    },
    [updateActiveDoc],
  );

  const setZoom = useCallback(
    (next: number | ((prev: number) => number)) => {
      updateActiveDoc((doc) => ({
        ...doc,
        zoom: clampZoom(typeof next === 'function' ? next(doc.zoom) : next),
      }));
    },
    [updateActiveDoc],
  );

  // Debounced auto-save of active document to localStorage off the hot drawing path
  useEffect(() => {
    if (!activeDoc || showStartScreen) return;
    if (activeDoc.isBlankSheet && pageCountOfInk === 0 && totalPages <= 1) return;
    const timer = setTimeout(() => {
      try {
        const nextProject: SyPadProject = {
          ...project,
          lastPageIndex: safePageIndex,
          zoom,
          palmRejection,
          pageCount: totalPages,
        };
        localStorage.setItem(STORAGE_KEY, serializeProject(nextProject));
      } catch {
        // Storage quota full — silently keep in memory
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [activeDoc, showStartScreen, pageCountOfInk, project, safePageIndex, zoom, palmRejection, totalPages]);

  const handleAddCustomColor = useCallback((hex: string) => {
    const normalized = hex.toUpperCase();
    setCustomColors((prev) => {
      const next = [normalized, ...prev.filter((c) => c.toUpperCase() !== normalized)].slice(0, 12);
      try {
        localStorage.setItem('sypad_custom_colors_v1', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    setStatusMessage(`رنگ دلخواه ${normalized} ذخیره شد`);
  }, []);

  const commitPage = useCallback(
    (next: PageAnnotations) => {
      if (!activeDocId) return;
      const prevPage = project.pages[safePageIndex] ?? createEmptyPage();
      const tabUndo = (undoStacksRef.current[activeDocId] ??= {});
      const tabRedo = (redoStacksRef.current[activeDocId] ??= {});
      const undoList = tabUndo[safePageIndex] ?? [];
      undoList.push(clonePage(prevPage));
      if (undoList.length > 60) undoList.shift();
      tabUndo[safePageIndex] = undoList;
      tabRedo[safePageIndex] = [];

      updateActiveDoc((doc) => ({
        ...doc,
        project: {
          ...doc.project,
          pages: { ...doc.project.pages, [safePageIndex]: next },
        },
      }));
      setHistoryTick((t) => t + 1);
      setStatusMessage('تغییرات به‌صورت خودکار ذخیره می‌شود');
    },
    [activeDocId, project.pages, safePageIndex, updateActiveDoc],
  );

  const handleUndo = useCallback(() => {
    if (!activeDocId) return;
    const undoList = undoStacksRef.current[activeDocId]?.[safePageIndex];
    if (!undoList || undoList.length === 0) return;
    const current = project.pages[safePageIndex] ?? createEmptyPage();
    const tabRedo = (redoStacksRef.current[activeDocId] ??= {});
    const redoList = tabRedo[safePageIndex] ?? [];
    redoList.push(clonePage(current));
    tabRedo[safePageIndex] = redoList;

    const restored = undoList.pop()!;
    updateActiveDoc((doc) => ({
      ...doc,
      project: {
        ...doc.project,
        pages: { ...doc.project.pages, [safePageIndex]: restored },
      },
    }));
    setHistoryTick((t) => t + 1);
  }, [activeDocId, project.pages, safePageIndex, updateActiveDoc]);

  const handleRedo = useCallback(() => {
    if (!activeDocId) return;
    const redoList = redoStacksRef.current[activeDocId]?.[safePageIndex];
    if (!redoList || redoList.length === 0) return;
    const current = project.pages[safePageIndex] ?? createEmptyPage();
    const tabUndo = (undoStacksRef.current[activeDocId] ??= {});
    const undoList = tabUndo[safePageIndex] ?? [];
    undoList.push(clonePage(current));
    tabUndo[safePageIndex] = undoList;

    const next = redoList.pop()!;
    updateActiveDoc((doc) => ({
      ...doc,
      project: {
        ...doc.project,
        pages: { ...doc.project.pages, [safePageIndex]: next },
      },
    }));
    setHistoryTick((t) => t + 1);
  }, [activeDocId, project.pages, safePageIndex, updateActiveDoc]);

  const clearCurrentPage = () => {
    if (pageCountOfInk === 0) return;
    commitPage(createEmptyPage());
    setStatusMessage('نوشته‌های این صفحه پاک شد (قابل بازگشت با Ctrl+Z)');
  };

  // Multi-tab handlers (supports genuine white blank tabs and closing ALL tabs)
  const handleNewBlankTab = () => {
    const idx = blankTabCounterRef.current;
    blankTabCounterRef.current += 1;
    const title = `برگه سفید ${toPersianDigits(idx)}`;
    const newTab: DocTabState = {
      id: `tab-blank-${Date.now()}-${idx}`,
      title,
      project: createDefaultProject(title, 1),
      currentPage: 0,
      zoom: 1,
      pdfPageCount: null,
      pdfPageSize: null,
      pdfTextBoxes: {},
      isUploadedPdf: false,
      isBlankSheet: true,
      blankPageCount: 1,
    };
    setDocTabs((prev) => [...prev, newTab]);
    setActiveDocTabId(newTab.id);
    setActiveTab('teach');
    setShowStartScreen(false);
    setStatusMessage(`تب «${title}» باز شد`);
  };

  const handleAddBlankPage = () => {
    if (!isBlankSheet) return;
    const nextIdx = activeDoc?.blankPageCount ?? 1;
    updateActiveDoc((doc) => {
      const nextCount = (doc.blankPageCount ?? 1) + 1;
      return {
        ...doc,
        blankPageCount: nextCount,
        currentPage: nextCount - 1,
        project: { ...doc.project, pageCount: nextCount },
      };
    });
    setStatusMessage(`صفحه سفید ${toPersianDigits(nextIdx + 1)} اضافه شد`);
  };

  const handleCloseTab = (id: string) => {
    setDocTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) {
        setActiveDocTabId('');
        setShowStartScreen(true);
      } else if (id === activeDocTabId) {
        const fallback = next[Math.max(0, idx - 1)] ?? next[0];
        setActiveDocTabId(fallback.id);
      }
      return next;
    });
    const doc = pdfDocsRef.current[id];
    if (doc) {
      doc.cleanup().catch(() => undefined);
      delete pdfDocsRef.current[id];
    }
    delete pdfSearchCacheRef.current[id];
    delete undoStacksRef.current[id];
    delete redoStacksRef.current[id];
  };

  const handleStartOpenPdf = () => {
    fileInputRef.current?.click();
  };

  const handleStartContinuePrevious = () => {
    if (docTabs.length === 0) {
      const restored = createInitialTab();
      setDocTabs([restored]);
      setActiveDocTabId(restored.id);
    }
    setActiveTab('teach');
    setShowStartScreen(false);
    setStatusMessage('ادامه از آخرین جزوه');
  };

  // Structured Pro card insertion helpers with non-overlapping smart placement
  const handleInsertGraphCard = useCallback(
    (card: Omit<GraphRecord, 'id' | 'x' | 'y'>) => {
      const pageW = pdfPageSize?.widthPt ?? DEFAULT_PAGE_WIDTH_PT;
      const pageH = pdfPageSize?.heightPt ?? DEFAULT_PAGE_HEIGHT_PT;
      const existing = currentAnnotations.graphs ?? [];
      const slots: [number, number][] = [
        [36, 94],
        [pageW - card.width - 36, 94],
        [36, Math.max(94, pageH - card.height - 44)],
        [pageW - card.width - 36, Math.max(94, pageH - card.height - 44)],
        [(pageW - card.width) / 2, 108],
        [(pageW - card.width) / 2, Math.max(108, pageH - card.height - 44)],
      ];
      const [baseX, baseY] = slots[existing.length % slots.length];
      const loopOffset = Math.floor(existing.length / slots.length) * 14;
      const x = Math.max(20, Math.min(pageW - card.width - 20, baseX + loopOffset));
      const y = Math.max(20, Math.min(pageH - card.height - 20, baseY + loopOffset));

      const record: GraphRecord = {
        ...card,
        id: `gr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        x,
        y,
      };
      commitPage({
        ...currentAnnotations,
        graphs: [...existing, record],
      });
      setStatusMessage(`«${card.title}» روی صفحه درج شد (با ابزار انتخاب قابل جابه‌جایی است)`);
    },
    [commitPage, currentAnnotations, pdfPageSize],
  );

  const handleInsertQuickIdentity = useCallback(
    (title: string, formula: string) => {
      handleInsertGraphCard({
        kind: 'identityCard',
        width: 262,
        height: 70,
        color: activeColor,
        title,
        formula,
      });
    },
    [activeColor, handleInsertGraphCard],
  );

  const handleInsertBalanceScale = useCallback(() => {
    handleInsertGraphCard({
      kind: 'balanceScale',
      width: 240,
      height: 118,
      color: '#0369A1',
      title: 'ترازوی تعادل معادله',
      leftExpr: '2x + 3',
      rightExpr: '11',
    });
  }, [handleInsertGraphCard]);

  const handleInsertEquationCard = useCallback(() => {
    handleInsertGraphCard({
      kind: 'equationCard',
      width: 224,
      height: 132,
      color: activeColor,
      title: 'مراحل حل معادله',
      formula: '2x + 3 = 11',
    });
  }, [activeColor, handleInsertGraphCard]);

  const handleInsertCalcResult = useCallback(
    (text: string) => {
      const pageW = pdfPageSize?.widthPt ?? DEFAULT_PAGE_WIDTH_PT;
      const pageH = pdfPageSize?.heightPt ?? DEFAULT_PAGE_HEIGHT_PT;
      const stagger = ((currentAnnotations.texts.length % 5) * 16);
      const record: TextRecord = {
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        content: text,
        color: activeColor,
        fontSizePt: 14,
        x: Math.max(40, pageW * 0.5 - 60 + stagger * 0.4),
        y: Math.min(pageH - 40, pageH * 0.72 + stagger * 0.5),
      };
      commitPage({
        ...currentAnnotations,
        texts: [...currentAnnotations.texts, record],
      });
      setStatusMessage('نتیجه ماشین‌حساب روی صفحه درج شد');
    },
    [activeColor, commitPage, currentAnnotations, pdfPageSize],
  );

  const handleOpenMathPanel = useCallback((tab: MathPanelTab) => {
    setMathPanelTab(tab);
    setMathPanelOpen(true);
  }, []);

  // Real PDF upload opens in a NEW tab so open lessons are preserved
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data }).promise;
      const firstPage = await doc.getPage(1);
      const vp = firstPage.getViewport({ scale: 1 });
      const tabId = `tab-pdf-${Date.now()}`;
      pdfDocsRef.current[tabId] = doc;

      const cleanTitle = file.name.replace(/\.pdf$/i, '');
      const newTab: DocTabState = {
        id: tabId,
        title: cleanTitle,
        project: createDefaultProject(cleanTitle, doc.numPages),
        currentPage: 0,
        zoom: 1,
        pdfPageCount: doc.numPages,
        pdfPageSize: { widthPt: vp.width, heightPt: vp.height },
        pdfTextBoxes: {},
        isUploadedPdf: true,
      };
      setDocTabs((prev) => [...prev, newTab]);
      setActiveDocTabId(tabId);
      setActiveTab('teach');
      setShowStartScreen(false);
      setStatusMessage(`فایل «${file.name}» با ${toPersianDigits(doc.numPages)} صفحه در تب جدید باز شد`);
    } catch {
      setStatusMessage('خطا در خواندن فایل PDF. لطفاً یک فایل معتبر انتخاب کنید.');
    }
    e.target.value = '';
  };

  const renderBlankWhitePage = useCallback(
    (canvas: HTMLCanvasElement, _pageIdx: number, currentZoom: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.ceil(DEFAULT_PAGE_WIDTH_PT * BASE_PDF_SCALE * currentZoom);
      const cssH = Math.ceil(DEFAULT_PAGE_HEIGHT_PT * BASE_PDF_SCALE * currentZoom);
      canvas.width = Math.ceil(cssW * dpr);
      canvas.height = Math.ceil(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    },
    [],
  );

  const renderUploadedPdfPage = useCallback(
    async (canvas: HTMLCanvasElement, pageIdx: number, currentZoom: number) => {
      if (!activeDocId) return;
      const doc = pdfDocsRef.current[activeDocId];
      if (!doc) return;
      try {
        const page = await doc.getPage(pageIdx + 1);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const baseViewport = page.getViewport({ scale: 1 });

        const viewport = page.getViewport({ scale: BASE_PDF_SCALE * currentZoom * dpr });
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.style.width = `${Math.ceil(baseViewport.width * BASE_PDF_SCALE * currentZoom)}px`;
        canvas.style.height = `${Math.ceil(baseViewport.height * BASE_PDF_SCALE * currentZoom)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        // Extract real text line bounding boxes once per page for exact highlighter height matching
        const textContent = await page.getTextContent();
        const boxes: TextLineBox[] = [];
        const fullTextParts: string[] = [];
        for (const item of textContent.items) {
          if (!('str' in item) || !item.str.trim()) continue;
          fullTextParts.push(item.str);
          const tx = item.transform;
          const fontHeight = Math.max(8, Math.hypot(tx[2], tx[3]) || Math.abs(item.height) || 12);
          const pdfX = tx[4];
          const pdfY = baseViewport.height - tx[5] - fontHeight * 0.85;
          const width = Math.max(8, item.width || fontHeight);

          const existing = boxes.find((b) => Math.abs(b.y - pdfY) <= fontHeight * 0.45);
          if (existing) {
            const minX = Math.min(existing.x, pdfX);
            const maxX = Math.max(existing.x + existing.width, pdfX + width);
            existing.x = minX;
            existing.width = maxX - minX;
            existing.height = Math.max(existing.height, fontHeight);
            existing.y = Math.min(existing.y, pdfY);
          } else {
            boxes.push({ x: pdfX, y: pdfY, width, height: fontHeight });
          }
        }

        const cache = (pdfSearchCacheRef.current[activeDocId] ??= {});
        cache[pageIdx] = fullTextParts.join(' ');

        setDocTabs((prev) =>
          prev.map((t) => {
            if (t.id !== activeDocId) return t;
            const sizeUnchanged =
              t.pdfPageSize &&
              Math.abs(t.pdfPageSize.widthPt - baseViewport.width) < 1 &&
              Math.abs(t.pdfPageSize.heightPt - baseViewport.height) < 1;
            return {
              ...t,
              pdfPageSize: sizeUnchanged
                ? t.pdfPageSize
                : { widthPt: baseViewport.width, heightPt: baseViewport.height },
              pdfTextBoxes: { ...t.pdfTextBoxes, [pageIdx]: boxes },
            };
          }),
        );
      } catch {
        // Ignore canceled/rapid flips
      }
    },
    [activeDocId],
  );

  // Lightweight Ctrl+F text search across active PDF or sample worksheets
  const handlePdfSearch = useCallback(
    async (rawQuery: string): Promise<SearchMatch[]> => {
      const q = rawQuery.trim().toLowerCase();
      if (!q) return [];
      const tabId = activeDocId;
      const doc = tabId ? pdfDocsRef.current[tabId] : null;
      const results: SearchMatch[] = [];

      if (doc && tabId) {
        const cache = (pdfSearchCacheRef.current[tabId] ??= {});
        for (let i = 0; i < doc.numPages; i++) {
          let pageText = cache[i];
          if (pageText === undefined) {
            try {
              const p = await doc.getPage(i + 1);
              const tc = await p.getTextContent();
              pageText = tc.items
                .map((it) => ('str' in it ? it.str : ''))
                .join(' ');
              cache[i] = pageText;
            } catch {
              pageText = '';
            }
          }
          const idx = pageText.toLowerCase().indexOf(q);
          if (idx !== -1) {
            const snippet = pageText.slice(Math.max(0, idx - 18), Math.min(pageText.length, idx + q.length + 28));
            results.push({ pageIndex: i, snippet });
          }
        }
      } else if (!isBlankSheet) {
        SAMPLE_PAGE_SEARCH_TEXTS.forEach((txt, i) => {
          const idx = txt.toLowerCase().indexOf(q);
          if (idx !== -1) {
            const meta = SAMPLE_MATH_PAGES[i];
            results.push({ pageIndex: i, snippet: `${meta.chapter} — ${meta.title}` });
          }
        });
      }
      return results;
    },
    [activeDocId, isBlankSheet],
  );

  const handleSaveTpad = () => {
    if (!activeDoc) return;
    const payload = serializeProject({
      ...project,
      lastPageIndex: safePageIndex,
      zoom,
      palmRejection,
      pageCount: totalPages,
    });
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDoc.title.replace(/\.pdf$/i, '')}.tpad`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMessage('فایل پروژه .tpad ذخیره شد');
  };

  const handleImportTpad = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseProject(text);
    if (parsed) {
      updateActiveDoc((doc) => ({
        ...doc,
        title: parsed.title || file.name.replace(/\.tpad$/i, ''),
        project: parsed,
        currentPage: parsed.lastPageIndex,
        zoom: parsed.zoom,
      }));
      setPalmRejection(parsed.palmRejection);
      setStatusMessage(`پروژه «${file.name}» بازیابی شد`);
    } else {
      setStatusMessage('فایل .tpad معتبر نیست');
    }
    e.target.value = '';
  };

  const handleExportPng = () => {
    const dataUrl = exportCanvasRef.current?.();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `SyPad-Page-${safePageIndex + 1}.png`;
    a.click();
    setStatusMessage(`تصویر صفحه ${toPersianDigits(safePageIndex + 1)} ذخیره شد`);
  };

  // Generates a crisp branded solved summary slide ready to share in Shad alongside lesson videos
  const handleExportShadSlide = () => {
    const dataUrl = exportCanvasRef.current?.();
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      const cardW = 1280;
      const headerH = 88;
      const footerH = 44;
      const pad = 36;
      const maxImgW = cardW - pad * 2;
      const scale = maxImgW / img.width;
      const drawW = Math.round(img.width * scale);
      const drawH = Math.round(img.height * scale);
      const cardH = headerH + pad + drawH + pad + footerH;

      const out = document.createElement('canvas');
      out.width = cardW;
      out.height = cardH;
      const ctx = out.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, cardW, cardH);

      const grad = ctx.createLinearGradient(0, 0, cardW, 0);
      grad.addColorStop(0, '#0369A1');
      grad.addColorStop(1, '#312E81');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cardW, headerH);

      ctx.direction = 'rtl';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 26px Vazirmatn, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`خلاصه حل صفحه ${toPersianDigits(safePageIndex + 1)} — ریاضی متوسطه اول`, cardW - 36, 36);

      ctx.fillStyle = '#BAE6FD';
      ctx.font = '500 16px Vazirmatn, sans-serif';
      ctx.fillText('مدرس و سازنده بوم: مهدی مطلوبی', cardW - 36, 66);

      ctx.direction = 'ltr';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'italic 30px Haettenschweiler, Anton, Impact, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SyPad Pro', 36, 38);
      ctx.fillStyle = '#E0F2FE';
      ctx.font = '500 14px Vazirmatn, sans-serif';
      ctx.fillText(`Page ${safePageIndex + 1} / ${totalPages}`, 36, 65);

      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(pad, headerH + pad, drawW, drawH, 14);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, headerH + pad, drawW, drawH, 14);
      ctx.clip();
      ctx.drawImage(img, pad, headerH + pad, drawW, drawH);
      ctx.restore();

      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pad, headerH + pad, drawW, drawH, 14);
      ctx.stroke();

      ctx.direction = 'rtl';
      ctx.fillStyle = '#475569';
      ctx.textBaseline = 'middle';
      const footerCenterY = cardH - footerH / 2;
      const beforeBrand = 'تهیه شده با استودیو تدریس ';
      const brandWord = 'SyPad';
      const afterBrand = ' — آماده ارسال در شبکه شاد';
      ctx.font = '500 14px Vazirmatn, sans-serif';
      const wBefore = ctx.measureText(beforeBrand).width;
      const wAfter = ctx.measureText(afterBrand).width;
      ctx.font = 'italic 18px Haettenschweiler, Anton, Impact, sans-serif';
      const wBrand = ctx.measureText(brandWord).width;
      const totalFooterW = wBefore + wBrand + 10 + wAfter;
      let cursorRightX = cardW / 2 + totalFooterW / 2;
      ctx.font = '500 14px Vazirmatn, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(beforeBrand, cursorRightX, footerCenterY);
      cursorRightX -= wBefore + 4;
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.font = 'italic 18px Haettenschweiler, Anton, Impact, sans-serif';
      ctx.fillStyle = '#0369A1';
      ctx.fillText(brandWord, cursorRightX, footerCenterY);
      cursorRightX -= wBrand + 6;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.font = '500 14px Vazirmatn, sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(afterBrand, cursorRightX, footerCenterY);

      const a = document.createElement('a');
      a.href = out.toDataURL('image/png');
      a.download = `SyPad-Shad-Summary-Page-${safePageIndex + 1}.png`;
      a.click();
      setStatusMessage(`اسلاید خلاصه شاد صفحه ${toPersianDigits(safePageIndex + 1)} آماده و دانلود شد`);
    };
    img.src = dataUrl;
  };

  const cycleSpotlight = useCallback(() => {
    setSpotlightMode((prev) => (prev === 'off' ? 'circle' : prev === 'circle' ? 'band' : 'off'));
  }, []);

  // Global keyboard shortcuts matching native Windows SyPad Pro
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (isEditing) return;

      if (e.key === 'F11') {
        e.preventDefault();
        setObsMode((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        if (obsPanelOpen) {
          setObsPanelOpen(false);
          return;
        }
        if (searchOpen) {
          setSearchOpen(false);
          return;
        }
        if (mathPanelOpen) {
          setMathPanelOpen(false);
          return;
        }
        if (calcOpen) {
          setCalcOpen(false);
          return;
        }
        if (scratchpadMode !== 'hidden') {
          setScratchpadMode('hidden');
          return;
        }
        if (spotlightMode !== 'off') {
          setSpotlightMode('off');
          return;
        }
        if (obsMode) {
          setObsMode(false);
          return;
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (activeTab !== 'teach') return;
      const lower = e.key.toLowerCase();
      if (lower === 'v') setActiveTool('select');
      else if (lower === 'p') setActiveTool('pen');
      else if (lower === 'h') setActiveTool('highlighter');
      else if (lower === 'e') setActiveTool('eraser');
      else if (lower === 'l') setActiveTool('laser');
      else if (lower === 'k') setActiveTool('blink');
      else if (lower === 'g') setShowGrid((v) => !v);
      else if (lower === 'b') setScratchpadMode((v) => (v === 'hidden' ? 'grid' : 'hidden'));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, obsMode, obsPanelOpen, scratchpadMode, spotlightMode, searchOpen, mathPanelOpen, calcOpen, handleUndo, handleRedo]);

  const canUndo = activeDocId ? (undoStacksRef.current[activeDocId]?.[safePageIndex]?.length ?? 0) > 0 : false;
  const canRedo = activeDocId ? (redoStacksRef.current[activeDocId]?.[safePageIndex]?.length ?? 0) > 0 : false;
  void historyTick;

  if (showStartScreen || !activeDoc) {
    const prevMeta = readPreviousSessionMeta();
    return (
      <div className="h-full w-full" data-theme={isDark ? 'dark' : 'light'}>
        <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
        <input ref={tpadInputRef} type="file" accept=".tpad,application/json" className="hidden" onChange={handleImportTpad} />
        <StartScreen
          obs={obs}
          isDark={isDark}
          onToggleDark={() => setIsDark((v) => !v)}
          hasPreviousSession={prevMeta.exists}
          previousSessionTitle={prevMeta.title}
          previousSessionPages={prevMeta.pages}
          onOpenPdf={handleStartOpenPdf}
          onContinuePrevious={handleStartContinuePrevious}
          onNewBlankSheet={handleNewBlankTab}
        />
      </div>
    );
  }

  return (
    <div
      className="h-full w-full flex flex-col bg-[#EEF2F6] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 overflow-hidden transition-colors"
      data-view={activeTab}
      data-obs-mode={obsMode}
      data-theme={isDark ? 'dark' : 'light'}
    >
      {/* Hidden File Inputs */}
      <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
      <input ref={tpadInputRef} type="file" accept=".tpad,application/json" className="hidden" onChange={handleImportTpad} />

      {/* Clean 3-Zone Top Header with Integrated OBS Studio Control Bar (hidden during OBS Mode) */}
      {!obsMode && (
        <header className="h-14 px-4 sm:px-5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 sm:gap-4 shrink-0 transition-colors">
          {/* Zone 1: Brand Logo Mark & Wordmark (returns to Start Screen) */}
          <SyPadLogo onClick={() => setShowStartScreen(true)} />

          {/* Zone 2: Top OBS Studio WebSocket v5 Control Bar + Slide Switcher */}
          <ObsTopControlBar
            obs={obs}
            currentPage={safePageIndex}
            totalPages={totalPages}
            onPrevPage={() => setCurrentPage((p) => Math.max(0, p - 1))}
            onNextPage={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            settingsOpen={obsPanelOpen}
            onToggleSettings={setObsPanelOpen}
          />

          {/* Zone 3: Theme Toggle & Primary Action (No Install Button during recording) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              data-testid="theme-toggle"
              aria-label={isDark ? 'تغییر به تم روشن' : 'تغییر به تم تیره'}
              title={isDark ? 'تم روشن' : 'تم تیره'}
              className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 dark:bg-sky-600 hover:bg-sky-800 dark:hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>باز کردن PDF</span>
            </button>
          </div>
        </header>
      )}

      {/* Main Content */}
      {activeTab === 'windows' && !obsMode ? (
        <WindowsProjectView onBack={() => setActiveTab('teach')} />
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Multi-Document Tab Strip */}
          {!obsMode && (
            <DocumentTabs
              tabs={docTabs.map((t) => ({ id: t.id, title: t.title, isUploadedPdf: t.isUploadedPdf }))}
              activeTabId={activeDoc.id}
              onSelectTab={(id) => {
                setActiveDocTabId(id);
                const found = docTabs.find((t) => t.id === id);
                if (found) setStatusMessage(`تب «${found.title}» فعال شد`);
              }}
              onCloseTab={handleCloseTab}
              onNewBlankTab={handleNewBlankTab}
            />
          )}

          {/* Categorized 7-Tab SyPad Pro Ribbon Toolbar */}
          {!obsMode && (
            <ProRibbonToolbar
              activeTool={activeTool}
              activeColor={activeColor}
              activeThickness={activeThickness}
              customColors={customColors}
              palmRejection={palmRejection}
              touchScrollMode={touchScrollMode}
              smartHighlighter={smartHighlighter}
              autoShape={autoShape}
              snapToGrid={snapToGrid}
              blinkStyle={blinkStyle}
              blinkPalette={blinkPalette}
              blinkSpeed={blinkSpeed}
              blinkAutoShape={blinkAutoShape}
              selectedStamp={selectedStamp}
              spotlightMode={spotlightMode}
              timerOpen={timerOpen}
              calcOpen={calcOpen}
              searchOpen={searchOpen}
              mathPanelOpen={mathPanelOpen}
              obsPanelOpen={obsPanelOpen}
              showGrid={showGrid}
              showRuler={showRuler}
              showProtractor={showProtractor}
              showSetSquare={showSetSquare}
              canUndo={canUndo}
              canRedo={canRedo}
              onSelectTool={setActiveTool}
              onSelectStamp={setSelectedStamp}
              onSelectColor={setActiveColor}
              onAddCustomColor={handleAddCustomColor}
              onSelectThickness={setActiveThickness}
              onTogglePalmRejection={() => setPalmRejection((v) => !v)}
              onToggleTouchScroll={() => setTouchScrollMode((v) => !v)}
              onToggleSmartHighlighter={() => setSmartHighlighter((v) => !v)}
              onToggleAutoShape={() => setAutoShape((v) => !v)}
              onToggleSnapToGrid={() => setSnapToGrid((v) => !v)}
              onSelectBlinkStyle={setBlinkStyle}
              onSelectBlinkPalette={setBlinkPalette}
              onSelectBlinkSpeed={setBlinkSpeed}
              onToggleBlinkAutoShape={() => setBlinkAutoShape((v) => !v)}
              onToggleGrid={() => setShowGrid((v) => !v)}
              onToggleRuler={() => setShowRuler((v) => !v)}
              onToggleProtractor={() => setShowProtractor((v) => !v)}
              onToggleSetSquare={() => setShowSetSquare((v) => !v)}
              onCycleSpotlight={cycleSpotlight}
              onToggleTimer={() => setTimerOpen((v) => !v)}
              onToggleCalc={() => setCalcOpen((v) => !v)}
              onToggleSearch={() => setSearchOpen((v) => !v)}
              onToggleObsPanel={() => setObsPanelOpen((v) => !v)}
              onOpenMathPanel={handleOpenMathPanel}
              onOpenScratchpad={() => setScratchpadMode('grid')}
              onExportShadSlide={handleExportShadSlide}
              onInsertQuickIdentity={handleInsertQuickIdentity}
              onInsertBalanceScale={handleInsertBalanceScale}
              onInsertEquationCard={handleInsertEquationCard}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onEnterObsMode={() => setObsMode(true)}
            />
          )}

          <div className="flex-1 flex min-h-0 relative">
            {/* Optional Thumbnail Sidebar */}
            {!obsMode && sidebarOpen && (
              <aside className="hidden md:flex w-52 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex-col shrink-0 transition-colors">
                <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    صفحات ({toPersianDigits(totalPages)})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="بستن نوار صفحات"
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white rounded"
                  >
                    <PanelRightClose className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 overflow-auto ui-scroll p-2.5 space-y-2">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const active = idx === safePageIndex;
                    const sample = !activePdfDoc && !isBlankSheet ? SAMPLE_MATH_PAGES[idx] : null;
                    const inkCount = countAnnotations(project.pages[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentPage(idx)}
                        className={`w-full text-right p-2.5 rounded-lg border transition-colors ${
                          active
                            ? 'bg-sky-50 dark:bg-sky-900/40 border-sky-600 dark:border-sky-500 text-sky-950 dark:text-sky-100'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                          <span>صفحه {toPersianDigits(idx + 1)}</span>
                          {inkCount > 0 && (
                            <span className="text-[11px] font-normal text-sky-700 dark:text-sky-300">
                              {toPersianDigits(inkCount)} اثر
                            </span>
                          )}
                        </div>
                        {sample && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                            {sample.title}
                          </div>
                        )}
                      </button>
                    );
                  })}
                  {isBlankSheet && (
                    <button
                      type="button"
                      onClick={handleAddBlankPage}
                      data-testid="add-blank-page"
                      className="w-full h-9 px-2.5 rounded-lg border border-dashed border-sky-400 dark:border-sky-600 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/50 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      <span>افزودن صفحه سفید</span>
                    </button>
                  )}
                </div>
                <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <button
                    type="button"
                    onClick={handleSaveTpad}
                    className="w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>ذخیره پروژه (.tpad)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => tpadInputRef.current?.click()}
                    className="w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>بازیابی پروژه (.tpad)</span>
                  </button>
                  <div className="pt-1.5 text-center text-[10px] font-normal text-slate-400 dark:text-slate-500">
                    طراحی و تدریس · مهدی مطلوبی
                  </div>
                </div>
              </aside>
            )}

            {/* Centered Teaching Stage */}
            <main className="flex-1 overflow-auto ui-scroll flex items-start justify-center p-6 sm:pl-16">
              <CanvasStage
                key={activeDoc.id}
                pageIndex={safePageIndex}
                pageWidthPt={pdfPageSize?.widthPt ?? DEFAULT_PAGE_WIDTH_PT}
                pageHeightPt={pdfPageSize?.heightPt ?? DEFAULT_PAGE_HEIGHT_PT}
                pdfCanvasRenderer={
                  activePdfDoc
                    ? renderUploadedPdfPage
                    : isBlankSheet
                      ? renderBlankWhitePage
                      : undefined
                }
                annotations={currentAnnotations}
                zoom={zoom}
                activeTool={activeTool}
                activeColor={activeColor}
                activeThickness={activeThickness}
                palmRejection={palmRejection}
                touchScrollMode={touchScrollMode}
                smartHighlighter={smartHighlighter}
                snapToGrid={snapToGrid}
                blinkStyle={blinkStyle}
                blinkPalette={blinkPalette}
                blinkSpeed={blinkSpeed}
                blinkAutoShape={blinkAutoShape}
                selectedStamp={selectedStamp}
                autoShape={autoShape}
                textLineBoxes={
                  activePdfDoc
                    ? (pdfTextBoxes[safePageIndex] ?? [])
                    : isBlankSheet
                      ? []
                      : getSampleMathTextBoxes(safePageIndex)
                }
                showGrid={showGrid}
                showRuler={showRuler}
                showProtractor={showProtractor}
                showSetSquare={showSetSquare}
                onCommitPage={commitPage}
                onSurfaceEraserChange={setSurfaceEraserActive}
                onDrawingStart={() => {
                  if (obsToolsOpen) setObsToolsOpen(false);
                }}
                exportRef={exportCanvasRef}
              />
            </main>

            {/* Draggable, Customizable Quick Access Dock */}
            {!obsMode && (
              <QuickAccessDock
                activeTool={activeTool}
                touchScrollMode={touchScrollMode}
                showGrid={showGrid}
                showRuler={showRuler}
                showProtractor={showProtractor}
                showSetSquare={showSetSquare}
                spotlightMode={spotlightMode}
                timerOpen={timerOpen}
                calcOpen={calcOpen}
                searchOpen={searchOpen}
                autoShape={autoShape}
                palmRejection={palmRejection}
                canUndo={canUndo}
                canRedo={canRedo}
                onSelectTool={setActiveTool}
                onOpenScratchpad={() => setScratchpadMode('grid')}
                onToggleTouchScroll={() => setTouchScrollMode((v) => !v)}
                onToggleGrid={() => setShowGrid((v) => !v)}
                onToggleRuler={() => setShowRuler((v) => !v)}
                onToggleProtractor={() => setShowProtractor((v) => !v)}
                onToggleSetSquare={() => setShowSetSquare((v) => !v)}
                onCycleSpotlight={cycleSpotlight}
                onToggleTimer={() => setTimerOpen((v) => !v)}
                onToggleCalc={() => setCalcOpen((v) => !v)}
                onToggleSearch={() => setSearchOpen((v) => !v)}
                onToggleAutoShape={() => setAutoShape((v) => !v)}
                onTogglePalmRejection={() => setPalmRejection((v) => !v)}
                onUndo={handleUndo}
                onRedo={handleRedo}
              />
            )}

            {/* Draggable, Customizable Quick Color Access Bar (starts in empty left half of tab strip) */}
            {!obsMode && (
              <QuickColorBar
                activeColor={activeColor}
                customColors={customColors}
                onSelectColor={setActiveColor}
                onAddCustomColor={handleAddCustomColor}
              />
            )}

            {/* Collapsible Floating Toolbox when in OBS Fullscreen Mode (F11) */}
            {obsMode && (
              <ObsFloatingToolbar
                open={obsToolsOpen}
                onToggleOpen={() => setObsToolsOpen((v) => !v)}
                activeTool={activeTool}
                activeColor={activeColor}
                activeThickness={activeThickness}
                blinkStyle={blinkStyle}
                blinkPalette={blinkPalette}
                isDark={isDark}
                onToggleDark={() => setIsDark((v) => !v)}
                showGrid={showGrid}
                showRuler={showRuler}
                showProtractor={showProtractor}
                showSetSquare={showSetSquare}
                palmRejection={palmRejection}
                touchScrollMode={touchScrollMode}
                autoShape={autoShape}
                spotlightMode={spotlightMode}
                timerOpen={timerOpen}
                calcOpen={calcOpen}
                canUndo={canUndo}
                canRedo={canRedo}
                currentPage={safePageIndex}
                totalPages={totalPages}
                onSelectTool={setActiveTool}
                onSelectColor={setActiveColor}
                onSelectThickness={setActiveThickness}
                onCycleBlinkStyle={() =>
                  setBlinkStyle((prev) =>
                    prev === 'rainbow' ? 'chase' : prev === 'chase' ? 'neon' : prev === 'neon' ? 'solid' : 'rainbow',
                  )
                }
                onToggleGrid={() => setShowGrid((v) => !v)}
                onToggleRuler={() => setShowRuler((v) => !v)}
                onToggleProtractor={() => setShowProtractor((v) => !v)}
                onToggleSetSquare={() => setShowSetSquare((v) => !v)}
                onTogglePalmRejection={() => setPalmRejection((v) => !v)}
                onToggleTouchScroll={() => setTouchScrollMode((v) => !v)}
                onToggleAutoShape={() => setAutoShape((v) => !v)}
                onCycleSpotlight={cycleSpotlight}
                onToggleTimer={() => setTimerOpen((v) => !v)}
                onToggleCalc={() => setCalcOpen((v) => !v)}
                onOpenScratchpad={() => {
                  setObsToolsOpen(false);
                  setScratchpadMode('grid');
                }}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onPrevPage={() => setCurrentPage((p) => Math.max(0, p - 1))}
                onNextPage={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                onExitObsMode={() => {
                  setObsToolsOpen(false);
                  setObsMode(false);
                }}
              />
            )}
          </div>

          {/* Quiet Status Bar */}
          {!obsMode && (
            <footer className="h-10 px-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400 shrink-0 transition-colors">
              <div className="flex items-center gap-2 min-w-0">
                {!sidebarOpen && (
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    aria-label="باز کردن نوار صفحات"
                    className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded"
                  >
                    <PanelRightOpen className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={safePageIndex === 0}
                  aria-label="صفحه قبلی"
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="tabular-nums font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                  صفحه {toPersianDigits(safePageIndex + 1)} از {toPersianDigits(totalPages)}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={safePageIndex >= totalPages - 1}
                  aria-label="صفحه بعدی"
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
                <span className="hidden sm:inline truncate">
                  {surfaceEraserActive ? 'پاک‌کن انتهای قلم Surface فعال است' : statusMessage}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={clearCurrentPage}
                  disabled={pageCountOfInk === 0}
                  aria-label="پاک کردن صفحه"
                  title="پاک کردن نوشته‌های این صفحه"
                  className="flex items-center gap-1 px-2 py-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-700 dark:hover:text-rose-300 disabled:opacity-35 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">پاک‌سازی صفحه</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportShadSlide}
                  data-testid="export-shad-slide"
                  title="ساخت تصویر خلاصه حل با نام مدرس برای ارسال در شاد"
                  className="hidden sm:flex items-center gap-1 px-2 py-1 rounded bg-sky-50 dark:bg-sky-900/40 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/70 whitespace-nowrap font-medium"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>اسلاید شاد</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="hidden sm:flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <ImageDown className="w-3.5 h-3.5" />
                  <span>خروجی PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('windows')}
                  className="hidden md:flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>فایل ساخت ویندوز</span>
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => clampZoom(z - 0.15))}
                  aria-label="کوچک‌نمایی"
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="tabular-nums w-11 text-center font-medium text-slate-800 dark:text-slate-200">
                  {toPersianDigits(Math.round(zoom * 100))}٪
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => clampZoom(z + 0.15))}
                  aria-label="بزرگ‌نمایی"
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setObsMode(true)}
                  aria-label="تمام‌صفحه OBS"
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 hidden sm:inline-flex"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </footer>
          )}
        </div>
      )}

      {/* Lightweight Ctrl+F Search Bar */}
      <PdfSearchBar
        open={searchOpen}
        onSearch={handlePdfSearch}
        onJumpToPage={setCurrentPage}
        onClose={() => setSearchOpen(false)}
      />

      {/* Isolated Floating Scientific Calculator */}
      <ScientificCalculator
        open={calcOpen}
        onClose={() => setCalcOpen(false)}
        onInsertResult={handleInsertCalcResult}
      />

      {/* Isolated Floating Grades 7–9 Math, Algebra & Graph Tools Panel */}
      <MathToolsPanel
        open={mathPanelOpen}
        initialTab={mathPanelTab}
        activeColor={activeColor}
        onClose={() => setMathPanelOpen(false)}
        onInsertGraphCard={handleInsertGraphCard}
      />

      {/* Zero-Lag Spotlight Focus Overlay */}
      <SpotlightOverlay
        mode={spotlightMode}
        onChangeMode={setSpotlightMode}
        onClose={() => setSpotlightMode('off')}
      />

      {/* Isolated Floating Exercise Timer */}
      <ExerciseTimer open={timerOpen} onClose={() => setTimerOpen(false)} />

      {/* Instant Scratchpad Overlay (Blank / Grid / Lined) */}
      <ScratchpadModal
        mode={scratchpadMode}
        isDark={isDark}
        activeColor={activeColor}
        activeThickness={activeThickness}
        onModeChange={setScratchpadMode}
        onClose={() => setScratchpadMode('hidden')}
      />
    </div>
  );
}
