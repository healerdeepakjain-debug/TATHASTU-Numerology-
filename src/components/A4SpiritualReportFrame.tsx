import React, { useState, useMemo, useEffect, useLayoutEffect, useRef, createContext, useContext } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { toCanvas, toSvg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Download,
  Printer,
  Share2,
  MessageCircle,
  Lock,
  Edit3,
  Trash2,
  Phone,
  Globe,
  Instagram,
  Facebook,
  Youtube,
  ShieldAlert,
  X,
  CheckCircle2,
  Bell,
  ArrowLeft,
  CheckSquare,
  Square,
  FileText,
  SlidersHorizontal,
  Eye,
  Sparkles,
  Upload,
  Mail,
  MapPin,
  Award,
  ZoomIn,
  ZoomOut,
  QrCode,
  Calendar,
  Clock,
  Columns2,
} from 'lucide-react';
import { usePlatformMode } from '../utils/platformMode';
import {
  useTathastu,
  TATHASTU_LOGO_PATH,
  TATHASTU_APP_NAME,
  TATHASTU_BRAND_NAME,
  TATHASTU_TAGLINE,
  TATHASTU_ADMIN_PHONE,
  TATHASTU_ADMIN_EMAIL,
  resolveReportHealerAttribution,
} from '../utils/tathastuStore';
import {
  useLanguage,
  translateMultilineBlock,
  translateMultilineBlockAsync,
  validateAndNormalizeLocaleText,
  ensureDomElementTranslated,
  ensureRegionalFontLoaded,
  REGIONAL_FONT_CONFIG,
  SupportedLanguage,
} from '../utils/i18n';
import {
  calculateMulank,
  calculateBhagyank,
  PLANETARY_PROFILES,
  analyzeName,
  analyzeMobileNumber,
  generateNameCorrections,
  getDailyPanchang,
  calculateLoShuGrid,
  calculateCompatibility,
  resolveGroomAndBrideProfiles,
  getPlanetaryRelationship,
  validateNumericEntity,
  CELESTIAL_TRANSITS,
  UPCOMING_MOON_PHASES,
} from '../utils/numerology';
import {
  calculateVedicAstrologyFromBirth,
  calculateCareerAndAuraProfile,
  getPersonalizedIndianFestivals,
} from '../utils/astrologyAndCities';
import { generateAdvanceMobileReport } from '../utils/advanceMobileReport';
import { calculateIslamicVedicReport } from '../utils/islamicVedicRemedies';
import { getBestUpcomingEventsNext12Months } from './CosmicCalendar';
import {
  calculateGemstoneRecommendationsForProfile,
  calculateNameAndPersonalGrowthRatnaRecommendation,
  calculatePartnerMilanRatnaRecommendations,
} from './GemstoneRecommendation';
import { buildPartnerMilanHarmonyInsights } from './PartnerCompatibility';
import { LO_SHU_VEDIC_REMEDIES_DB } from './InteractiveLoShuGrid';
import { SANSKRit_BEEJ_DEVANAGARI } from './DailyMantras';
import {
  generateAndExport18PagePdf,
  generate12MonthLunarAndAstroForecast,
} from '../utils/pdfReportGenerator';
import {
  generateClientReportQrDataUrl,
  getClientReportDirectUrl,
  buildClientStatusAndAuspiciousUpdateBlock,
  dispatchWhatsAppMessage,
  sendWhatsAppSpecificEventAlert,
  sendWhatsAppFullReportShare,
  sendWhatsAppAuspiciousTimeUpdate,
} from '../utils/whatsappAndQrService';
import { formatTime12HourAmPm } from './BirthTimeAmPmInput';
import { calculateYogaPranayamaPlan } from '../utils/yogaPranayamaData';
import { YogaPostureIllustration, PranayamaIllustration } from './YogaPranayamaModule';
import {
  calculateParivarMilanReport,
  ParivarMemberRecord,
  analyzeEnemyNumbersAndPlanets,
} from '../utils/parivarMilan';
import {
  AiReportSummaryData,
  buildClassicalFallbackSummary,
  fetchAiReportSummary,
  getCachedAiReportSummary,
} from '../utils/aiReportSummary';
import {
  db,
  auth,
  doc as firestoreDoc,
  setDoc as firestoreSetDoc,
  OperationType,
  handleFirestoreError,
  triggerCrossPlatformPdfBlobDownload,
  uploadReportPdfAndGetSignedUrl,
} from '../firebase';

import a4DivineEnergyBg from '../assets/images/a4_divine_energy_watermark_1794229222633.jpg';
import {
  IMG_NINE_CHAKRA_INTERFAITH as chakraHealingArt,
  IMG_WHITE_LABEL_DOSSIER as spiritualReportBanner,
  IMG_NAME_MOBILE_PROPERTY as vedicNameCareerYantra,
  IMG_NAME_MOBILE_PROPERTY as mobileLoShuGridArt,
  IMG_DUAL_DASHA_FESTIVALS as planetaryTransitsArt,
  IMG_NINE_CHAKRA_INTERFAITH as islamicNoorArt,
  IMG_BUSINESS_PARTNER,
  IMG_STAFF_EMPLOYEE,
  IMG_PARTNER_FAMILY,
  IMG_AUSPICIOUS_WHATSAPP,
  IMG_DUAL_DASHA_FESTIVALS,
  IMG_INDIAN_LANGUAGES,
} from '../utils/featureArtwork';

interface A4SpiritualReportFrameProps {
  sectionTitle: string;
  children: React.ReactNode;
  onOpenAdminPortal?: () => void;
  onOpenEditProfileModal?: () => void;
}

// Persistent in-memory cache of compact Base64 data URLs for shared report assets so PDF export never re-encodes large full-res images 90+ times
const pdfAssetDataUrlCache = new Map<string, string>();
const pdfAssetInflightCache = new Map<string, Promise<string>>();

function getCompactAssetDataUrl(url: string, maxDim = 960, jpegQuality = 0.92): Promise<string> {
  if (!url || url.startsWith('data:')) return Promise.resolve(url);
  const cacheKey = `${url}::${maxDim}::${jpegQuality}`;
  const existing = pdfAssetDataUrlCache.get(cacheKey);
  if (existing) return Promise.resolve(existing);
  const inflight = pdfAssetInflightCache.get(cacheKey);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      // High-definition resize ONCE via offscreen canvas with high-quality smoothing so PDF imagery stays razor-sharp
      const loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

      if (loadedImg && loadedImg.naturalWidth > 0 && loadedImg.naturalHeight > 0) {
        const scale = Math.min(1, maxDim / Math.max(loadedImg.naturalWidth, loadedImg.naturalHeight));
        const targetW = Math.max(16, Math.round(loadedImg.naturalWidth * scale));
        const targetH = Math.max(16, Math.round(loadedImg.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(loadedImg, 0, 0, targetW, targetH);
          const isPng = /\.png(\?|$)/i.test(url);
          const compactUrl = isPng
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', jpegQuality);
          canvas.width = 0;
          canvas.height = 0;
          if (compactUrl && compactUrl.startsWith('data:')) {
            pdfAssetDataUrlCache.set(cacheKey, compactUrl);
            return compactUrl;
          }
        }
      }
    } catch {
      // Fall back to direct blob fetch below
    }

    try {
      const resp = await fetch(url);
      if (!resp.ok) return '';
      const imgBlob = await resp.blob();
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(imgBlob);
      });
      if (dataUrl) pdfAssetDataUrlCache.set(cacheKey, dataUrl);
      return dataUrl;
    } catch {
      return '';
    } finally {
      pdfAssetInflightCache.delete(cacheKey);
    }
  })();

  pdfAssetInflightCache.set(cacheKey, task);
  return task;
}

/**
 * Renders an A4 sheet DOM node at TRUE native HiDPI pixel resolution (2382x3369 on desktop / 1906x2695 on mobile).
 * Solves html-to-image's classic blur bug where <svg width="794" height="1123"> gets rasterized at 1x (96 DPI)
 * by Blink/WebKit before drawImage upscales it onto a larger canvas. By upgrading ONLY the root <svg> width &
 * height attributes to the full HiDPI pixel size while keeping viewBox="0 0 794 1123", the browser natively
 * rasterizes every font glyph, table border, and graphic at full print-grade ~240–288 DPI.
 */
async function renderSheetToCrispHiDpiCanvas(
  sheetEl: HTMLElement,
  opts: {
    targetSheetW: number;
    targetSheetH: number;
    pixelRatio: number;
    fontEmbedCSS?: string;
  }
): Promise<HTMLCanvasElement> {
  const { targetSheetW, targetSheetH, pixelRatio, fontEmbedCSS } = opts;
  const scaledW = Math.round(targetSheetW * pixelRatio);
  const scaledH = Math.round(targetSheetH * pixelRatio);

  const svgDataUrl = await toSvg(sheetEl, {
    width: targetSheetW,
    height: targetSheetH,
    backgroundColor: '#060916',
    cacheBust: false,
    skipFonts: !fontEmbedCSS,
    fontEmbedCSS,
    style: {
      borderRadius: '0px',
      boxShadow: 'none',
      margin: '0px',
      transform: 'none',
    },
  });

  // Upgrade ONLY the root <svg ...> tag's width & height to native HiDPI pixels while keeping viewBox intact
  const firstCloseIdx = svgDataUrl.indexOf('%3E');
  let hiDpiSvgUrl = svgDataUrl;
  if (firstCloseIdx > 0) {
    const rootPrefix = svgDataUrl.slice(0, firstCloseIdx);
    const updatedPrefix = rootPrefix
      .replace(`width%3D%22${targetSheetW}%22`, `width%3D%22${scaledW}%22`)
      .replace(`height%3D%22${targetSheetH}%22`, `height%3D%22${scaledH}%22`);
    hiDpiSvgUrl = updatedPrefix + svgDataUrl.slice(firstCloseIdx);
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.decoding = 'sync';
      el.onload = () => resolve(el);
      el.onerror = (err) => reject(err);
      el.src = hiDpiSvgUrl;
    });
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => {});
    }

    const canvas = document.createElement('canvas');
    canvas.width = scaledW;
    canvas.height = scaledH;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    ctx.fillStyle = '#060916';
    ctx.fillRect(0, 0, scaledW, scaledH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, scaledW, scaledH);
    return canvas;
  } catch {
    // Safe fallback to toCanvas if browser rejects resized SVG data URL
    return await toCanvas(sheetEl, {
      pixelRatio,
      width: targetSheetW,
      height: targetSheetH,
      canvasWidth: targetSheetW,
      canvasHeight: targetSheetH,
      backgroundColor: '#060916',
      cacheBust: false,
      skipAutoScale: true,
      skipFonts: !fontEmbedCSS,
      fontEmbedCSS,
      style: {
        borderRadius: '0px',
        boxShadow: 'none',
        margin: '0px',
        transform: 'none',
      },
    });
  }
}

function canvasToJpegUint8Array(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Canvas toBlob returned null'));
            return;
          }
          blob
            .arrayBuffer()
            .then((buf) => resolve(new Uint8Array(buf)))
            .catch(reject);
        },
        'image/jpeg',
        quality
      );
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const base64 = dataUrl.split(',')[1] || '';
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      resolve(bytes);
    } catch (err) {
      reject(err);
    }
  });
}

// Slim Base64-inlined @font-face CSS (Latin + active Indian Script subset ONLY)
// so html-to-image renders razor-sharp Plus Jakarta Sans + Cinzel + Noto Sans (Devanagari/Gujarati/Gurmukhi/Bengali/Tamil/Telugu/Kannada/Malayalam/Oriya) with ZERO blur or missing glyphs
const BASE_LATIN_PDF_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&family=Noto+Sans+Devanagari:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
const pdfFontEmbedCssCacheByLang = new Map<string, Promise<string>>();

function getHandwrittenPdfFontEmbedCSS(lang: SupportedLanguage = 'en-hi'): Promise<string> {
  const regionalCfg = REGIONAL_FONT_CONFIG[lang];
  const cacheKey = regionalCfg ? regionalCfg.subset : 'devanagari';
  const existing = pdfFontEmbedCssCacheByLang.get(cacheKey);
  if (existing) return existing;

  const task = (async () => {
    try {
      const urlsToFetch = [BASE_LATIN_PDF_FONTS_URL];
      if (regionalCfg && regionalCfg.subset !== 'devanagari') {
        urlsToFetch.push(regionalCfg.cssUrl);
      }

      const rawCssParts = await Promise.all(
        urlsToFetch.map(async (u) => {
          try {
            const resp = await fetch(u);
            return resp.ok ? await resp.text() : '';
          } catch {
            return '';
          }
        })
      );
      const rawCss = rawCssParts.filter(Boolean).join('\n');
      if (!rawCss) return '';

      const allowedSubsets = new Set(['latin', 'devanagari']);
      if (regionalCfg) allowedSubsets.add(regionalCfg.subset.toLowerCase());

      // Keep ONLY Latin + active Indian script @font-face blocks
      const faceBlocks =
        rawCss.match(/(?:\/\*\s*[a-z0-9-]+\s*\*\/\s*)?@font-face\s*\{[^}]+\}/gi) || [];
      const keptBlocks = faceBlocks.filter((block) => {
        const subsetMatch = block.match(/\/\*\s*([a-z0-9-]+)\s*\*\//i);
        if (!subsetMatch) return true;
        return allowedSubsets.has(subsetMatch[1].toLowerCase());
      });
      let cssText = keptBlocks.length > 0 ? keptBlocks.join('\n') : rawCss;

      const fontUrlMatches = Array.from(
        new Set(
          Array.from(cssText.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)).map(
            (m) => m[1]
          )
        )
      );

      const urlToDataUrl = new Map<string, string>();
      await Promise.all(
        fontUrlMatches.map(async (fontUrl) => {
          try {
            const fResp = await fetch(fontUrl);
            if (!fResp.ok) return;
            const blob = await fResp.blob();
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () =>
                resolve(typeof reader.result === 'string' ? reader.result : '');
              reader.onerror = () => resolve('');
              reader.readAsDataURL(blob);
            });
            if (dataUrl) urlToDataUrl.set(fontUrl, dataUrl);
          } catch {
            // Skip unreachable subset
          }
        })
      );

      urlToDataUrl.forEach((dataUrl, origUrl) => {
        cssText = cssText.split(origUrl).join(dataUrl);
      });

      return cssText;
    } catch {
      return '';
    }
  })();

  pdfFontEmbedCssCacheByLang.set(cacheKey, task);
  return task;
}

const A4_HL_SKIP_TAGS = new Set([
  'svg',
  'path',
  'circle',
  'rect',
  'line',
  'polygon',
  'polyline',
  'g',
  'text',
  'img',
  'br',
  'hr',
  'style',
  'script',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'colgroup',
]);

function chunkBalanced<T>(items: T[], maxPerPage: number): T[][] {
  if (!items || items.length === 0) return [];
  const safeMax = Math.max(1, maxPerPage);
  const pageCount = Math.ceil(items.length / safeMax);
  const baseSize = Math.floor(items.length / pageCount);
  const remainder = items.length % pageCount;
  const chunks: T[][] = [];
  let cursor = 0;
  for (let i = 0; i < pageCount; i++) {
    const size = baseSize + (i < remainder ? 1 : 0);
    chunks.push(items.slice(cursor, cursor + size));
    cursor += size;
  }
  return chunks;
}

const A4_HL_PATTERN = new RegExp(
  [
    // 1. Percentages (%)
    '([+-]?\\d{1,3}(?:\\.\\d+)?%)',
    // 2. Maha Dasha / Antardasha names
    '(\\b(?:(?:Surya|Sun|Chandra|Moon|Mangal|Mars|Rahu|Guru|Brihaspati|Jupiter|Shani|Saturn|Budha|Budh|Mercury|Ketu|Shukra|Venus|Vimshottari|Parashari|Progressive|Numerology)\\s+(?:Maha\\s*Dasha|Mahadasha|Antardasha|Dasha)|Maha\\s*Dasha|Mahadasha|Antardasha)\\b)',
    // 3. Chakra names
    '(\\b(?:Muladhara|Swadhisthana|Svadhishthana|Manipura|Anahata|Vishuddha|Vishuddhi|Ajna|Sahasrara|Earth\\s+Star|Soul\\s+Star|Root\\s+Chakra|Sacral\\s+Chakra|Solar\\s+Plexus(?:\\s+Chakra)?|Heart\\s+Chakra|Throat\\s+Chakra|Third\\s+Eye(?:\\s+Chakra)?|Crown\\s+Chakra|9-Chakra)\\b)',
    // 4. Precious Stones / Ratna / Rudraksha names
    '(\\b(?:Yellow\\s+Sapphire|Blue\\s+Sapphire|White\\s+Sapphire|Red\\s+Coral|Cat[\'’]s\\s+Eye|Hessonite\\s+Garnet|Hessonite|White\\s+Zircon|Natural\\s+Emerald|Emerald|Panna|Ruby|Manikya|Manik|Natural\\s+Pearl|Pearl|Moti|Pukhraj|Gomed|Diamond|Heera|Opal|Lehsunia|Neelam|Moonga|Citrine|Pyrite|Amethyst|Rose\\s+Quartz|Clear\\s+Quartz|Green\\s+Aventurine|Tiger\\s+Eye|Black\\s+Tourmaline|Sulemani\\s+Hakik|Peridot|Green\\s+Tourmaline|Green\\s+Jade|Marakata|(?:\\d+\\s*-?\\s*)?Mukhi\\s+Rudraksha|Rudraksha)\\b)',
    // 5. Metal & Wearing Finger / Hand names
    '(\\b(?:24K\\s+Gold|22K\\s+Gold|18K\\s+Gold|Pure\\s+Gold|Sterling\\s+Silver|Pure\\s+Silver|Panchdhatu|Ashtadhatu|Platinum|Copper|Brass|Gold|Silver|Ring\\s+Finger(?:\\s*\\(Anamika\\))?|Little\\s+Finger(?:\\s*\\(Kanishthika\\))?|Middle\\s+Finger(?:\\s*\\(Madhyama\\))?|Index\\s+Finger(?:\\s*\\(Tarjani\\))?|Anamika|Kanishthika|Madhyama|Tarjani|Right\\s*\\(Working\\)\\s*Hand|Right\\s+Hand|Left\\s+Hand)\\b)',
    // 6. Planet names
    '(\\b(?:Brihaspati|Navagraha|Mercury|Jupiter|Saturn|Chandra|Shukra|Mangal|Surya|Shani|Venus|Budha|Budh|Rahu|Ketu|Guru|Mars|Moon|Sun)\\b)',
    // 7. Benefits / Profit / Remedies
    '(\\b(?:Profit\\s*\\/\\s*Benefits?|Key\\s+Benefits?|Benefits?|Profit|Laabh|Strengths?|Remedies|Remedy)\\b)',
    // 8. Loss / Drawbacks / Challenges
    '(\\b(?:Loss\\s*\\/\\s*Drawbacks?|Drawbacks?|Losses|Loss|Haani|Challenges?)\\b)',
  ].join('|'),
  'gi'
);

function highlightA4TextString(text: string, keyPrefix: string): React.ReactNode {
  if (!text || text.length < 2) return text;
  A4_HL_PATTERN.lastIndex = 0;
  let match = A4_HL_PATTERN.exec(text);
  if (!match) return text;

  const out: React.ReactNode[] = [];
  let lastIdx = 0;
  let partKey = 0;

  while (match) {
    const start = match.index;
    if (start > lastIdx) {
      out.push(text.slice(lastIdx, start));
    }
    const token = match[0];
    let cls = 'a4-hl-planet';
    if (match[1]) cls = 'a4-hl-percent';
    else if (match[2]) cls = 'a4-hl-dasha';
    else if (match[3]) cls = 'a4-hl-chakra';
    else if (match[4]) cls = 'a4-hl-stone';
    else if (match[5]) cls = 'a4-hl-metal';
    else if (match[6]) cls = 'a4-hl-planet';
    else if (match[7]) cls = 'a4-hl-benefit';
    else if (match[8]) cls = 'a4-hl-loss';

    out.push(
      <span key={`${keyPrefix}-hl-${partKey++}`} className={cls}>
        {token}
      </span>
    );
    lastIdx = start + token.length;
    if (A4_HL_PATTERN.lastIndex === start) {
      A4_HL_PATTERN.lastIndex++;
    }
    match = A4_HL_PATTERN.exec(text);
  }

  if (lastIdx < text.length) {
    out.push(text.slice(lastIdx));
  }
  return (
    <span key={`${keyPrefix}-hlrun`} className="a4-hl-run">
      {out}
    </span>
  );
}

function cloneWithHighlightedChildren(
  element: React.ReactElement<{ children?: React.ReactNode; className?: string }>,
  nextChildren: React.ReactNode
): React.ReactElement {
  if (Array.isArray(nextChildren)) {
    return React.cloneElement(element, undefined, ...nextChildren);
  }
  return React.cloneElement(element, undefined, nextChildren);
}

function highlightReportNode(node: React.ReactNode, keyPrefix = 'r'): React.ReactNode {
  if (typeof node === 'string') {
    return highlightA4TextString(node, keyPrefix);
  }
  if (node == null || typeof node === 'boolean' || typeof node === 'number') {
    return node;
  }
  if (Array.isArray(node)) {
    let changed = false;
    const mapped = node.map((child, idx) => {
      const next = highlightReportNode(child, `${keyPrefix}-${idx}`);
      if (next !== child) changed = true;
      return next;
    });
    return changed ? mapped : node;
  }
  if (React.isValidElement<{ children?: React.ReactNode; className?: string }>(node)) {
    const elType = node.type;
    if (elType === React.Fragment) {
      const nextChildren = highlightReportNode(node.props.children, `${keyPrefix}-f`);
      return nextChildren !== node.props.children
        ? cloneWithHighlightedChildren(node, nextChildren)
        : node;
    }
    if (typeof elType !== 'string') {
      return node;
    }
    if (A4_HL_SKIP_TAGS.has(elType)) {
      return node;
    }
    const cls = typeof node.props.className === 'string' ? node.props.className : '';
    if (
      cls.includes('a4-hl-') ||
      cls.includes('a4-page-num-pill') ||
      cls.includes('a4-no-highlight')
    ) {
      return node;
    }
    if (node.props.children === undefined) {
      return node;
    }
    const nextChildren = highlightReportNode(node.props.children, `${keyPrefix}-c`);
    return nextChildren !== node.props.children
      ? cloneWithHighlightedChildren(node, nextChildren)
      : node;
  }
  return node;
}

const A4HighlightedContent: React.FC<{ children: React.ReactNode }> = React.memo(({ children }) => {
  const highlighted = useMemo(() => highlightReportNode(children, 'pg'), [children]);
  if (Array.isArray(highlighted)) {
    return React.createElement(React.Fragment, null, ...highlighted);
  }
  return <>{highlighted}</>;
});

/**
 * Guarantees BOTH zero footer overlap / vertical clipping AND full-height visual balance on every A4 sheet:
 * - Scales down cleanly when a page exceeds available height (never clips or hits footer).
 * - Automatically enlarges typography & stretches vertical alignment when a page has blank spare space
 *   so every sheet looks rich, readable, and aligned edge-to-edge from header to footer.
 */
const A4AutoFitBody: React.FC<{
  orientationKey: string;
  children: React.ReactNode;
}> = ({ orientationKey, children }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [fitState, setFitState] = useState<{
    scale: number;
    stretch: boolean;
    innerHeightPx: number;
  }>({
    scale: 1,
    stretch: false,
    innerHeightPx: 0,
  });

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;

    const recalc = () => {
      const availH = wrap.clientHeight;
      if (availH <= 40) return;

      const spacerEl = inner.querySelector<HTMLElement>(':scope > .a4-dynamic-page-spacer');
      const hadStretchClass = inner.classList.contains('a4-fill-stretch');

      const prevTransform = inner.style.transform;
      const prevWidth = inner.style.width;
      const prevMaxWidth = inner.style.maxWidth;
      const prevMinHeight = inner.style.minHeight;
      const prevHeight = inner.style.height;
      const prevFlex = inner.style.flex;
      const prevSpacerFlex = spacerEl ? spacerEl.style.flex : '';
      const prevSpacerMt = spacerEl ? spacerEl.style.marginTop : '';

      if (hadStretchClass) inner.classList.remove('a4-fill-stretch');
      inner.style.transform = 'none';
      inner.style.width = '100%';
      inner.style.maxWidth = 'none';
      inner.style.minHeight = '0px';
      inner.style.height = 'auto';
      inner.style.flex = '0 0 auto';
      if (spacerEl) {
        spacerEl.style.flex = '0 0 auto';
        spacerEl.style.marginTop = '6px';
      }

      const naturalH = inner.scrollHeight;
      let nextScale = 1;
      let nextStretch = false;

      if (naturalH > availH - 4) {
        // Dense page: exact width-verified binary search shrink down to 0.42 so ZERO text clips behind footer or overlaps
        let lo = 0.42;
        let hi = 1.0;
        let bestScale = 0.42;
        for (let step = 0; step < 7; step++) {
          const mid = (lo + hi) / 2;
          inner.style.width = `${(100 / mid).toFixed(3)}%`;
          const visH = inner.scrollHeight * mid;
          if (visH <= availH - 5) {
            bestScale = mid;
            lo = mid;
          } else {
            hi = mid;
          }
        }
        nextScale = Math.floor(bestScale * 1000) / 1000;
      } else if (naturalH > 80 && naturalH < availH - 10) {
        // Sparse / medium page: exact width-verified binary search upscale up to 1.75x so text fills the full A4 page
        let lo = 1.0;
        let hi = 1.75;
        let bestScale = 1.0;
        for (let step = 0; step < 7; step++) {
          const mid = (lo + hi) / 2;
          inner.style.width = `${(100 / mid).toFixed(3)}%`;
          const visH = inner.scrollHeight * mid;
          if (visH <= availH - 6) {
            bestScale = mid;
            lo = mid;
          } else {
            hi = mid;
          }
        }
        nextScale = Math.floor(bestScale * 1000) / 1000;
      }

      // Verify post-scale height and connect upper boxes smoothly down to KEY SPIRITUAL DIRECTIVE & SANKALPA BOX
      inner.style.width = `${(100 / nextScale).toFixed(3)}%`;
      const finalUnstretchedVisH = inner.scrollHeight * nextScale;
      const nextInnerHeightPx = Math.max(0, Math.floor((availH - 3) / nextScale));

      if (availH - finalUnstretchedVisH > 8) {
        inner.classList.add('a4-fill-stretch');
        inner.style.minHeight = `${nextInnerHeightPx}px`;
        if (spacerEl) {
          spacerEl.style.marginTop = '0px';
        }
        const stretchedVisH = inner.scrollHeight * nextScale;
        if (stretchedVisH <= availH - 1) {
          nextStretch = true;
        } else {
          // Tiny safety nudge if stretch gap added 2-4px
          const nudged = Math.max(0.42, Math.floor(nextScale * ((availH - 4) / stretchedVisH) * 1000) / 1000);
          inner.style.width = `${(100 / nudged).toFixed(3)}%`;
          const nudgedHeightPx = Math.max(0, Math.floor((availH - 3) / nudged));
          inner.style.minHeight = `${nudgedHeightPx}px`;
          if (inner.scrollHeight * nudged <= availH - 1) {
            nextScale = nudged;
            nextStretch = true;
          } else {
            nextStretch = false;
          }
        }
        inner.classList.remove('a4-fill-stretch');
      }

      const finalInnerHeightPx = Math.max(0, Math.floor((availH - 3) / nextScale));

      inner.style.transform = prevTransform;
      inner.style.width = prevWidth;
      inner.style.maxWidth = prevMaxWidth;
      inner.style.minHeight = prevMinHeight;
      inner.style.height = prevHeight;
      inner.style.flex = prevFlex;
      if (spacerEl) {
        spacerEl.style.flex = prevSpacerFlex;
        spacerEl.style.marginTop = prevSpacerMt;
      }
      if (hadStretchClass) inner.classList.add('a4-fill-stretch');

      setFitState((prev) =>
        Math.abs(prev.scale - nextScale) > 0.005 ||
        prev.stretch !== nextStretch ||
        Math.abs(prev.innerHeightPx - finalInnerHeightPx) > 2
          ? { scale: nextScale, stretch: nextStretch, innerHeightPx: finalInnerHeightPx }
          : prev
      );
    };

    let active = true;
    recalc();
    const fontsAlreadyLoaded =
      typeof document !== 'undefined' && document.fonts?.status === 'loaded';
    const rafId = !fontsAlreadyLoaded || wrap.clientHeight <= 40 ? requestAnimationFrame(recalc) : 0;
    const timerId = !fontsAlreadyLoaded ? window.setTimeout(recalc, 180) : 0;
    if (!fontsAlreadyLoaded && typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (active) recalc();
      });
    }
    const handleBeforePrint = () => {
      if (active) recalc();
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) window.clearTimeout(timerId);
      window.removeEventListener('beforeprint', handleBeforePrint);
    };
  }, [orientationKey, children]);

  const { scale: fitScale, stretch: fillStretch, innerHeightPx } = fitState;
  const isScaled = Math.abs(fitScale - 1) > 0.005;
  const explicitMinHeightVal = fillStretch && innerHeightPx > 40 ? `${innerHeightPx}px` : undefined;

  return (
    <div
      ref={wrapRef}
      className="relative z-10 flex-1 min-h-0 my-1 overflow-hidden a4-page-body-fill a4-text-box-wrap a4-no-clip"
      style={{ overflowWrap: 'anywhere', whiteSpace: 'normal', wordBreak: 'break-word' }}
    >
      <div
        ref={innerRef}
        className={`a4-autofit-inner flex flex-col flex-none w-full min-w-0 ${
          fillStretch ? 'a4-fill-stretch' : ''
        }`}
        style={
          isScaled
            ? {
                transform: `scale(${fitScale})`,
                transformOrigin: 'top left',
                width: `${(100 / fitScale).toFixed(3)}%`,
                maxWidth: 'none',
                ...(explicitMinHeightVal ? { minHeight: explicitMinHeightVal } : {}),
              }
            : {
                ...(explicitMinHeightVal ? { minHeight: explicitMinHeightVal } : {}),
              }
        }
      >
        {children}
      </div>
    </div>
  );
};

export interface ReportSectionSelection {
  nameAndCareer: boolean;
  advanceMobileAudit: boolean;
  forecast12Months: boolean;
  auditedCalendar12Months: boolean;
  transitsAndMoon12Months: boolean;
  dailyMantras: boolean;
  yogaAndPranayama: boolean;
  partnerMilanChakras: boolean;
  parivarMilan: boolean;
  festivals12Months: boolean;
  islamicVedicRemedies: boolean;
}

export interface CenterWatermarkSettings {
  enabled: boolean;
  opacityPercent: number;
  sizePx: number;
  showBrandText: boolean;
}

const REPORT_SETTINGS_STORAGE_KEY = 'tathastu_a4_report_module_selection_v8';
const INCLUDE_ACTIVE_TAB_STORAGE_KEY = 'tathastu_a4_include_active_tab_v5';
const WATERMARK_SETTINGS_STORAGE_KEY = 'tathastu_a4_center_watermark_v3';

const DEFAULT_REPORT_SECTIONS: ReportSectionSelection = {
  nameAndCareer: true,
  advanceMobileAudit: true,
  forecast12Months: true,
  auditedCalendar12Months: true,
  transitsAndMoon12Months: true,
  dailyMantras: true,
  yogaAndPranayama: true,
  partnerMilanChakras: true,
  parivarMilan: true,
  festivals12Months: true,
  islamicVedicRemedies: true,
};

const FIXED_WATERMARK_SETTINGS: CenterWatermarkSettings = {
  enabled: true,
  opacityPercent: 11,
  sizePx: 260,
  showBrandText: true,
};

export interface ReportToolbarContextValue {
  healerDisplayName: string;
  brandTitle: string;
  healerDisplayMobile: string;
  totalPageCount: number;
  selectedCount: number;
  totalModulesCount: number;
  showExportOptionsPanel: boolean;
  toggleExportOptionsPanel: () => void;
  openPrintPreview: () => void;
  sendWhatsAppPdfReport: () => void;
  renderQuickCheckboxesPanel: () => React.ReactNode;
}

const ReportToolbarContext = createContext<ReportToolbarContextValue | null>(null);

export const useReportToolbar = (): ReportToolbarContextValue | null => {
  return useContext(ReportToolbarContext);
};

export const A4SpiritualReportFrame: React.FC<A4SpiritualReportFrameProps> = ({
  sectionTitle,
  children,
  onOpenAdminPortal,
  onOpenEditProfileModal,
}) => {
  const { language, tr } = useLanguage();
  const {
    accounts,
    currentAccount,
    activeProfile,
    clearActiveProfile,
    broadcasts,
    adminUpdateAccount,
    adminUpdateProfile,
    adminDeleteProfile,
    canCurrentAccountDownloadOrShare,
    canCurrentAccountEditOrDelete,
    triggerAdminRestrictionPopup,
    restrictionModal,
    closeRestrictionModal,
  } = useTathastu();

  const [shareToast, setShareToast] = useState<string | null>(null);
  const [dismissedBroadcastId, setDismissedBroadcastId] = useState<string | null>(null);

  const [showExportOptionsPanel, setShowExportOptionsPanel] = useState<boolean>(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState<boolean>(false);
  const [previewScale, setPreviewScale] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 640) return 56;
      if (window.innerWidth < 1024) return 78;
    }
    return 100;
  });
  const { isWindowsFullPage, isMobileAppMode } = usePlatformMode();
  const [windowsSpreadView, setWindowsSpreadView] = useState<boolean>(false);
  const [reportOrientation, setReportOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const isLandscapeReport = reportOrientation === 'landscape';
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined'
      ? Math.min(window.innerWidth, document.documentElement?.clientWidth || window.innerWidth)
      : 1024
  );
  const previewViewportRef = useRef<HTMLDivElement | null>(null);
  const [previewViewportWidth, setPreviewViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined'
      ? Math.min(window.innerWidth, document.documentElement?.clientWidth || window.innerWidth)
      : 1024
  );
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [reportQrDataUrl, setReportQrDataUrl] = useState<string>('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [needsOffscreenPdfCapture, setNeedsOffscreenPdfCapture] = useState<boolean>(false);
  const [isPrintMediaActive, setIsPrintMediaActive] = useState<boolean>(false);
  const pdfProgressLabelRef = useRef<HTMLSpanElement | null>(null);
  const lastGeneratedPdfCacheRef = useRef<{ cacheKey: string; blob: Blob; fileName: string } | null>(null);
  const pdfCaptureContainerRef = useRef<HTMLDivElement | null>(null);

  // Mount full A4 print pages synchronously if user presses Ctrl+P / native Print directly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleBeforePrint = () => {
      flushSync(() => {
        setIsPrintMediaActive(true);
      });
    };
    const handleAfterPrint = () => {
      setIsPrintMediaActive(false);
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  // Pre-warm high-definition shared report assets in background idle time so Download PDF is crisp & fast
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const warm = () => {
      const staticAssets: Array<[string, number]> = [
        [a4DivineEnergyBg, 1280],
        [spiritualReportBanner, 1280],
        [TATHASTU_LOGO_PATH, 512],
        [chakraHealingArt, 720],
        [vedicNameCareerYantra, 720],
        [planetaryTransitsArt, 720],
        [IMG_BUSINESS_PARTNER, 720],
        [IMG_STAFF_EMPLOYEE, 720],
        [IMG_PARTNER_FAMILY, 720],
        [IMG_AUSPICIOUS_WHATSAPP, 720],
        [IMG_INDIAN_LANGUAGES, 720],
        ['/assets/aistudio/wp8754154_d55216c3.jpg', 512],
      ];
      staticAssets.forEach(([url, dim]) => {
        void getCompactAssetDataUrl(url, dim, 0.92);
      });
    };
    const timer = window.setTimeout(warm, 750);
    return () => window.clearTimeout(timer);
  }, []);

  // Pre-warm the active Indian language's embedded PDF font CSS whenever language changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      void getHandwrittenPdfFontEmbedCSS(language);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [language]);

  // Sync custom 'Landscape Report' mode with document class & dynamic '@page { size: landscape; }' media rule
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('tathastu-landscape-report-mode', isLandscapeReport);
    document.body.classList.toggle('tathastu-landscape-report-mode', isLandscapeReport);

    const styleId = 'tathastu-landscape-report-page-rule';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (isLandscapeReport) {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = styleId;
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = '@media print { @page { size: landscape; margin: 0mm; } }';
    } else if (styleEl) {
      styleEl.remove();
    }

    return () => {
      document.documentElement.classList.remove('tathastu-landscape-report-mode');
      document.body.classList.remove('tathastu-landscape-report-mode');
      const existing = document.getElementById(styleId);
      if (existing) existing.remove();
    };
  }, [isLandscapeReport]);

  useEffect(() => {
    const onResize = () => {
      const w = Math.min(
        window.innerWidth,
        document.documentElement?.clientWidth || window.innerWidth
      );
      setViewportWidth(w);
      setIsMobileViewport(w < 768);
      if (w < 640) setPreviewScale(Math.round(Math.max(30, Math.min(100, ((w - 16) / 794) * 100))));
      else if (w < 1024) setPreviewScale(78);
      else setPreviewScale(100);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  // Precisely measure the actual visible Print Preview viewport width so mobile pages fit 100% edge-to-edge with zero right-side cut-off
  useEffect(() => {
    if (!isPrintPreviewOpen) return;
    const el = previewViewportRef.current;
    const updateWidth = () => {
      const measured =
        el?.clientWidth ||
        Math.min(window.innerWidth, document.documentElement?.clientWidth || window.innerWidth);
      if (measured > 0) {
        setPreviewViewportWidth(measured);
      }
    };
    updateWidth();
    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateWidth);
      ro.observe(el);
    }
    window.addEventListener('resize', updateWidth);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [isPrintPreviewOpen, isLandscapeReport]);

  // Proactively load regional Indian script fonts and translate A4 preview pages as soon as Print Preview opens
  useEffect(() => {
    if (!isPrintPreviewOpen || language === 'en' || language === 'en-hi') return;
    let cancelled = false;
    const run = async () => {
      await ensureRegionalFontLoaded(language).catch(() => {});
      if (cancelled) return;
      const container = previewViewportRef.current;
      if (container) {
        await ensureDomElementTranslated(container, language).catch(() => {});
      }
    };
    const timer = window.setTimeout(run, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isPrintPreviewOpen, language, isLandscapeReport]);

  const reportQrDirectUrl = useMemo(() => {
    if (!activeProfile) return '';
    return getClientReportDirectUrl(activeProfile);
  }, [activeProfile]);

  const reportDirectDownloadLink = useMemo(() => {
    if (!reportQrDirectUrl) return '';
    return `${reportQrDirectUrl}&autoDownloadPdf=1`;
  }, [reportQrDirectUrl]);

  useEffect(() => {
    if (!activeProfile) {
      setReportQrDataUrl('');
      return;
    }
    let mounted = true;
    generateClientReportQrDataUrl(activeProfile).then((dataUrl) => {
      if (mounted) setReportQrDataUrl(dataUrl);
    });
    return () => {
      mounted = false;
    };
  }, [activeProfile]);

  const [aiReportSummary, setAiReportSummary] = useState<AiReportSummaryData | null>(null);

  useEffect(() => {
    if (!activeProfile || !currentAccount) {
      setAiReportSummary(null);
      return;
    }
    const attr = resolveReportHealerAttribution(activeProfile, accounts, currentAccount);
    const reqInput = {
      profile: activeProfile,
      healerName: attr.healerDisplayName,
      brandTitle: attr.brandTitle,
      language,
    };
    const cached = getCachedAiReportSummary(reqInput);
    if (cached) {
      setAiReportSummary(cached);
      return;
    }
    setAiReportSummary(buildClassicalFallbackSummary(reqInput));
    let mounted = true;
    fetchAiReportSummary(reqInput).then((data) => {
      if (mounted) setAiReportSummary(data);
    });
    return () => {
      mounted = false;
    };
  }, [
    activeProfile?.id,
    activeProfile?.name,
    activeProfile?.dob,
    activeProfile?.tob,
    activeProfile?.pob,
    activeProfile?.mobile,
    currentAccount?.id,
    language,
  ]);

  const [selectedSections, setSelectedSections] = useState<ReportSectionSelection>(() => {
    try {
      const saved = localStorage.getItem(REPORT_SETTINGS_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_REPORT_SECTIONS, ...JSON.parse(saved) };
      }
    } catch {
      // Fallback
    }
    return DEFAULT_REPORT_SECTIONS;
  });

  const [includeActiveTabInPrint, setIncludeActiveTabInPrint] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(INCLUDE_ACTIVE_TAB_STORAGE_KEY);
      if (saved !== null) return JSON.parse(saved);
    } catch {
      // Fallback
    }
    return false;
  });

  const watermarkSettings = FIXED_WATERMARK_SETTINGS;

  useEffect(() => {
    try {
      localStorage.setItem(REPORT_SETTINGS_STORAGE_KEY, JSON.stringify(selectedSections));
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedSections]);

  // Sync Partner Milan & Parivar Milan report sections with the client's opt-in checkboxes
  useEffect(() => {
    if (!activeProfile) return;
    setSelectedSections((prev) => ({
      ...prev,
      partnerMilanChakras: activeProfile.includePartnerMilan !== false,
      parivarMilan: activeProfile.includeParivarMilan !== false,
    }));
  }, [activeProfile?.id, activeProfile?.includePartnerMilan, activeProfile?.includeParivarMilan]);

  useEffect(() => {
    try {
      localStorage.setItem(INCLUDE_ACTIVE_TAB_STORAGE_KEY, JSON.stringify(includeActiveTabInPrint));
    } catch {
      // Ignore storage quota errors
    }
  }, [includeActiveTabInPrint]);

  useEffect(() => {
    try {
      localStorage.setItem(WATERMARK_SETTINGS_STORAGE_KEY, JSON.stringify(watermarkSettings));
    } catch {
      // Ignore storage quota errors
    }
  }, [watermarkSettings]);

  const reportDateRange = useMemo(() => {
    const startIso = new Date().toISOString();
    const startDate = new Date(startIso);
    const endDate = new Date(startDate);
    endDate.setFullYear(endDate.getFullYear() + 1);

    const formatShort = (d: Date) =>
      d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    const twelveMonths: {
      monthLabel: string;
      periodRange: string;
      personalMonthNum: number;
      rulingPlanet: string;
      harmonyPercent: number;
      harmonyVerdict: string;
      challenges: string;
      remedy: string;
      forecastSummary: string;
      transitHighlight: string;
      moonPhaseDates: string;
      luckyDays: string;
    }[] = [];

    const m = activeProfile ? calculateMulank(activeProfile.dob) : 9;
    const b = activeProfile ? calculateBhagyank(activeProfile.dob) : 9;

    const monthlyChallengeByNum: Record<number, string> = {
      1: 'Ego friction with authority figures, impulsive commitments, or eye/heat fatigue if rushing decisions.',
      2: 'Emotional over-sensitivity, cashflow fluctuation, sleep disturbance, or indecision in partnerships.',
      3: 'Over-expansion, scattered focus, delayed approvals, or throat/digestive strain from excessive commitments.',
      4: 'Sudden delays, hidden misunderstandings, technical/paperwork hurdles, or restless mental overthinking.',
      5: 'Communication missteps, hasty verbal contracts, nervous fatigue, or scattered financial tracking.',
      6: 'Domestic spending spikes, relationship expectations, or complacency delaying key professional follow-ups.',
      7: 'Emotional detachment, communication gaps with family/clients, or unexpected travel/project pauses.',
      8: 'Slow karmic results, heavy workload pressure, joint/back fatigue, or delayed receivables requiring patience.',
      9: 'Tempered urgency, sudden disputes, impulsive spending, or energy burnout from over-exertion.',
    };

    const monthlyRemedyByNum: Record<number, string> = {
      1: 'Offer Copper-vessel Arghya to rising Sun daily, chant "Om Hraam Hreem Hraum Sah Suryaya Namah" (27x) & donate wheat/jaggery on Sundays.',
      2: 'Drink water from a silver glass, chant "Om Shraam Shreem Shraum Sah Chandraya Namah" (54x) & offer raw milk to Shivling on Mondays.',
      3: 'Apply saffron/turmeric tilak on forehead, chant "Om Graam Greem Graum Sah Gurave Namah" (27x) & donate yellow dal on Thursdays.',
      4: 'Keep workspace clutter-free, chant "Om Bhraam Bhreem Bhraum Sah Rahave Namah" (27x) & feed birds/stray dogs on Saturdays.',
      5: 'Wear emerald-green on Wednesdays, chant "Om Braam Breem Braum Sah Budhaya Namah" (54x) & donate green moong/spinach.',
      6: 'Use light sandal/rose fragrance, chant "Om Draam Dreem Draum Sah Shukraya Namah" (54x) & offer white sweets on Fridays.',
      7: 'Meditate 10 mins at dawn facing North-East, chant "Om Sraam Sreem Sraum Sah Ketave Namah" (27x) & donate blankets/sesame.',
      8: 'Light a mustard-oil diya under Peepal on Saturdays, chant "Om Praam Preem Praum Sah Shanaischaraya Namah" (54x) & avoid Rahu Kaal signings.',
      9: 'Recite Hanuman Chalisa on Tuesdays, chant "Om Kraam Kreem Kraum Sah Bhaumaya Namah" (27x) & donate red masoor/sweets.',
    };

    for (let i = 0; i < 12; i++) {
      const mStart = new Date(startDate.getFullYear(), startDate.getMonth() + i, startDate.getDate());
      const mEnd = new Date(startDate.getFullYear(), startDate.getMonth() + i + 1, startDate.getDate() - 1);
      const monthName = mStart.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      const rawNum = ((m + b + (mStart.getMonth() + 1) + i) % 9) || 9;
      const pInfo = PLANETARY_PROFILES[rawNum] || PLANETARY_PROFILES[1];

      const relM = getPlanetaryRelationship(m, rawNum);
      const relB = getPlanetaryRelationship(b, rawNum);
      let baseHarmony = 74;
      if (relM === 'friendly' && relB === 'friendly') baseHarmony = 92;
      else if (relM === 'friendly' && relB === 'neutral') baseHarmony = 84;
      else if (relM === 'neutral' && relB === 'friendly') baseHarmony = 82;
      else if (relM === 'neutral' && relB === 'neutral') baseHarmony = 75;
      else if (relM === 'friendly' && relB === 'inimical') baseHarmony = 68;
      else if (relM === 'inimical' && relB === 'friendly') baseHarmony = 66;
      else if (relM === 'neutral' && relB === 'inimical') baseHarmony = 61;
      else if (relM === 'inimical' && relB === 'neutral') baseHarmony = 59;
      else baseHarmony = 54;
      const harmonyPercent = Math.min(96, Math.max(50, baseHarmony + ((i % 3) - 1) * 2));
      const harmonyVerdict =
        harmonyPercent >= 82
          ? 'High Harmony'
          : harmonyPercent >= 68
          ? 'Balanced'
          : 'Caution — Remedy Advised';

      twelveMonths.push({
        monthLabel: `Month ${i + 1}: ${monthName}`,
        periodRange: `${formatShort(mStart)} – ${formatShort(mEnd)}`,
        personalMonthNum: rawNum,
        rulingPlanet: `${pInfo.planet} (${pInfo.sanskritName})`,
        harmonyPercent,
        harmonyVerdict,
        challenges: monthlyChallengeByNum[rawNum] || monthlyChallengeByNum[1],
        remedy: monthlyRemedyByNum[rawNum] || monthlyRemedyByNum[1],
        forecastSummary:
          i % 3 === 0
            ? `High career expansion, new financial opportunities, and favorable authority decisions under ${pInfo.planet}. Best for launching agreements, property bookings, and wealth investments.`
            : i % 3 === 1
            ? `Relationship harmony, family auspicious events, and network growth governed by ${pInfo.planet}. Excellent period for partnership alignment, client expansion, and spiritual sadhana.`
            : `Consolidation, health rejuvenation, debt clearance, and spiritual sadhana period under ${pInfo.planet}. Avoid impulsive speculation during Rahu Kaal and perform weekly charity.`,
        transitHighlight: `${pInfo.planet} & Guru Transit Alignment (${pInfo.element} Element Active) — Favorable Direction: East/North`,
        moonPhaseDates: `Shukla Purnima: 14th–16th • Amavasya: 28th–30th ${mStart.toLocaleDateString('en-IN', { month: 'short' })}`,
        luckyDays: pInfo.luckyDays.join(', '),
      });
    }

    return {
      startFormatted: formatShort(startDate),
      endFormatted: formatShort(endDate),
      twelveMonths,
    };
  }, [activeProfile]);

  const multiSectionReportData = useMemo(() => {
    if (!activeProfile) return null;
    const m = calculateMulank(activeProfile.dob);
    const b = calculateBhagyank(activeProfile.dob);
    const nameAnalysis = analyzeName(activeProfile.name, m, b);
    const nPlanetFallback =
      PLANETARY_PROFILES[nameAnalysis.chaldeanSingle] || PLANETARY_PROFILES[1];
    const nameSuggestions = generateNameCorrections(activeProfile.name, m, b);
    const topPerfectChoice =
      nameSuggestions.find((s) => s.harmonyScore >= 90) ||
      nameSuggestions[0] || {
        originalName: activeProfile.name,
        suggestedName: activeProfile.name,
        compoundNumber: nameAnalysis.totalChaldeanCompound,
        singleDigit: nameAnalysis.chaldeanSingle,
        compoundTitle: nameAnalysis.compoundInfo.title,
        changeExplanation: 'Current name spelling is already in auspicious cosmic harmony.',
        harmonyScore: nameAnalysis.harmonyScore,
        targetPlanet: nPlanetFallback.planet,
        planetaryBlessing: `Naturally aligned with ${nPlanetFallback.planet}.`,
        isTopPerfectChoice: true,
      };
    const mobileAnalysis = analyzeMobileNumber(activeProfile.mobile || '', m, b);
    const advMobile = generateAdvanceMobileReport(
      activeProfile.dob,
      activeProfile.mobile || '9876543210',
      m,
      b,
      activeProfile.tob || '09:30',
      activeProfile.lat ?? 28.6139,
      activeProfile.lng ?? 77.209
    );
    const panchang = getDailyPanchang(new Date(), m, b);
    const loShu = calculateLoShuGrid(activeProfile.dob, m, b, activeProfile.gender);
    const astro = calculateVedicAstrologyFromBirth(
      activeProfile.dob,
      activeProfile.tob || '09:30',
      activeProfile.lat ?? 28.6139,
      activeProfile.lng ?? 77.209
    );
    const career = calculateCareerAndAuraProfile(
      activeProfile.name,
      m,
      b,
      nameAnalysis.chaldeanSingle
    );
    const clientBodyWeightKg = activeProfile.bodyWeightKg || 65;
    const gemRecommend = calculateGemstoneRecommendationsForProfile(
      {
        id: activeProfile.id,
        name: activeProfile.name,
        dob: activeProfile.dob,
        tob: activeProfile.tob || '09:30',
        pob: activeProfile.pob || 'New Delhi, India',
        lat: activeProfile.lat ?? 28.6139,
        lng: activeProfile.lng ?? 77.209,
        mobile: activeProfile.mobile || '9876543210',
        gender: activeProfile.gender,
        bodyWeightKg: clientBodyWeightKg,
      },
      clientBodyWeightKg
    );
    const nameAndGrowthRatna = calculateNameAndPersonalGrowthRatnaRecommendation(
      {
        id: activeProfile.id,
        name: activeProfile.name,
        dob: activeProfile.dob,
        tob: activeProfile.tob || '09:30',
        pob: activeProfile.pob || 'New Delhi, India',
        lat: activeProfile.lat ?? 28.6139,
        lng: activeProfile.lng ?? 77.209,
        mobile: activeProfile.mobile || '9876543210',
        gender: activeProfile.gender,
        bodyWeightKg: clientBodyWeightKg,
      },
      activeProfile.originalName || activeProfile.name,
      clientBodyWeightKg
    );

    const triadCompound =
      m + b + nameAnalysis.totalChaldeanCompound + advMobile.mobileCompound;
    const triadSingle =
      ((m + b + nameAnalysis.chaldeanSingle + advMobile.mobileTotal - 1) % 9) + 1;
    const triadPlanet = PLANETARY_PROFILES[triadSingle] || PLANETARY_PROFILES[1];
    const relMulankMobile = getPlanetaryRelationship(m, advMobile.mobileTotal);
    const relBhagyankMobile = getPlanetaryRelationship(b, advMobile.mobileTotal);
    const relNameMobile = getPlanetaryRelationship(
      nameAnalysis.chaldeanSingle,
      advMobile.mobileTotal
    );
    const relMulankName = getPlanetaryRelationship(m, nameAnalysis.chaldeanSingle);
    const nameMobileBonus =
      relNameMobile === 'friendly' ? 20 : relNameMobile === 'neutral' ? 14 : 7;
    const combinedTriadScore = Math.min(
      99,
      Math.max(
        38,
        Math.round(
          nameAnalysis.harmonyScore * 0.35 +
            mobileAnalysis.overallScore * 0.45 +
            nameMobileBonus
        )
      )
    );
    const combinedCareerProfile = calculateCareerAndAuraProfile(
      activeProfile.name,
      m,
      b,
      triadSingle
    );

    const vehicleValidation = validateNumericEntity(
      `DL01AB${m}${b}${PLANETARY_PROFILES[m]?.friendlyNumbers[0] || m}${PLANETARY_PROFILES[b]?.friendlyNumbers[0] || b}`,
      'Vehicle',
      m,
      b
    );
    const flatValidation = validateNumericEntity(
      `${PLANETARY_PROFILES[m]?.friendlyNumbers[0] || m}0${b}`,
      'House',
      m,
      b
    );
    const businessValidation = validateNumericEntity(
      activeProfile.name,
      'Account',
      m,
      b
    );
    const mobileValidation = validateNumericEntity(
      activeProfile.mobile || '9876543210',
      'Mobile',
      m,
      b
    );

    const todayIso = new Date().toISOString();
    const reportYear = new Date(todayIso).getFullYear();
    const festivals = getPersonalizedIndianFestivals(
      activeProfile.name,
      m,
      b,
      nameAnalysis.chaldeanSingle,
      astro.rashi,
      reportYear >= 2026 && reportYear <= 2030 ? reportYear : 2026,
      todayIso,
      false
    );
    const islamicReport = calculateIslamicVedicReport({
      id: activeProfile.id,
      name: activeProfile.name,
      dob: activeProfile.dob,
      tob: activeProfile.tob,
      pob: activeProfile.pob,
      lat: activeProfile.lat,
      lng: activeProfile.lng,
      mobile: activeProfile.mobile,
    });
    const bestEvents12M = getBestUpcomingEventsNext12Months(
      {
        id: activeProfile.id,
        name: activeProfile.name,
        dob: activeProfile.dob,
        tob: activeProfile.tob,
        pob: activeProfile.pob,
        lat: activeProfile.lat,
        lng: activeProfile.lng,
        mobile: activeProfile.mobile,
      },
      todayIso
    );
    const { groom: groomProfile, bride: brideProfile } = resolveGroomAndBrideProfiles(activeProfile);
    const partnerMilan = calculateCompatibility(groomProfile, brideProfile);
    const groomNameAnalysis = analyzeName(
      groomProfile.name,
      partnerMilan.p1Mulank,
      partnerMilan.p1Bhagyank
    );
    const brideNameAnalysis = analyzeName(
      brideProfile.name,
      partnerMilan.p2Mulank,
      partnerMilan.p2Bhagyank
    );
    const partnerRatnaRec = calculatePartnerMilanRatnaRecommendations(
      groomProfile,
      brideProfile,
      partnerMilan
    );
    const lunar12Months = generate12MonthLunarAndAstroForecast(
      todayIso,
      astro.rashi,
      astro.nakshatra,
      m,
      b
    );
    const yogaPlan = calculateYogaPranayamaPlan({
      id: activeProfile.id,
      name: activeProfile.name,
      dob: activeProfile.dob,
      tob: activeProfile.tob || '09:30',
      pob: activeProfile.pob || 'New Delhi, India',
      lat: activeProfile.lat ?? 28.6139,
      lng: activeProfile.lng ?? 77.209,
      gender: activeProfile.gender,
      mobile: activeProfile.mobile || '9876543210',
      healthConcerns: activeProfile.healthConcerns || [],
    });
    const parivarSavedMembers = ((activeProfile.parivarMembers || []) as ParivarMemberRecord[])
      .filter((fm) => fm && fm.isSaved && fm.name?.trim() && fm.dob?.trim())
      .slice(0, 5);
    const parivarReport = calculateParivarMilanReport(
      {
        name: activeProfile.name,
        dob: activeProfile.dob,
        tob: activeProfile.tob || '09:30',
        pob: activeProfile.pob || 'New Delhi, India',
        lat: activeProfile.lat ?? 28.6139,
        lng: activeProfile.lng ?? 77.209,
      },
      parivarSavedMembers
    );
    return {
      m,
      b,
      nameAnalysis,
      nameSuggestions,
      topPerfectChoice,
      mobileAnalysis,
      advMobile,
      panchang,
      loShu,
      astro,
      career,
      gemRecommend,
      nameAndGrowthRatna,
      triadCompound,
      triadSingle,
      triadPlanet,
      relMulankMobile,
      relBhagyankMobile,
      relNameMobile,
      relMulankName,
      combinedTriadScore,
      combinedCareerProfile,
      vehicleValidation,
      flatValidation,
      businessValidation,
      mobileValidation,
      festivals,
      islamicReport,
      bestEvents12M,
      groomProfile,
      brideProfile,
      groomNameAnalysis,
      brideNameAnalysis,
      partnerMilan,
      partnerRatnaRec,
      lunar12Months,
      yogaPlan,
      parivarReport,
    };
  }, [activeProfile]);

  if (!currentAccount) {
    return <>{children}</>;
  }

  const {
    isHealerReport,
    healerAccount: healerAccountForBranding,
    brandLogo,
    brandTitle,
    healerDisplayName,
    healerDisplayMobile,
    healerDisplayEmail,
    healerDisplayAddress,
    healerInstagram,
    healerFacebook,
    healerYoutube,
    healerWebsite,
    watermarkTagline,
  } = resolveReportHealerAttribution(activeProfile, accounts, currentAccount);
  const isAdmin = currentAccount.role === 'admin';

  const latestBroadcast = broadcasts.find(
    (b) =>
      b.id !== dismissedBroadcastId &&
      (b.targetAudience === 'all' || b.targetAudience === currentAccount.role)
  );

  const modulePageCounts = useMemo<Record<keyof ReportSectionSelection, number>>(() => {
    const parivarMembers = multiSectionReportData?.parivarReport?.memberResults || [];
    const parivarPages =
      1 +
      parivarMembers.reduce((sum, res) => {
        const needingHarmony = res.nineChakraDiagnostics.filter(
          (ch) => ch.status !== 'Harmonious'
        ).length;
        const chakraPages = needingHarmony > 0 ? Math.ceil(needingHarmony / 2) : 0;
        return sum + 1 + chakraPages;
      }, 0);

    const missingCount = multiSectionReportData?.advMobile?.missingNumberRemedies?.length || 2;
    const missingPages = Math.max(1, Math.ceil(missingCount / 2));

    return {
      nameAndCareer: 13,
      advanceMobileAudit: 9 + missingPages,
      forecast12Months: 6,
      auditedCalendar12Months: 3,
      transitsAndMoon12Months: 4,
      dailyMantras: 2,
      yogaAndPranayama: 3,
      partnerMilanChakras: 11,
      parivarMilan: parivarPages,
      festivals12Months: 5,
      islamicVedicRemedies: 4,
    };
  }, [multiSectionReportData]);
  const fmtPg = (n: number) => `${n} ${n === 1 ? 'Page' : 'Pages'}`;

  const MODULE_OPTIONS: {
    key: keyof ReportSectionSelection;
    label: string;
    shortLabel: string;
    pageCount: number;
    sub: string;
  }[] = [
    {
      key: 'nameAndCareer',
      label: tr(`1. Name, Career, Ratna & Validator (${fmtPg(modulePageCounts.nameAndCareer)})`),
      shortLabel: tr('Name, Career & Ratna'),
      pageCount: modulePageCounts.nameAndCareer,
      sub: tr('Birth Chart, Lo-Shu 8 Planes, Name Spellings, All Career Sectors, 5-Pillar Ratna & Universal Validator'),
    },
    {
      key: 'advanceMobileAudit',
      label: tr(`2. Advance Mobile, Triad, 3×3 Grid & Dasha (${fmtPg(modulePageCounts.advanceMobileAudit)})`),
      shortLabel: tr('Mobile, Grid & Dasha'),
      pageCount: modulePageCounts.advanceMobileAudit,
      sub: tr('All 9 Pairs, Combined Name+DOB+Mobile Triad, Virtual SIMs, 3×3 Grid, Present/Missing Remedies & 10-Cycle Dasha'),
    },
    {
      key: 'forecast12Months',
      label: tr(`3. 12M Monthly & 7-Day Weekly Forecast (${fmtPg(modulePageCounts.forecast12Months)})`),
      shortLabel: tr('12M & 7-Day Forecast'),
      pageCount: modulePageCounts.forecast12Months,
      sub: tr(`Per-Day Career/Love/Vitality Chants & 12-Month Summary (${reportDateRange.startFormatted} – ${reportDateRange.endFormatted})`),
    },
    {
      key: 'auditedCalendar12Months',
      label: tr(`4. Best Upcoming Muhurat Timings (${fmtPg(modulePageCounts.auditedCalendar12Months)})`),
      shortLabel: tr('12M Best Muhurats'),
      pageCount: modulePageCounts.auditedCalendar12Months,
      sub: tr('All 12 Life Events with Nakshatra Yoga, Rahu Kaal, Choghadiya, Backup Dates & Mantras'),
    },
    {
      key: 'transitsAndMoon12Months',
      label: tr(`5. Planetary Transits & 12M Moon Phases (${fmtPg(modulePageCounts.transitsAndMoon12Months)})`),
      shortLabel: tr('12M Transits & Moon'),
      pageCount: modulePageCounts.transitsAndMoon12Months,
      sub: tr('All 5 Gochar Transits & 12M Purnima/Amavasya/Ekadashi Table with Parallel Remedies'),
    },
    {
      key: 'dailyMantras',
      label: tr(`6. Daily Vedic Mantras & Navagraha (${fmtPg(modulePageCounts.dailyMantras)})`),
      shortLabel: tr('Vedic Mantras'),
      pageCount: modulePageCounts.dailyMantras,
      sub: tr('All 4 Daily Time-Phase Mantras (Mala, Mudra, Meaning) & 9-Planet Navagraha Table'),
    },
    {
      key: 'yogaAndPranayama',
      label: tr(`7. Vedic Yoga, Pranayama & 7-Day Planner (${fmtPg(modulePageCounts.yogaAndPranayama)})`),
      shortLabel: tr('Yoga & Pranayama'),
      pageCount: modulePageCounts.yogaAndPranayama,
      sub: tr('Daily Vedic Asanas with Visual Diagrams, Pranayama Breathing, Health Remedies & 7-Day Weekly Planner'),
    },
    {
      key: 'partnerMilanChakras',
      label: tr(`8. Complete Partner Milan & 9-Chakras (Opt-In • ${fmtPg(modulePageCounts.partnerMilanChakras)})`),
      shortLabel: tr('Partner Milan (Opt-In)'),
      pageCount: modulePageCounts.partnerMilanChakras,
      sub: tr('Groom/Bride Natal Table, 8-Koota Ashtakoot Chart & All 9 Chakras Complete Diagnostics/Remedies'),
    },
    {
      key: 'festivals12Months',
      label: tr(`9. Next 12M All-India Festivals (${fmtPg(modulePageCounts.festivals12Months)})`),
      shortLabel: tr('12M Festivals'),
      pageCount: modulePageCounts.festivals12Months,
      sub: tr('All 16 Festivals with Score %, 4 Puja Windows (Siddha/Punya/Bhadra/Varjya), Diya & Aura Remedies'),
    },
    {
      key: 'islamicVedicRemedies',
      label: tr(`10. Islamic-Vedic Remedies (${fmtPg(modulePageCounts.islamicVedicRemedies)})`),
      shortLabel: tr('Islamic Remedies'),
      pageCount: modulePageCounts.islamicVedicRemedies,
      sub: tr('3 Personal Asma-ul-Husna Cards, All 5 Quranic Surahs, 7-Day Schedule & 1-to-9 Adad Reference Table'),
    },
    {
      key: 'parivarMilan',
      label: tr(`11. Parivar Milan & 9-Chakra Family Report (Opt-In • ${fmtPg(modulePageCounts.parivarMilan ?? 0)})`),
      shortLabel: tr('Parivar Milan (Opt-In)'),
      pageCount: modulePageCounts.parivarMilan ?? 0,
      sub: tr('Conclusive Harmony Graph, 9-Chakra Family Diagnostics, Vedic Astrology & Gemstone/Rudraksha Remedies'),
    },
  ];

  const toggleSectionCheckbox = (key: keyof ReportSectionSelection) => {
    const nextVal = !selectedSections[key];
    setSelectedSections((prev) => ({ ...prev, [key]: nextVal }));
    if (key === 'partnerMilanChakras' && activeProfile) {
      void adminUpdateProfile({ ...activeProfile, includePartnerMilan: nextVal });
    }
    if (key === 'parivarMilan' && activeProfile) {
      void adminUpdateProfile({ ...activeProfile, includeParivarMilan: nextVal });
    }
  };

  const handleSelectAllModules = () => {
    setSelectedSections({
      ...DEFAULT_REPORT_SECTIONS,
      partnerMilanChakras: true,
      parivarMilan: true,
    });
    if (activeProfile) {
      void adminUpdateProfile({
        ...activeProfile,
        includePartnerMilan: true,
        includeParivarMilan: true,
      });
    }
  };

  const handleSelectCoreFour = () => {
    setSelectedSections({
      nameAndCareer: true,
      advanceMobileAudit: true,
      forecast12Months: true,
      auditedCalendar12Months: true,
      transitsAndMoon12Months: true,
      dailyMantras: false,
      yogaAndPranayama: true,
      partnerMilanChakras: false,
      parivarMilan: false,
      festivals12Months: false,
      islamicVedicRemedies: false,
    });
  };

  const getSelectedSectionLabels = (excludeIslamicLabel = false) => {
    const labels: string[] = [];
    if (selectedSections.nameAndCareer) labels.push(tr('Detailed Name & Career Harmony'));
    if (selectedSections.advanceMobileAudit) labels.push(tr('Advance Mobile Audit & Vedic Grid'));
    if (selectedSections.forecast12Months) labels.push(tr('12-Month & 7-Day Weekly Forecast'));
    if (selectedSections.auditedCalendar12Months) labels.push(tr('12-Month Best Upcoming Muhurat Calendar'));
    if (selectedSections.transitsAndMoon12Months) labels.push(tr('Planetary Transits & Moon Phases'));
    if (selectedSections.dailyMantras) labels.push(tr('Daily Vedic Mantras'));
    if (selectedSections.yogaAndPranayama) labels.push(tr('Vedic Yoga, Pranayama & 7-Day Planner'));
    if (selectedSections.partnerMilanChakras) labels.push(tr('Complete Partner Milan & 9-Chakras'));
    if (selectedSections.parivarMilan) labels.push(tr('Complete Parivar Milan & 9-Chakra Family Report'));
    if (selectedSections.festivals12Months) labels.push(tr('All-India 12-Month Festivals'));
    if (selectedSections.islamicVedicRemedies && !excludeIslamicLabel) {
      labels.push(tr('Islamic-Vedic Remedies'));
    }
    return labels;
  };

  const selectedCount = getSelectedSectionLabels(false).length;

  const handleOpenPrintPreview = () => {
    setIsPrintPreviewOpen(true);
  };

  useEffect(() => {
    const onOpenPrintPreview = () => {
      setIsPrintPreviewOpen(true);
    };
    window.addEventListener('tathastu:open-print-preview', onOpenPrintPreview);
    return () => {
      window.removeEventListener('tathastu:open-print-preview', onOpenPrintPreview);
    };
  }, []);

  const persistSignedPdfUrlToSharedReport = async (signedUrl: string | null | undefined) => {
    if (!signedUrl || !activeProfile?.id || !auth.currentUser) return;
    try {
      await firestoreSetDoc(
        firestoreDoc(db, 'tathastu_shared_reports', activeProfile.id),
        {
          id: activeProfile.id,
          profileId: activeProfile.id,
          ownerUid: auth.currentUser.uid,
          name: activeProfile.name,
          clientName: activeProfile.name,
          dob: activeProfile.dob,
          tob: activeProfile.tob || '12:00',
          pob: activeProfile.pob || 'New Delhi, India',
          mobile: activeProfile.mobile || '',
          signedPdfUrl: signedUrl.slice(0, 2040),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `tathastu_shared_reports/${activeProfile.id}`);
      } catch {
        // Non-blocking sync
      }
    }
  };

  const generateExactPreviewPdfBlob = async (
    mode: 'download' | 'blob'
  ): Promise<{ blob: Blob; fileName: string; signedUrl?: string | null }> => {
    if (!activeProfile) {
      throw new Error('No active profile selected.');
    }

    const safeName = (activeProfile.name || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `TATHASTU_${safeName}_Vedic_Report.pdf`;

    const pdfCacheKey = [
      'crisp-hd-v4-neural-i18n',
      activeProfile.id,
      activeProfile.name,
      activeProfile.dob,
      activeProfile.tob,
      activeProfile.pob,
      activeProfile.mobile,
      brandTitle,
      healerDisplayName,
      healerDisplayMobile,
      healerDisplayEmail,
      brandLogo.slice(0, 64),
      reportOrientation,
      language,
      totalPageCount,
      includeActiveTabInPrint ? '1' : '0',
      JSON.stringify(selectedSections),
      aiReportSummary ? 'ai1' : 'ai0',
    ].join('|');

    // Instant cached hit (< 30ms) when re-downloading or sharing the exact same unchanged report
    if (lastGeneratedPdfCacheRef.current?.cacheKey === pdfCacheKey) {
      const { blob: cachedBlob, fileName: cachedFileName } = lastGeneratedPdfCacheRef.current;
      if (mode === 'download') {
        triggerCrossPlatformPdfBlobDownload(cachedBlob, cachedFileName);
        return { blob: cachedBlob, fileName: cachedFileName, signedUrl: null };
      }
      let signedUrl: string | null = null;
      try {
        signedUrl = await uploadReportPdfAndGetSignedUrl(activeProfile.id, cachedFileName, cachedBlob);
      } catch {
        signedUrl = null;
      }
      return { blob: cachedBlob, fileName: cachedFileName, signedUrl };
    }

    const setProgressLabel = (text: string) => {
      if (pdfProgressLabelRef.current) {
        pdfProgressLabelRef.current.textContent = text;
      }
    };

    try {
      setIsGeneratingPdf(true);
      setProgressLabel(`PDF 0/${totalPageCount}`);

      // Reuse already-mounted Print Preview sheets directly (ZERO duplicate 90-page DOM mount!)
      // Only mount the off-screen capture container when downloading outside Print Preview.
      const existingPreviewContainer =
        isPrintPreviewOpen &&
        previewViewportRef.current &&
        previewViewportRef.current.querySelectorAll('.a4-sheet-page').length > 0
          ? previewViewportRef.current
          : null;

      let container: HTMLElement | null = existingPreviewContainer;
      if (!container) {
        setNeedsOffscreenPdfCapture(true);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        container = pdfCaptureContainerRef.current;
      }

      if (language !== 'en' && language !== 'en-hi' && container) {
        setProgressLabel('Translating Report...');
        await ensureDomElementTranslated(container, language, (doneBatches, totalBatches) => {
          setProgressLabel(`Translating ${doneBatches}/${totalBatches}`);
        });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }

      await ensureRegionalFontLoaded(language);
      if (typeof document !== 'undefined' && document.fonts?.status !== 'loaded' && document.fonts?.ready) {
        await document.fonts.ready;
      }

      const pageNodes = container
        ? (Array.from(container.querySelectorAll('.a4-sheet-page')) as HTMLElement[])
        : [];

      if (pageNodes.length === 0) {
        throw new Error('No A4 preview sheets found for WYSIWYG capture.');
      }

      // Start font CSS promise in parallel with image pre-compression (embeds active Indian regional font!)
      const fontCssPromise = getHandwrittenPdfFontEmbedCSS(language);

      const imgs = Array.from(container!.querySelectorAll('img'));
      const uniqueAssetTargets = new Map<string, number>();
      const PDF_ASSET_QUALITY = 0.92;
      imgs.forEach((img) => {
        const src = img.currentSrc || img.getAttribute('src') || '';
        if (!src || src.startsWith('data:')) return;
        const rectW = img.clientWidth || img.width || 240;
        const desiredMaxDim = rectW <= 90 ? 512 : rectW <= 220 ? 720 : 1280;
        const prev = uniqueAssetTargets.get(src) || 0;
        if (desiredMaxDim > prev) uniqueAssetTargets.set(src, desiredMaxDim);
      });

      const resolvedAssetMap = new Map<string, string>();
      await Promise.all(
        Array.from(uniqueAssetTargets.entries()).map(async ([url, maxDim]) => {
          const dataUrl = await getCompactAssetDataUrl(url, maxDim, PDF_ASSET_QUALITY);
          if (dataUrl) resolvedAssetMap.set(url, dataUrl);
        })
      );

      const originalImgSrcs: Array<{ img: HTMLImageElement; src: string }> = [];
      imgs.forEach((img) => {
        const rawSrc = img.getAttribute('src') || '';
        const resolvedSrc = img.currentSrc || rawSrc;
        const cachedDataUrl =
          resolvedAssetMap.get(resolvedSrc) || resolvedAssetMap.get(rawSrc);
        if (cachedDataUrl && rawSrc !== cachedDataUrl) {
          originalImgSrcs.push({ img, src: rawSrc });
          img.src = cachedDataUrl;
        }
      });

      if (originalImgSrcs.length > 0) {
        await Promise.all(
          originalImgSrcs.map(({ img }) =>
            typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve()
          )
        );
        await new Promise((r) => requestAnimationFrame(r));
      }

      const embeddedHandwrittenFontCss = await fontCssPromise;

      const pdfOrientation = isLandscapeReport ? 'landscape' : 'portrait';
      const pdf = new jsPDF({
        orientation: pdfOrientation,
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const A4_W_MM = isLandscapeReport ? 297 : 210;
      const A4_H_MM = isLandscapeReport ? 210 : 297;
      const targetSheetW = isLandscapeReport ? 1123 : 794;
      const targetSheetH = isLandscapeReport ? 794 : 1123;

      const aspectRatio = targetSheetH / targetSheetW;
      const a4Ratio = A4_H_MM / A4_W_MM;
      let drawW = A4_W_MM;
      let drawH = A4_W_MM * aspectRatio;
      let drawX = 0;
      let drawY = 0;

      if (aspectRatio > a4Ratio) {
        drawH = A4_H_MM;
        drawW = A4_H_MM / aspectRatio;
        drawX = (A4_W_MM - drawW) / 2;
      } else {
        drawY = (A4_H_MM - drawH) / 2;
      }

      // True Native Print-Grade HiDPI capture (3.0x = ~288 DPI desktop / 2.4x = ~230 DPI mobile)
      // with chroma-safe 0.96/0.94 JPEG quality and zero secondary jsPDF image recompression
      const totalPages = pageNodes.length;
      const capturePixelRatio = isMobileViewport ? 2.4 : 3.0;
      const jpegQuality = isMobileViewport ? 0.94 : 0.96;
      const CONCURRENCY = isMobileViewport ? 2 : 4;

      const pendingBuffers: Array<Uint8Array | null> = new Array(totalPages).fill(null);
      let nextCaptureIdx = 0;
      let nextWriteIdx = 0;
      let completedPages = 0;

      const flushReadyPagesToPdf = () => {
        while (nextWriteIdx < totalPages && pendingBuffers[nextWriteIdx] !== null) {
          const jpegBytes = pendingBuffers[nextWriteIdx]!;
          pendingBuffers[nextWriteIdx] = null; // Free memory immediately
          if (nextWriteIdx > 0) {
            pdf.addPage('a4', pdfOrientation);
          }
          pdf.setFillColor(6, 9, 22);
          pdf.rect(0, 0, A4_W_MM, A4_H_MM, 'F');
          pdf.addImage(jpegBytes, 'JPEG', drawX, drawY, drawW, drawH, undefined, 'NONE');
          nextWriteIdx += 1;
        }
      };

      const runWorker = async () => {
        while (true) {
          const idx = nextCaptureIdx++;
          if (idx >= totalPages) return;
          const sheetEl = pageNodes[idx];
          const canvas = await renderSheetToCrispHiDpiCanvas(sheetEl, {
            targetSheetW,
            targetSheetH,
            pixelRatio: capturePixelRatio,
            fontEmbedCSS: embeddedHandwrittenFontCss,
          });
          const jpegBytes = await canvasToJpegUint8Array(canvas, jpegQuality);
          canvas.width = 0;
          canvas.height = 0;

          pendingBuffers[idx] = jpegBytes;
          flushReadyPagesToPdf();

          completedPages += 1;
          setProgressLabel(`PDF ${completedPages}/${totalPages}`);
        }
      };

      try {
        const workerCount = Math.min(CONCURRENCY, totalPages);
        await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
        flushReadyPagesToPdf();
      } finally {
        originalImgSrcs.forEach(({ img, src }) => {
          img.src = src;
        });
      }

      const blob = pdf.output('blob');
      lastGeneratedPdfCacheRef.current = { cacheKey: pdfCacheKey, blob, fileName };

      if (mode === 'download') {
        // Trigger local file download immediately without blocking on cloud upload
        triggerCrossPlatformPdfBlobDownload(blob, fileName);
        void uploadReportPdfAndGetSignedUrl(activeProfile.id, fileName, blob)
          .then((bgUrl) => {
            if (bgUrl) void persistSignedPdfUrlToSharedReport(bgUrl);
          })
          .catch(() => {});
        return { blob, fileName, signedUrl: null };
      }

      let signedUrl: string | null = null;
      try {
        signedUrl = await uploadReportPdfAndGetSignedUrl(activeProfile.id, fileName, blob);
      } catch {
        signedUrl = null;
      }

      return { blob, fileName, signedUrl };
    } catch {
      // Seamless vector PDF fallback if browser DOM capture encounters a restriction
      return await generateAndExport18PagePdf(
        {
          activeProfile,
          healerAccount: healerAccountForBranding,
          isHealerReport,
          brandTitle,
          healerDisplayName,
          healerDisplayMobile,
          healerDisplayEmail,
          healerDisplayAddress,
          healerInstagram,
          healerFacebook,
          healerYoutube,
          healerWebsite,
          startFormatted: reportDateRange.startFormatted,
          endFormatted: reportDateRange.endFormatted,
          twelveMonths: reportDateRange.twelveMonths,
          qrCodeDataUrl: reportQrDataUrl,
          qrCodeDirectUrl: reportQrDirectUrl,
          watermarkOpacityPercent: watermarkSettings.opacityPercent,
          watermarkEnabled: watermarkSettings.enabled,
          selectedSections,
          language,
          aiReportSummary: aiReportSummary || undefined,
        },
        mode
      );
    } finally {
      setNeedsOffscreenPdfCapture(false);
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadPdfDirectly = async () => {
    if (!canCurrentAccountDownloadOrShare()) {
      triggerAdminRestrictionPopup('Download PDF Report');
      return;
    }
    if (!activeProfile || isGeneratingPdf) return;

    const { signedUrl } = await generateExactPreviewPdfBlob('download');

    if (signedUrl) {
      void persistSignedPdfUrlToSharedReport(signedUrl);
    }

    setShareToast(
      `Exact A4 Report PDF (${activeProfile.name}) matching Print Preview downloaded!`
    );
    setTimeout(() => setShareToast(null), 4500);
  };

  // Automatically trigger PDF download when opened via Direct Download Link or QR Code (?autoDownloadPdf=1)
  useEffect(() => {
    if (!activeProfile || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autoDownloadPdf') === '1') {
      params.delete('autoDownloadPdf');
      const nextQuery = params.toString();
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}`
      );
      const timer = setTimeout(() => {
        void handleDownloadPdfDirectly();
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [activeProfile?.id]);

  const handleCopyDirectDownloadLink = async () => {
    if (!activeProfile || !reportDirectDownloadLink || isGeneratingPdf) return;
    let finalLinkToCopy = reportDirectDownloadLink;
    try {
      const { signedUrl } = await generateExactPreviewPdfBlob('blob');
      if (signedUrl && signedUrl.startsWith('https://firebasestorage.googleapis.com/')) {
        finalLinkToCopy = signedUrl;
        void persistSignedPdfUrlToSharedReport(signedUrl);
      }
    } catch {
      // Fallback to reportDirectDownloadLink
    }
    navigator.clipboard.writeText(finalLinkToCopy);
    setShareToast(
      `Signed Direct PDF Download Link for ${activeProfile.name} copied! Open on any Android/iOS browser to download without 403 error.`
    );
    setTimeout(() => setShareToast(null), 4000);
  };

  const handleWhatsAppReportLinkOnly = async () => {
    if (!canCurrentAccountDownloadOrShare()) {
      triggerAdminRestrictionPopup('WhatsApp Report Download Link');
      return;
    }
    if (!activeProfile || !reportDirectDownloadLink || isGeneratingPdf) return;
    let signedDirectPdfUrl: string | null = null;
    try {
      const { blob, fileName, signedUrl } = await generateExactPreviewPdfBlob('download');
      if (signedUrl) {
        signedDirectPdfUrl = signedUrl;
        void persistSignedPdfUrlToSharedReport(signedUrl);
      }
      const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        try {
          const localizedShareTitle = await translateMultilineBlockAsync(
            `${brandTitle} — ${activeProfile.name} PDF Report`,
            language
          );
          const localizedShareBody = await translateMultilineBlockAsync(
            `🕉️ ${brandTitle} — Personalized Vedic & Chaldean Numerology PDF Report for ${activeProfile.name} (DOB: ${activeProfile.dob}). Prepared by Healer ${healerDisplayName} (${healerDisplayMobile}).`,
            language
          );
          await navigator.share({
            files: [pdfFile],
            title: localizedShareTitle,
            text: localizedShareBody,
          });
          return;
        } catch {
          // Continue to WhatsApp message dispatch
        }
      }
    } catch {
      // Continue to WhatsApp message dispatch
    }
    const msgLines = [
      `🕉️ *${brandTitle}* — *${TATHASTU_BRAND_NAME} (${TATHASTU_TAGLINE})*`,
      `Namaste *${activeProfile.name}* Ji,`,
      ``,
      `📄 *Your Personalized PDF Report (${activeProfile.name}) has been generated & downloaded to attach directly!*`,
    ];
    if (signedDirectPdfUrl && signedDirectPdfUrl.startsWith('https://firebasestorage.googleapis.com/')) {
      msgLines.push(`📥 *Direct Signed PDF Download Link (Android / iOS):*`, `${signedDirectPdfUrl}`, ``);
    }
    msgLines.push(
      `🌐 *Interactive Cloud Report Portal:*`,
      `${reportDirectDownloadLink}`,
      ``,
      `📅 *Report Validity (Next 12 Months):* ${reportDateRange.startFormatted} to ${reportDateRange.endFormatted}`,
      `Prepared By Healer: *${healerDisplayName}* (📞 ${healerDisplayMobile})`
    );
    await dispatchWhatsAppMessage(activeProfile.mobile, msgLines.join('\n'));
  };

  const handlePrintPdfReport = async () => {
    if (!canCurrentAccountDownloadOrShare()) {
      triggerAdminRestrictionPopup('Print PDF Report');
      return;
    }
    if (!activeProfile) return;

    if (language !== 'en' && language !== 'en-hi') {
      const targetRoot = previewViewportRef.current || document.body;
      await ensureDomElementTranslated(targetRoot, language);
      await ensureRegionalFontLoaded(language);
    }

    setTimeout(() => {
      try {
        window.print();
      } catch {
        // Fallback
      }
    }, 80);
  };

  const handleShareReport = async () => {
    if (!canCurrentAccountDownloadOrShare()) {
      triggerAdminRestrictionPopup('Share Report');
      return;
    }
    if (!activeProfile) return;
    const chosen = getSelectedSectionLabels(true).join(', ');
    const rawShareText = `🕉️ ${TATHASTU_BRAND_NAME} (${TATHASTU_TAGLINE}) — Personalized Vedic & Chaldean Numerology Report for ${activeProfile.name} (DOB: ${activeProfile.dob})\nIncluded Sections: ${chosen}\nValidity: ${reportDateRange.startFormatted} to ${reportDateRange.endFormatted}\nHealer: ${healerDisplayName} (${healerDisplayMobile}) • IG: ${healerInstagram}`;
    const shareText = await translateMultilineBlockAsync(rawShareText, language);

    try {
      const { blob, fileName } = await generateExactPreviewPdfBlob('blob');
      const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        const localizedTitle = await translateMultilineBlockAsync(
          `${brandTitle} — ${activeProfile.name} Personalized PDF Report`,
          language
        );
        await navigator.share({
          files: [pdfFile],
          title: localizedTitle,
          text: shareText,
        });
        setShareToast(`PDF Report file (${fileName}) shared directly!`);
        setTimeout(() => setShareToast(null), 3500);
        return;
      }
      // Also trigger cross-platform file download if file sharing isn't supported on this browser
      triggerCrossPlatformPdfBlobDownload(blob, fileName);
    } catch {
      // Fallback to text share
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${brandTitle} — ${activeProfile.name} Personalized Report`,
          text: shareText,
          url: reportQrDirectUrl || window.location.href,
        });
        return;
      } catch {
        // Fallback
      }
    }
    navigator.clipboard.writeText(`${shareText}\nDirect Report Link: ${reportQrDirectUrl}`);
    setShareToast('Personalized PDF Report downloaded & summary copied to clipboard for sharing!');
    setTimeout(() => setShareToast(null), 3500);
  };

  const handleDirectWhatsAppReport = async () => {
    if (!canCurrentAccountDownloadOrShare()) {
      triggerAdminRestrictionPopup('Direct WhatsApp Report');
      return;
    }
    if (!activeProfile || !multiSectionReportData) return;
    const { m, b, nameAnalysis, mobileAnalysis, panchang, bestEvents12M } =
      multiSectionReportData;

    const chosen = getSelectedSectionLabels(true);
    const { reportStatusSummary, auspiciousTimeSummary, deepLinkSection } =
      buildClientStatusAndAuspiciousUpdateBlock(activeProfile);

    const lines: string[] = [
      `🕉️ *${brandTitle}*`,
      `✨ *${TATHASTU_BRAND_NAME} — ${TATHASTU_TAGLINE}*`,
      `*PERSONALIZED VEDIC & CHALDEAN NUMEROLOGY REPORT*`,
      `Client Name: *${activeProfile.name}* (DOB: ${activeProfile.dob})`,
      `Report Period (Next 12 Months): *${reportDateRange.startFormatted} to ${reportDateRange.endFormatted}*`,
      `Included Modules: ${chosen.join(' | ')}`,
      ``,
      ...reportStatusSummary,
      ``,
      ...auspiciousTimeSummary,
      ``,
    ];

    if (selectedSections.nameAndCareer) {
      lines.push(
        `🔥 *1. NAME & CAREER HARMONY:*`,
        `• Mulank: ${m} (${PLANETARY_PROFILES[m]?.planet}) | Bhagyank: ${b} (${PLANETARY_PROFILES[b]?.planet})`,
        `• Current Name Compound: ${nameAnalysis.totalChaldeanCompound} ➔ ${nameAnalysis.chaldeanSingle} (${nameAnalysis.harmonyScore}% Harmony)`,
        ``
      );
    }

    if (selectedSections.advanceMobileAudit) {
      lines.push(
        `📱 *2. ADVANCE MOBILE AUDIT (${activeProfile.mobile}):*`,
        `• Mobile Compound: ${mobileAnalysis.compoundNumber} ➔ ${mobileAnalysis.singleDigit} (Score: ${mobileAnalysis.overallScore}/100)`,
        `• Verdict: ${mobileAnalysis.verdict}`,
        ``
      );
    }

    if (selectedSections.auditedCalendar12Months && bestEvents12M.events12M[0]) {
      lines.push(
        `📅 *3. BEST UPCOMING MUHURAT (NEXT 12 MONTHS):*`,
        `• ${bestEvents12M.events12M[0].title}: *${bestEvents12M.events12M[0].bestUpcomingDate}* (${bestEvents12M.events12M[0].bestTimeWindow})`,
        ``
      );
    }

    if (selectedSections.dailyMantras) {
      lines.push(
        `🕉️ *4. DAILY VEDIC MANTRA:*`,
        `• "${panchang.todayBeejMantra}"`,
        ``
      );
    }

    if (
      selectedSections.parivarMilan &&
      multiSectionReportData.parivarReport &&
      multiSectionReportData.parivarReport.memberResults.length > 0
    ) {
      const pRep = multiSectionReportData.parivarReport;
      lines.push(
        `👨‍👩‍👧‍👦 *5. PARIVAR MILAN & 9-CHAKRA FAMILY HARMONY:*`,
        `• Overall Parivar Harmony: *${pRep.averageFamilyHarmony}%* (${pRep.familyCollectiveVerdict})`,
        ...pRep.memberResults.map(
          (mr) =>
            `• ${mr.member.name} (${mr.member.relation}): *${mr.overallHarmonyScore}%* | Rashi: ${mr.vedicAstrologyHarmony.bhakootAxisLabel.split(' ')[0]} (${mr.vedicAstrologyHarmony.rashiHarmonyScore}%) | Rudraksha: ${mr.gemstoneAndRudrakshaRemedy.familyUnityRudraksha}`
        ),
        `_${pRep.importantDisclaimer}_`,
        ``
      );
    }

    lines.push(
      ...deepLinkSection,
      ``,
      `Prepared & Energized By Healer: *${healerDisplayName}* (${brandTitle})`,
      `📞 ${healerDisplayMobile} • ✉️ ${healerDisplayEmail}`,
      `📸 IG: ${healerInstagram} • FB: ${healerFacebook} • 🌐 ${healerWebsite}`
    );

    await dispatchWhatsAppMessage(activeProfile.mobile, lines.join('\n'));
  };

  const handleEditOrDeleteAttempt = (actionLabel: 'Edit Profile' | 'Delete Profile') => {
    if (actionLabel === 'Edit Profile') {
      if (onOpenEditProfileModal) {
        onOpenEditProfileModal();
        return;
      }
      onOpenAdminPortal?.();
      return;
    }
    if (!canCurrentAccountEditOrDelete()) {
      triggerAdminRestrictionPopup(actionLabel);
      return;
    }
    if (activeProfile) {
      void adminDeleteProfile(activeProfile.id);
      clearActiveProfile();
    }
    onOpenAdminPortal?.();
  };

  const renderCenteredBrandWatermark = () => {
    if (!watermarkSettings.enabled) return null;
    const opacityValue = Math.max(0.04, Math.min(0.24, watermarkSettings.opacityPercent / 100));
    const emblemSize = watermarkSettings.sizePx;
    const haloSize = emblemSize + 76;

    return (
      <div
        className="a4-center-brand-watermark"
        style={{ opacity: opacityValue }}
        aria-hidden="true"
      >
        <div
          className="relative flex items-center justify-center"
          style={{ width: `${haloSize}px`, height: `${haloSize}px` }}
        >
          {/* Sacred Concentric Mandala & Solar Halo Around TATHASTU Watermark */}
          <svg
            viewBox="0 0 360 360"
            className="absolute inset-0 w-full h-full text-amber-400"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="180" cy="180" r="174" stroke="currentColor" strokeWidth="2" strokeDasharray="8 6" />
            <circle cx="180" cy="180" r="158" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="180" cy="180" r="142" stroke="currentColor" strokeWidth="2.5" />
            {Array.from({ length: 16 }).map((_, idx) => {
              const angle = (idx * Math.PI) / 8;
              const x1 = 180 + Math.cos(angle) * 138;
              const y1 = 180 + Math.sin(angle) * 138;
              const x2 = 180 + Math.cos(angle) * 174;
              const y2 = 180 + Math.sin(angle) * 174;
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
              );
            })}
          </svg>

          <div
            className="relative rounded-full border-4 border-amber-400/90 p-2.5 flex items-center justify-center shadow-2xl bg-slate-950/60"
            style={{ width: `${emblemSize}px`, height: `${emblemSize}px` }}
          >
            <img
              src={TATHASTU_LOGO_PATH}
              alt={TATHASTU_BRAND_NAME}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover"
            />
          </div>
        </div>
        {watermarkSettings.showBrandText && (
          <div className="mt-2 max-w-lg px-4">
            <div className="font-serif text-base sm:text-lg font-black tracking-widest uppercase text-amber-300">
              {TATHASTU_BRAND_NAME}
            </div>
            <div className="text-[11px] font-mono font-bold tracking-wider uppercase text-amber-200 mt-0.5">
              {TATHASTU_TAGLINE}
            </div>
            {brandTitle && brandTitle !== TATHASTU_BRAND_NAME && (
              <div className="text-[10px] font-serif tracking-wider uppercase text-emerald-300 mt-0.5">
                {brandTitle} • {watermarkTagline}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderA4PageSpiritualBackground = () => (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0" aria-hidden="true">
      <img
        src={a4DivineEnergyBg}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-[0.12]"
      />
      <img
        src={spiritualReportBanner}
        alt=""
        className="absolute top-0 left-0 right-0 w-full h-36 object-cover opacity-[0.13]"
      />
      {/* Subtle Corner TATHASTU Brand Watermark Medallions */}
      {[
        'top-16 left-8',
        'top-16 right-8',
        'bottom-20 left-8',
        'bottom-20 right-8',
      ].map((posClass, idx) => (
        <img
          key={idx}
          src={TATHASTU_LOGO_PATH}
          alt=""
          referrerPolicy="no-referrer"
          className={`absolute ${posClass} w-20 h-20 rounded-full object-cover opacity-[0.06] border border-amber-400/40`}
        />
      ))}
      <svg
        viewBox="0 0 800 1120"
        className="absolute inset-0 w-full h-full opacity-[0.10]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="400" cy="560" r="340" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="6 6" />
        <circle cx="400" cy="560" r="280" stroke="#38bdf8" strokeWidth="1" />
        <circle cx="400" cy="560" r="220" stroke="#f59e0b" strokeWidth="1.5" />
        <circle cx="400" cy="560" r="160" stroke="#a855f7" strokeWidth="1" strokeDasharray="4 4" />
        <polygon points="400,240 675,720 125,720" stroke="#f59e0b" strokeWidth="1.1" />
        <polygon points="400,880 675,400 125,400" stroke="#f59e0b" strokeWidth="1.1" />
        <line x1="400" y1="90" x2="400" y2="1030" stroke="#f59e0b" strokeWidth="0.8" strokeDasharray="3 6" />
        {[200, 320, 440, 560, 680, 800, 920].map((cy, idx) => (
          <circle key={idx} cx="400" cy={cy} r="14" stroke="#fbbf24" strokeWidth="1" />
        ))}
      </svg>

      <div className="absolute inset-[3mm] border border-amber-400/35 rounded-lg pointer-events-none" />
      <div className="absolute top-[4.5mm] left-[5.5mm] text-amber-400/60 font-serif text-xs font-bold">
        ॐ
      </div>
      <div className="absolute top-[4.5mm] right-[5.5mm] text-amber-400/60 font-serif text-xs font-bold">
        ॐ
      </div>
      <div className="absolute bottom-[4.5mm] left-[5.5mm] text-amber-400/60 font-serif text-xs font-bold">
        ✦
      </div>
      <div className="absolute bottom-[4.5mm] right-[5.5mm] text-amber-400/60 font-serif text-xs font-bold">
        ✦
      </div>
    </div>
  );

  const renderA4PageTopHeader = (
    pageSubtitle: string,
    sectionHeadImage: string,
    sectionHeadLabel: string,
    isCoverPage = false
  ) => {
    if (!activeProfile || !multiSectionReportData) return null;
    return (
      <div className="a4-page-header a4-no-clip relative z-10 pb-1 mb-1.5 border-b-2 border-amber-500/45">
        <div className="a4-flex-safe text-[8.5px] font-serif text-amber-300/90 px-4 pb-0.5 mb-1 border-b border-amber-500/20 leading-tight">
          <span className="a4-no-clip">॥ श्री गणेशाय नमः • ॐ ऐं ह्रीं क्लीं चामुण्डायै विच्चे ॥</span>
          <span className="font-mono uppercase tracking-wider text-amber-400 font-bold text-center flex-1 a4-no-clip">
            {TATHASTU_APP_NAME} • {TATHASTU_BRAND_NAME} ({TATHASTU_TAGLINE})
          </span>
          <span className="a4-no-clip">॥ तत् त्वम् असि • तथास्तु ॥</span>
        </div>

        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1 pt-0.5">
            <img
              src={brandLogo}
              alt={brandTitle}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover border-2 border-amber-400 shadow-lg shrink-0"
            />
            <div className="min-w-0 flex-1 a4-no-clip">
              <div className="text-[8.5px] font-bold uppercase tracking-wider text-amber-400 leading-tight a4-no-clip">
                {TATHASTU_BRAND_NAME} — {TATHASTU_TAGLINE}
              </div>
              <h2 className="font-serif text-base font-black text-amber-100 tracking-wide leading-tight a4-no-clip">
                {brandTitle}
              </h2>
              <div className="text-[8.8px] text-emerald-300 font-bold leading-tight a4-numeric-wrap">
                Healer Name: {healerDisplayName} • 📞 {healerDisplayMobile} • ✉️ {healerDisplayEmail}
              </div>
            </div>
          </div>

          <div className="a4-header-profile-box -mt-0.5 flex items-center gap-1.5 bg-slate-950/90 border border-amber-500/40 rounded-xl px-2 py-1 min-w-0 max-w-[49%] shrink a4-no-clip">
            <div className="relative shrink-0">
              <img
                src={sectionHeadImage}
                alt={sectionHeadLabel}
                referrerPolicy="no-referrer"
                className="w-12 h-9 rounded-lg object-cover border border-amber-400/60 shadow-md"
              />
            </div>
            <div className="text-right min-w-0 flex-1 a4-no-clip">
              <div className="a4-header-profile-name text-[10.5px] font-black text-amber-100 leading-tight a4-no-clip">{activeProfile.name}</div>
              <div className="text-[8.6px] font-mono text-amber-300 leading-tight a4-numeric-wrap">
                DOB: {activeProfile.dob} • TOB: {formatTime12HourAmPm(activeProfile.tob || '09:30')}
              </div>
              <div className="text-[8.2px] font-mono text-emerald-300 leading-tight a4-numeric-wrap">
                Mulank {multiSectionReportData.m} ({PLANETARY_PROFILES[multiSectionReportData.m]?.planet}) • Bhagyank {multiSectionReportData.b} ({PLANETARY_PROFILES[multiSectionReportData.b]?.planet})
              </div>
              <div className="text-[7.8px] font-mono text-amber-200 font-bold leading-tight a4-no-clip">
                Healer: {healerDisplayName}
              </div>
            </div>
            {reportQrDataUrl && (
              <div className="bg-amber-100 p-0.5 rounded-lg border border-amber-400 shrink-0 text-center">
                <img
                  src={reportQrDataUrl}
                  alt="Scan QR for Mobile PDF Report"
                  className="w-9 h-9 object-contain mx-auto"
                />
                <span className="a4-qr-caption block text-[6px] font-mono font-black text-slate-950 leading-none mt-0.5">
                  SCAN QR PDF
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="a4-header-subtitle mt-1 pt-0.5 border-t border-amber-500/25 text-[11.8px] text-sky-300 font-bold leading-tight text-left w-full a4-no-clip">
          {pageSubtitle}
        </div>

        {isCoverPage && (
          <div className="grid grid-cols-4 gap-2 mt-2 pt-2 border-t border-amber-500/25 text-[9.5px] a4-print-grid-4 a4-grid-safe">
            <div className="bg-slate-950/85 border border-amber-500/30 rounded-lg px-2 py-1 a4-no-clip">
              <span className="text-slate-400 block text-[8.5px] uppercase">Birth Place</span>
              <strong className="text-amber-100 block leading-tight a4-no-clip">{activeProfile.pob || 'New Delhi, India'}</strong>
            </div>
            <div className="bg-slate-950/85 border border-amber-500/30 rounded-lg px-2 py-1 a4-no-clip">
              <span className="text-slate-400 block text-[8.5px] uppercase">Vedic Moon & Sun Sign</span>
              <strong className="text-emerald-300 block leading-tight a4-no-clip">
                {multiSectionReportData.astro.rashi} • {multiSectionReportData.astro.sunSign.split(' ')[0]}
              </strong>
            </div>
            <div className="bg-slate-950/85 border border-amber-500/30 rounded-lg px-2 py-1 a4-no-clip">
              <span className="text-slate-400 block text-[8.5px] uppercase">Spiritual Healer Name</span>
              <strong className="text-amber-200 block leading-tight a4-no-clip">
                {healerDisplayName} ({brandTitle})
              </strong>
            </div>
            <div className="bg-slate-950/85 border border-amber-500/30 rounded-lg px-2 py-1 a4-no-clip">
              <span className="text-slate-400 block text-[8.5px] uppercase">12-Month Validity</span>
              <strong className="text-sky-300 font-mono block leading-tight a4-numeric-wrap">
                {reportDateRange.startFormatted} – {reportDateRange.endFormatted}
              </strong>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderA4PageHealerFooter = (
    pageNumber: number,
    _totalPages?: number,
    isResponsiveScreen = false
  ) => {
    // Strip duplicate mobile/email fragments from address so mobile number is NEVER repeated twice
    const cleanPhoneDigits = (healerDisplayMobile || '').replace(/\D/g, '').slice(-10);
    const cleanEmailLower = (healerDisplayEmail || '').trim().toLowerCase();
    const cleanFooterAddress =
      (healerDisplayAddress || '')
        .split(/[•|]+/)
        .map((part) => part.trim())
        .filter((part) => {
          if (!part) return false;
          const digits = part.replace(/\D/g, '');
          if (cleanPhoneDigits.length === 10 && digits.includes(cleanPhoneDigits)) return false;
          if (cleanEmailLower && part.toLowerCase().includes(cleanEmailLower)) return false;
          return true;
        })
        .join(' • ') || 'TATHASTU — THE DIVINE LIGHT • Vedic, Chaldean & Pranic Energy Healing Center';

    const rawWeb = (healerWebsite || '').trim();
    const cleanFooterWebsite =
      !rawWeb ||
      rawWeb.toUpperCase() === TATHASTU_BRAND_NAME.toUpperCase() ||
      rawWeb.toUpperCase().includes('TATHASTU NUMEROLOGY')
        ? 'www.tathastulight.com'
        : rawWeb;

    const rawInsta = (healerInstagram || '').trim();
    const cleanFooterInstagram =
      !rawInsta ||
      rawInsta.toLowerCase() === '@tathastu_thedivinelight' ||
      rawInsta.toLowerCase() === '@tathastudivinelight'
        ? '@healer_mr_ddeepak.jain'
        : rawInsta;

    return (
      <div
        className={`a4-compact-footer relative z-10 mt-auto border-t-2 border-amber-500/55 bg-slate-950/95 rounded-xl ${
          isResponsiveScreen ? 'px-3.5 py-2.5 md:px-2.5 md:py-1.5' : 'px-2.5 py-1.5'
        }`}
      >
        <div
          className={`grid items-stretch ${
            isResponsiveScreen
              ? 'grid-cols-1 md:grid-cols-[1.65fr_0.65fr_1.1fr] gap-2.5 md:gap-2 text-xs md:text-[8px] leading-snug'
              : 'grid-cols-[1.7fr_0.58fr_1.12fr] gap-2 text-[7.4px] leading-tight'
          }`}
        >
          {/* Left Column: Width-aligned Healer Emblem, Name/Brand, Single Phone + Email Row, Clean Location */}
          <div
            className={`flex items-center gap-2.5 min-w-0 w-full self-stretch ${
              isResponsiveScreen
                ? 'pb-2 border-b border-amber-500/30 md:pb-0 md:border-b-0 md:pr-2.5 md:border-r md:border-amber-500/40'
                : 'pr-2 border-r border-amber-500/40'
            }`}
          >
            <img
              src={brandLogo}
              alt={brandTitle}
              referrerPolicy="no-referrer"
              className={`${
                isResponsiveScreen ? 'w-11 h-11 md:w-8 md:h-8' : 'w-8 h-8'
              } rounded-lg object-cover border border-amber-400 shadow-sm shrink-0`}
            />
            <div className={`min-w-0 flex-1 w-full a4-no-clip ${isResponsiveScreen ? 'space-y-1' : 'space-y-0.5'}`}>
              <div
                className={`font-serif font-black text-amber-100 leading-tight a4-no-clip ${
                  isResponsiveScreen ? 'text-[13px] sm:text-sm md:text-[8.8px]' : 'text-[8.3px]'
                }`}
              >
                Healer: {healerDisplayName} — <span className="text-amber-300">{brandTitle}</span>
              </div>
              <div
                className={`text-slate-200 flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-tight w-full a4-no-clip ${
                  isResponsiveScreen ? 'text-[11px] md:text-[7.5px]' : 'text-[7.1px]'
                }`}
              >
                <span className="inline-flex items-center gap-1 text-emerald-300 font-mono font-bold">
                  <Phone className={`${isResponsiveScreen ? 'w-3 h-3 md:w-2 md:h-2' : 'w-2 h-2'} shrink-0`} />
                  <span>{healerDisplayMobile}</span>
                </span>
                <span className="text-amber-500/60">|</span>
                <span className="inline-flex items-center gap-1 text-amber-200 font-mono a4-no-clip">
                  <Mail className={`${isResponsiveScreen ? 'w-3 h-3 md:w-2 md:h-2' : 'w-2 h-2'} shrink-0`} />
                  <span>{healerDisplayEmail}</span>
                </span>
              </div>
              <div
                className={`text-sky-300 flex items-center gap-1 leading-tight w-full a4-no-clip ${
                  isResponsiveScreen ? 'text-[10.5px] md:text-[7.2px]' : 'text-[6.8px]'
                }`}
              >
                <MapPin className={`${isResponsiveScreen ? 'w-3 h-3 md:w-2 md:h-2' : 'w-2 h-2'} shrink-0`} />
                <span className="a4-no-clip">{cleanFooterAddress}</span>
              </div>
            </div>
          </div>

          {/* Center Column: Strictly Center-Aligned Single Page Number */}
          <div
            className={`flex items-center justify-center text-center self-stretch min-w-0 ${
              isResponsiveScreen
                ? 'flex-row justify-between md:flex-col md:justify-center pb-2 border-b border-amber-500/30 md:pb-0 md:border-b-0 md:px-2 md:border-r md:border-amber-500/40'
                : 'flex-col px-1.5 border-r border-amber-500/40'
            }`}
          >
            <div
              className={`a4-page-num-pill inline-flex items-center justify-center px-2.5 py-[1px] rounded-md bg-amber-500/20 border border-amber-400/65 text-amber-100 font-mono font-black shadow-sm ${
                isResponsiveScreen ? 'text-xs md:text-[9px]' : 'text-[8.5px]'
              }`}
            >
              Page {pageNumber}
            </div>
            <div
              className={`font-serif font-bold tracking-wider uppercase text-amber-300/90 leading-tight a4-no-clip ${
                isResponsiveScreen ? 'text-[10px] md:text-[6.8px] md:mt-0.5' : 'text-[6.4px] mt-0.5'
              }`}
            >
              {TATHASTU_BRAND_NAME}
            </div>
          </div>

          {/* Right Column: Compact Social Handles & Official Website */}
          <div
            className={`flex min-w-0 self-stretch ${
              isResponsiveScreen
                ? 'flex-row flex-wrap md:flex-col md:items-end justify-start md:justify-center gap-1.5 md:gap-0.5 text-[10.5px] md:text-[7px] text-amber-200'
                : 'flex-col items-end justify-center gap-[2px] text-[6.7px] text-amber-200'
            }`}
          >
            <span className={`inline-flex items-center gap-1 bg-pink-950/75 border border-pink-500/40 rounded max-w-full a4-no-clip ${isResponsiveScreen ? 'px-2 py-0.5 md:px-1.5 md:py-[1px]' : 'px-1.5 py-[1px]'}`}>
              <Instagram className={`${isResponsiveScreen ? 'w-3 h-3 md:w-2 md:h-2' : 'w-2 h-2'} text-pink-400 shrink-0`} />
              <span className="font-mono">{cleanFooterInstagram}</span>
            </span>
            <span className={`inline-flex items-center gap-1 bg-blue-950/75 border border-blue-500/40 rounded max-w-full a4-no-clip ${isResponsiveScreen ? 'px-2 py-0.5 md:px-1.5 md:py-[1px]' : 'px-1.5 py-[1px]'}`}>
              <Facebook className={`${isResponsiveScreen ? 'w-3 h-3 md:w-2 md:h-2' : 'w-2 h-2'} text-blue-400 shrink-0`} />
              <span className="font-mono">{healerFacebook}</span>
            </span>
            <span className={`inline-flex items-center gap-1 bg-emerald-950/75 border border-emerald-500/40 rounded max-w-full a4-no-clip ${isResponsiveScreen ? 'px-2 py-0.5 md:px-1.5 md:py-[1px]' : 'px-1.5 py-[1px]'}`}>
              <Globe className={`${isResponsiveScreen ? 'w-3 h-3 md:w-2 md:h-2' : 'w-2 h-2'} text-emerald-400 shrink-0`} />
              <span className="font-mono text-emerald-200 font-semibold">{cleanFooterWebsite}</span>
            </span>
          </div>
        </div>
      </div>
    );
  };

  const buildDiscreteA4Pages = () => {
    if (!activeProfile || !multiSectionReportData) return [];

    const {
      m,
      b,
      nameAnalysis,
      nameSuggestions,
      topPerfectChoice,
      mobileAnalysis,
      advMobile,
      panchang,
      loShu,
      astro,
      career,
      gemRecommend,
      nameAndGrowthRatna,
      triadCompound,
      triadSingle,
      triadPlanet,
      relMulankMobile,
      relBhagyankMobile,
      relNameMobile,
      relMulankName,
      combinedTriadScore,
      combinedCareerProfile,
      vehicleValidation,
      flatValidation,
      businessValidation,
      mobileValidation,
      festivals,
      islamicReport,
      bestEvents12M,
      groomProfile,
      brideProfile,
      groomNameAnalysis,
      brideNameAnalysis,
      partnerMilan,
      partnerRatnaRec,
      lunar12Months,
      yogaPlan,
      parivarReport,
    } = multiSectionReportData;

    const mPlanet = PLANETARY_PROFILES[m] || PLANETARY_PROFILES[1];
    const bPlanet = PLANETARY_PROFILES[b] || PLANETARY_PROFILES[1];
    const nPlanet = PLANETARY_PROFILES[nameAnalysis.chaldeanSingle] || PLANETARY_PROFILES[1];
    const groomMulankPlanet = PLANETARY_PROFILES[partnerMilan.p1Mulank] || PLANETARY_PROFILES[1];
    const groomBhagyankPlanet = PLANETARY_PROFILES[partnerMilan.p1Bhagyank] || PLANETARY_PROFILES[1];
    const brideMulankPlanet = PLANETARY_PROFILES[partnerMilan.p2Mulank] || PLANETARY_PROFILES[2];
    const brideBhagyankPlanet = PLANETARY_PROFILES[partnerMilan.p2Bhagyank] || PLANETARY_PROFILES[6];
    const activeDasha =
      advMobile.dashaTimeline.find((d) => d.isCurrent) || advMobile.dashaTimeline[0];
    const activeDashaPlanet =
      PLANETARY_PROFILES[activeDasha?.dashaNumber || 6] || PLANETARY_PROFILES[6];
    const rashiLordPlanet =
      Object.values(PLANETARY_PROFILES).find((p) =>
        astro.rashiLord.toLowerCase().includes(p.planet.toLowerCase())
      ) || bPlanet;

    const pages: {
      title: string;
      headImg: string;
      headLabel: string;
      isCover?: boolean;
      content: React.ReactNode;
    }[] = [];

    // Live exact page range tracker for every module so Page 1 Index matches actual rendered pages 100%
    const modulePageRangesMap: Partial<
      Record<keyof ReportSectionSelection, { startPage: number; endPage: number; pageCount: number }>
    > = {};
    const trackModuleStart = () => pages.length;
    const trackModuleEnd = (key: keyof ReportSectionSelection, startIdx: number) => {
      const endIdx = pages.length;
      if (endIdx > startIdx) {
        // +3 / +2 offset because Page 1 (Index of Modules) and Page 2 (Executive Personalized Snapshot) are prepended at the end and pages are 1-indexed
        modulePageRangesMap[key] = {
          startPage: startIdx + 3,
          endPage: endIdx + 2,
          pageCount: endIdx - startIdx,
        };
      }
    };

    // Active Module Definitions (used to construct Page 1 Index of Modules with EXACT live page numbers at the end)
    const activeModuleDefinitions: {
      key: keyof ReportSectionSelection;
      title: string;
      chaptersAndScope: string;
      personalizedHighlight: string;
    }[] = [
      {
        key: 'nameAndCareer',
        title: 'Name, Career, 5-Pillar Ratna & Universal Validator',
        chaptersAndScope:
          'Birth Chart, 3×3 Lo-Shu Matrix, 8 Planes, Name Spellings, All Career Sectors, 5-Pillar Ratna, No-Name-Change & Growth Ratna & Validator',
        personalizedHighlight: `Mulank ${m} (${mPlanet.planet}) | Bhagyank ${b} (${bPlanet.planet}) • Top Name: ${topPerfectChoice?.suggestedName || activeProfile.name} • Primary Gem: ${gemRecommend.lifeStone.primaryGem}`,
      },
      {
        key: 'advanceMobileAudit',
        title: 'Advance Mobile Numerology, Dasha & Lo-Shu Matrix',
        chaptersAndScope:
          '10-Digit Mobile Pair Scanner, Missing/Repeated Digits, 120-Yr Vimshottari & 45-Yr Numerology Maha Dasha, Remedies & Virtual SIMs',
        personalizedHighlight: `Mobile: ${activeProfile.mobile || '9876543210'} → Compound ${mobileAnalysis.compoundNumber} / Root #${mobileAnalysis.singleDigit} (${mobileAnalysis.verdict})`,
      },
      {
        key: 'forecast12Months',
        title: `12-Month Vedic & Numerology Monthly Forecast (${reportDateRange.startFormatted} – ${reportDateRange.endFormatted})`,
        chaptersAndScope:
          'Month-by-Month Personal Month Vibrations, Career, Finance, Health, Challenges, Harmony % & Monthly Remedies across 12 Months',
        personalizedHighlight: `12-Month Cycle for Mulank ${m} & Bhagyank ${b} • Peak Growth & Precaution Windows Mapped`,
      },
      {
        key: 'auditedCalendar12Months',
        title: '12-Month Audited Good / Bad / Best Dates Calendar',
        chaptersAndScope:
          'Complete 365-Day Date-by-Date Classification (Siddha Best Dates, Good Dates, Neutral & Precaution/Avoid Dates)',
        personalizedHighlight: `Lucky Days: ${mPlanet.luckyDays.join(', ')} • Event-Specific Muhurat Dates for Business, Property & Travel`,
      },
      {
        key: 'transitsAndMoon12Months',
        title: 'Planetary Transits (Gochar), Hora, Purnima & Amavasya',
        chaptersAndScope:
          'Guru, Shani, Rahu-Ketu & Surya Gochar Impact on Moon Rashi + 24-Hour Planetary Hora Table + 12-Month Purnima/Amavasya',
        personalizedHighlight: `Vedic Moon Rashi: ${astro.rashi} (${astro.nakshatra}) • Lord: ${astro.rashiLord}`,
      },
      {
        key: 'dailyMantras',
        title: '7-Day Planetary Mantras & Sacred Sankalpa Schedule',
        chaptersAndScope:
          'Complete Sunday-to-Saturday Vedic Beej Mantras, Chanting Counts, Mala Selection, Disha & Morning Sankalpa Vidhi',
        personalizedHighlight: `Primary Beej Mantra: "${bPlanet.beejMantra}" (108x Daily) • Deity: ${bPlanet.deity}`,
      },
      {
        key: 'yogaAndPranayama',
        title: 'Personalized Yoga Sadhana, Asanas & Pranayama Protocol',
        chaptersAndScope:
          'Illustrated Step-by-Step 6-Asana Gallery, Therapeutic Pranayama Breathing, Mudras & Daily Holistic Sadhana Routine',
        personalizedHighlight: `Target Focus: ${
          activeProfile.healthConcerns && activeProfile.healthConcerns.length > 0
            ? activeProfile.healthConcerns.join(', ')
            : 'Complete Pranic Vitality & Stress Relief'
        }`,
      },
      {
        key: 'partnerMilanChakras',
        title: 'Partner Milan, 36-Guna Ashtakoot & 9-Chakra Diagnostics',
        chaptersAndScope:
          'Groom & Bride Name/DOB Compatibility Gauge, All 8 Ashtakoot Kootas, All 9 Chakras (#1 Earth Star to #9 Soul Star) & Couple Ratna',
        personalizedHighlight: `${groomProfile.name} & ${brideProfile.name} • Score: ${partnerMilan.totalPoints}/36 Gunas (${partnerMilan.overallPercentage}% — ${partnerMilan.verdict})`,
      },
      {
        key: 'parivarMilan',
        title: 'Parivar Milan (Family Harmony Graph, Vedic & 9-Chakra Diagnostics)',
        chaptersAndScope:
          'Final Conclusive Family Harmony Graph, Per-Member Vedic Astrology Match, Gemstone & Rudraksha Remedies + Chakras Needing Harmony',
        personalizedHighlight:
          parivarReport && parivarReport.memberResults.length > 0
            ? `Family Members Analyzed: ${parivarReport.memberResults.length} • Collective Harmony: ${parivarReport.averageFamilyHarmony}% (${parivarReport.familyCollectiveVerdict})`
            : `Household Parivar Vedic Astrology, 9-Chakra & Gemstone/Rudraksha Harmony Charter`,
      },
      {
        key: 'festivals12Months',
        title: 'All-India Major Festivals Muhurat & Home/Office Vastu Blueprint',
        chaptersAndScope:
          '16 Major Festivals Personalized Siddha Puja Muhurats, Diya & Offerings + Complete Home & Office Vastu Shastra Charter',
        personalizedHighlight: `Personalized Puja Timings, Disha & Vastu Remedies for Mulank ${m} & Bhagyank ${b}`,
      },
      {
        key: 'islamicVedicRemedies',
        title: 'Ilm-ul-Adad (Abjad), Asma-ul-Husna, Quranic Duas & 7-Day Dhikr',
        chaptersAndScope:
          '3 Personalized Asma-ul-Husna Wazifa Cards, 5 Quranic Surah/Dua Remedies, 7-Day Dhikr/Sadaqah & 1–9 Adad Matrix',
        personalizedHighlight: `Abjad Root #${islamicReport.abjadRootNumber} • Primary Tasbih: ${islamicReport.primaryAsmaRemedy.transliteration} (${islamicReport.primaryAsmaRemedy.recommendedDailyCount})`,
      },
    ];

    const selectedModuleEntries = activeModuleDefinitions.filter((mDef) =>
      selectedCount === 0 ? mDef.key === 'nameAndCareer' : Boolean(selectedSections[mDef.key])
    );

    // MODULE 1: Detailed Name Numerology, Career Harmony, Gemstone Recommendation & Universal Validator
    if (selectedSections.nameAndCareer || selectedCount === 0) {
      const modStart_nameAndCareer = trackModuleStart();
      // PAGE 2: Executive Birth Chart, Core Planetary Pillars, Lo-Shu 8 Planes & Name Summary (No Live Panchang in Print)
      pages.push({
        title: 'Page 1: Executive Vedic Birth Chart, Core Planetary Pillars, 8 Lo-Shu Planes & Name Vibration Summary',
        headImg: vedicNameCareerYantra,
        headLabel: 'Sri Yantra & Birth Chart',
        isCover: false,
        content: (
          <div className="space-y-3 text-xs">
            <div className="relative rounded-xl overflow-hidden border border-amber-500/45 min-h-[86px]">
              <img
                src={vedicNameCareerYantra}
                alt="Sacred Sri Yantra & Vedic Astrological Natal Chart"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <div className="relative z-10 bg-gradient-to-r from-slate-950/95 via-slate-950/82 to-slate-950/45 p-3 flex flex-col justify-center gap-0.5">
                <span className="text-[9.5px] font-mono uppercase tracking-widest text-amber-400 font-bold break-words">
                  01 • EXECUTIVE VEDIC, CHALDEAN &amp; PRANIC BLUEPRINT ({activeProfile.gender === 'female' ? 'FEMALE / BRIDE' : 'MALE / GROOM'})
                </span>
                <h3 className="font-serif text-[15px] font-black text-amber-100 break-words leading-snug">
                  Complete Birth Chart, Planetary Pillars &amp; 8 Lo-Shu Planes for {activeProfile.name}
                </h3>
                <p className="text-[10px] text-emerald-300 break-words leading-snug">
                  DOB: {activeProfile.dob} • TOB: {formatTime12HourAmPm(activeProfile.tob || '09:30')} • POB: {activeProfile.pob} ({(activeProfile.lat ?? 28.61).toFixed(2)}°N, {(activeProfile.lng ?? 77.21).toFixed(2)}°E) • Rashi: {astro.rashi} ({astro.rashiLord}) • Nakshatra: {astro.nakshatra} (Pada {astro.pada}, Lord: {astro.nakshatraLord})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 a4-print-grid-3 a4-grid-safe">
              <div className="p-2.5 rounded-xl bg-slate-950/92 border border-amber-500/40 text-[9.6px] space-y-1 a4-no-clip">
                <span className="text-[9px] uppercase tracking-wider text-amber-400 font-bold block">
                  Psychic Number (Mulank {m})
                </span>
                <strong className="text-amber-100 text-[11px] block leading-snug">
                  Ruler: {mPlanet.planet} ({mPlanet.sanskritName}) • Deity: {mPlanet.deity}
                </strong>
                <span className="text-slate-200 block a4-list-wrap leading-snug">
                  Element: {mPlanet.element} • Color: {mPlanet.luckyColor} • Metal: {mPlanet.metal} • Stone: {mPlanet.gemstone}
                </span>
                <span className="text-emerald-300 block a4-numeric-wrap leading-snug">
                  Friendly: {mPlanet.friendlyNumbers.join(', ')} | Neutral: {mPlanet.neutralNumbers.join(', ')} | Enemy: {mPlanet.enemyNumbers.join(', ')}
                </span>
                <span className="text-amber-200 block a4-list-wrap leading-snug">
                  Key Traits: {mPlanet.traits.join(', ')}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/92 border border-emerald-500/40 text-[9.6px] space-y-1 a4-no-clip">
                <span className="text-[9px] uppercase tracking-wider text-emerald-400 font-bold block">
                  Destiny Number (Bhagyank {b})
                </span>
                <strong className="text-emerald-200 text-[11px] block leading-snug">
                  Ruler: {bPlanet.planet} ({bPlanet.sanskritName}) • Deity: {bPlanet.deity}
                </strong>
                <span className="text-slate-200 block a4-list-wrap leading-snug">
                  Element: {bPlanet.element} • Color: {bPlanet.luckyColor} • Metal: {bPlanet.metal} • Stone: {bPlanet.gemstone}
                </span>
                <span className="text-emerald-300 block a4-numeric-wrap leading-snug">
                  Friendly: {bPlanet.friendlyNumbers.join(', ')} | Neutral: {bPlanet.neutralNumbers.join(', ')} | Enemy: {bPlanet.enemyNumbers.join(', ')}
                </span>
                <span className="text-amber-200 block a4-list-wrap leading-snug">
                  Lucky Days: {bPlanet.luckyDays.join(', ')}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/92 border border-sky-500/40 text-[9.6px] space-y-1 a4-no-clip">
                <span className="text-[9px] uppercase tracking-wider text-sky-400 font-bold block">
                  Name Chaldean &amp; Pythagorean + Triad
                </span>
                <strong className="text-sky-200 text-[11px] font-mono block a4-numeric-wrap leading-snug">
                  Chaldean: {nameAnalysis.totalChaldeanCompound}➔{nameAnalysis.chaldeanSingle} ({nameAnalysis.harmonyScore}%)
                </strong>
                <span className="text-slate-200 block a4-numeric-wrap leading-snug">
                  Pythagorean: {nameAnalysis.totalPythagoreanCompound}➔{nameAnalysis.pythagoreanSingle} • Verdict: {nameAnalysis.verdict}
                </span>
                <span className="text-emerald-300 block a4-numeric-wrap leading-snug">
                  Triad (Name+DOB+Mob): {triadCompound}➔{triadSingle} ({triadPlanet.planet} • {combinedTriadScore}%)
                </span>
                <span className="text-amber-200 block a4-no-clip leading-snug">
                  Chakra: {career.primaryChakra} • Aura: {career.auraColor}
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950/95 border border-amber-500/40 a4-no-clip space-y-2">
              <div className="a4-flex-safe border-b border-amber-500/25 pb-1">
                <h4 className="font-serif text-[11px] font-bold text-amber-200 uppercase a4-numeric-wrap">
                  Complete 8 Lo-Shu Planes &amp; Raj Yoga Completion Matrix (Present: {loShu.presentNumbers.join(', ')} | Missing: {loShu.missingNumbers.map((mItem) => mItem.number).join(', ') || 'None'})
                </h4>
                <span className="text-[9.5px] font-mono text-emerald-300 font-bold a4-badge-wrap">
                  Kua Number: {loShu.kuaNumber}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe">
                {loShu.planes.map((pl, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-slate-900/95 border border-amber-500/30 text-[9px] space-y-0.5 a4-no-clip">
                    <div className="a4-flex-safe font-bold text-amber-200">
                      <span className="a4-numeric-wrap">{pl.name} ({pl.numbers.join('-')})</span>
                      <span className={pl.completionPercentage === 100 ? 'text-emerald-300 font-mono a4-badge-wrap' : 'text-amber-400 font-mono a4-badge-wrap'}>
                        {pl.completionPercentage}%
                      </span>
                    </div>
                    <div className="text-slate-200 leading-snug a4-no-clip">
                      <strong className="text-amber-300">{pl.status}:</strong> {pl.interpretation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });

      // PAGE 4 (Merged Code Page 2 + 2B): Letter-by-Letter Chaldean Breakdown, 3-Way Profit/Loss Comparison, Harmonized Name Spellings & 41-Day Protocol on ONE Compact Page
      pages.push({
        title: 'Page 2: Letter-by-Letter Chaldean Breakdown, 3-Way Name Profit/Loss Audit, Harmonized Spellings & 41-Day Remedies',
        headImg: vedicNameCareerYantra,
        headLabel: 'Name Audit & 41-Day Vidhi',
        content: (
          <div className="space-y-1.5 text-xs a4-compact-page4">
            <div className="p-2 rounded-xl bg-slate-900/90 border border-amber-500/35 overflow-hidden">
              <h4 className="font-serif text-[11px] font-bold text-amber-200 mb-0.5">
                Letter-by-Letter Chaldean &amp; Pythagorean Sound Breakdown for "{activeProfile.name}" (Compound {nameAnalysis.totalChaldeanCompound} — {nameAnalysis.compoundInfo.title})
              </h4>
              <p className="text-[8.8px] text-slate-200 mb-1.5 leading-snug">
                {nameAnalysis.compoundInfo.description} | <strong>Mulank Relationship:</strong> {nameAnalysis.mulankRelation} • <strong>Bhagyank Relationship:</strong> {nameAnalysis.bhagyankRelation}
              </p>
              <div className="grid grid-cols-10 gap-1 w-full a4-grid-safe">
                {nameAnalysis.letters.map((item, idx) => (
                  <div
                    key={idx}
                    className="px-0.5 py-0.5 rounded bg-slate-950 border border-amber-500/35 text-center font-mono text-[8px] a4-no-clip"
                  >
                    <span className="text-amber-200 font-black text-[9.5px] block leading-tight">
                      {item.char}
                    </span>
                    <span className="text-emerald-300 text-[7px] block leading-tight a4-numeric-cell">
                      C:{item.chaldeanVal}|P:{item.pythagoreanVal}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {(() => {
              const realNameStr = (activeProfile.originalName || activeProfile.name || '').trim();
              const selNameAStr = (
                activeProfile.selectedNameA ||
                nameSuggestions[0]?.suggestedName ||
                `${activeProfile.name}a`
              ).trim();
              const selNameBStr = (
                activeProfile.selectedNameB ||
                nameSuggestions[1]?.suggestedName ||
                `${activeProfile.name}h`
              ).trim();
              const realRes = analyzeName(realNameStr, m, b);
              const nameARes = analyzeName(selNameAStr, m, b);
              const nameBRes = analyzeName(selNameBStr, m, b);

              const realPlanet = PLANETARY_PROFILES[realRes.chaldeanSingle] || mPlanet;
              const nameAPlanet = PLANETARY_PROFILES[nameARes.chaldeanSingle] || mPlanet;
              const nameBPlanet = PLANETARY_PROFILES[nameBRes.chaldeanSingle] || bPlanet;

              const threeWayCols = [
                {
                  tag: '1. Real / Original Name',
                  nameStr: realNameStr,
                  res: realRes,
                  planet: realPlanet,
                  profitText:
                    realRes.harmonyScore >= 78
                      ? `Strong innate ${realPlanet.planet} (${realRes.compoundInfo.title}) aura giving ${realRes.harmonyScore}% natural harmony, authentic public identity, and zero document transition friction.`
                      : `Provides baseline ${realPlanet.planet} traits (${realPlanet.traits.slice(0, 2).join(', ')}) and established legal/social identity without needing immediate document changes.`,
                  lossText:
                    realRes.harmonyScore < 75
                      ? `Planetary friction (${realRes.mulankRelation} with Mulank ${m} & ${realRes.bhagyankRelation} with Bhagyank ${b}) creates career delays, effort-to-reward imbalance, and avoidable financial leakage.`
                      : `Leaves +${Math.max(4, Math.max(nameARes.harmonyScore, nameBRes.harmonyScore) - realRes.harmonyScore)}% untapped commercial expansion & faster fortune momentum compared to peak harmonized spelling.`,
                },
                {
                  tag: '2. Selected Name A',
                  nameStr: selNameAStr,
                  res: nameARes,
                  planet: nameAPlanet,
                  profitText: `Aligns with ${nameAPlanet.planet} (${nameARes.compoundInfo.title} • ${nameARes.harmonyScore}% Harmony), unlocking +${Math.max(5, nameARes.harmonyScore - realRes.harmonyScore)}% stronger wealth attraction, leadership recognition, and faster commercial breakthroughs.`,
                  lossText: `Requires 41 days of disciplined daily writing & digital profile consistency to anchor the new ${nameAPlanet.planet} frequency; temporary minor adjustment phase across social handles & signatures.`,
                },
                {
                  tag: '3. Selected Name B',
                  nameStr: selNameBStr,
                  res: nameBRes,
                  planet: nameBPlanet,
                  profitText: `Activates ${nameBPlanet.planet} (${nameBRes.compoundInfo.title} • ${nameBRes.harmonyScore}% Harmony), boosting long-term stability, relationship warmth, client trust, and steady +${Math.max(4, nameBRes.harmonyScore - realRes.harmonyScore)}% aura resonance.`,
                  lossText: `Slower initial commercial spike compared to aggressive wealth roots if used inconsistently; requires unified usage across WhatsApp, visiting cards & signatures alongside ${nameBPlanet.planet} remedies.`,
                },
              ];

              return (
                <div className="p-2 rounded-xl bg-slate-900/95 border-2 border-emerald-500/45 space-y-1.5 text-[8.4px] a4-no-clip">
                  <div className="a4-flex-safe border-b border-emerald-500/25 pb-0.5">
                    <span className="font-serif text-[10px] font-bold text-amber-200 uppercase a4-no-clip">
                      ★ 3-Way Name Profit &amp; Loss Audit: Real Name vs Selected Name A &amp; Selected Name B (Active: "{activeProfile.name}")
                    </span>
                    <span className="font-mono text-emerald-300 font-bold a4-badge-wrap">
                      Complete Profit (Laabh) &amp; Loss (Haani) Breakdown
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 a4-print-grid-3 a4-grid-safe items-stretch">
                    {threeWayCols.map((col, cIdx) => {
                      const isActive =
                        col.nameStr.toUpperCase() === activeProfile.name.trim().toUpperCase();
                      return (
                        <div
                          key={cIdx}
                          className={`p-1.5 rounded-lg border space-y-1 flex flex-col justify-between a4-no-clip ${
                            isActive
                              ? 'bg-emerald-950/40 border-emerald-400'
                              : 'bg-slate-950/90 border-amber-500/30'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="a4-flex-safe font-bold text-amber-200">
                              <span>{col.tag}</span>
                              {isActive && (
                                <span className="px-1 py-0.5 rounded bg-emerald-500 text-slate-950 text-[7px] font-black a4-badge-wrap">
                                  ACTIVE
                                </span>
                              )}
                            </div>
                            <div className="font-mono font-black text-[9.2px] text-white leading-tight a4-numeric-wrap border-b border-amber-500/20 pb-0.5">
                              {col.nameStr} — {col.res.totalChaldeanCompound}➔{col.res.chaldeanSingle} ({col.res.harmonyScore}%)
                            </div>
                            <div className="p-1 rounded bg-emerald-950/35 border border-emerald-500/30 text-emerald-100 leading-snug a4-no-clip">
                              <strong className="text-emerald-300">✓ Profit (Laabh):</strong>{' '}
                              {col.profitText}
                            </div>
                            <div className="p-1 rounded bg-rose-950/35 border border-rose-500/30 text-rose-100 leading-snug a4-no-clip">
                              <strong className="text-rose-300">⚠ Loss (Haani):</strong>{' '}
                              {col.lossText}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {nameAnalysis.isAuspicious &&
            !activeProfile.selectedNameA &&
            !activeProfile.selectedNameB ? (
              <div className="p-2 rounded-xl bg-emerald-950/30 border-2 border-emerald-500/45 space-y-0.5 text-[8.8px]">
                <h4 className="font-serif text-[10.5px] font-bold text-emerald-300 uppercase">
                  ★ Perfect Name Frequency Result — Current Spelling Already Auspicious
                </h4>
                <p className="text-slate-200 leading-snug">
                  Your current name spelling <strong className="text-amber-200">"{activeProfile.name}"</strong> vibrates at Chaldean Compound <strong className="text-emerald-300">{nameAnalysis.totalChaldeanCompound}</strong> ➔ Root <strong className="text-emerald-300">{nameAnalysis.chaldeanSingle} ({PLANETARY_PROFILES[nameAnalysis.chaldeanSingle]?.planet})</strong> with <strong className="text-emerald-300">{nameAnalysis.harmonyScore}% Cosmic Harmony</strong> ({nameAnalysis.compoundInfo.title}). You may retain your original spelling or optionally adopt Selected Name A / Name B above for targeted commercial amplification.
                </p>
              </div>
            ) : (
              nameSuggestions.length > 0 && (
                <div className="p-2 rounded-xl bg-slate-900/90 border border-amber-500/35 space-y-1 a4-no-clip">
                  <div className="a4-flex-safe border-b border-amber-500/25 pb-0.5">
                    <h4 className="font-serif text-[10.5px] font-bold text-amber-200 a4-no-clip">
                      Harmonized Name Spelling Suggestions for {activeProfile.name}
                    </h4>
                    <span className="text-[8.5px] font-mono text-emerald-300 a4-numeric-wrap">
                      Friendly Roots: {mPlanet.friendlyNumbers.join(', ')}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 a4-print-grid-2 a4-grid-safe">
                    {nameSuggestions.map((sug, i) => (
                      <div
                        key={i}
                        className="p-1.5 rounded-lg bg-slate-950/95 border border-amber-500/25 a4-flex-safe items-start a4-no-clip"
                      >
                        <div className="min-w-0 flex-1 a4-no-clip">
                          <div className="font-mono font-black text-[9.5px] text-amber-100 a4-no-clip">
                            {i + 1}. {sug.suggestedName}
                          </div>
                          <div className="text-[8px] text-slate-300 leading-snug a4-no-clip">
                            {sug.changeExplanation} ({sug.planetaryBlessing})
                          </div>
                        </div>
                        <span className="px-1 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-[8px] a4-badge-wrap a4-numeric-wrap">
                          {sug.compoundNumber}➔{sug.singleDigit} ({sug.harmonyScore}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}

            <div className="p-2 rounded-xl bg-emerald-950/25 border border-emerald-500/40 space-y-0.5 text-[8.6px]">
              <h5 className="font-serif text-[10px] font-bold text-emerald-300 uppercase">
                Practical Examples &amp; 41-Day Name Vibration Activation Remedies
              </h5>
              <p className="text-slate-200 leading-snug">
                <strong>• Example 1 (Digital &amp; Social Profiles):</strong> Immediately update your display name on WhatsApp, Instagram, LinkedIn, Email Signature, and Visiting Cards to <strong className="text-amber-200">"{topPerfectChoice?.suggestedName || activeProfile.name}"</strong>.
              </p>
              <p className="text-slate-200 leading-snug">
                <strong>• Example 2 (41-Day Sankalpa Writing Sadhana):</strong> Write your harmonized name 41 times every morning at sunrise in a dedicated notebook using a gold, green, or red ink pen while chanting <strong className="text-amber-200">"{mPlanet.beejMantra}"</strong>.
              </p>
              <p className="text-slate-200 leading-snug">
                <strong>• Example 3 (Ascending Signature Alignment):</strong> Sign your harmonized name at a 15° upward angle with an underline and a single dot underneath; never cut or loop backwards through the first letter.
              </p>
            </div>
          </div>
        ),
      });

      // PAGE 3A: Favorable Executive & Professional Roles (Best Jobs) + Supreme Best Business Options
      pages.push({
        title: `Page 3A: Favorable Executive & Professional Roles & Best Business Options for "${activeProfile.name}"`,
        headImg: vedicNameCareerYantra,
        headLabel: 'Executive Roles & Best Business',
        content: (
          <div className="space-y-2.5 text-xs">
            {/* Prominent Dedicated Favorable Executive & Professional Roles (Best Job Options) Section */}
            <div className="p-2.5 rounded-xl bg-slate-900/95 border border-amber-500/45 space-y-2 a4-no-clip">
              <div className="a4-flex-safe border-b border-amber-500/25 pb-1">
                <h5 className="font-serif text-[11px] font-bold text-amber-200 uppercase">
                  Favorable Executive &amp; Professional Roles (Best Job Options) for &ldquo;{activeProfile.name}&rdquo;
                </h5>
                <span className="px-2 py-0.5 rounded bg-amber-950/90 border border-amber-500/45 text-amber-200 font-mono text-[9px] font-bold a4-badge-wrap">
                  {career.favorableProfessions.length} Top Roles • Mulank {m} &amp; Bhagyank {b}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 a4-print-grid-3 a4-grid-safe">
                {career.favorableProfessions.map((role, rIdx) => (
                  <div
                    key={rIdx}
                    className="px-2 py-1.5 rounded-lg bg-slate-950 border border-amber-500/30 text-[9.5px] font-semibold text-amber-100 leading-snug a4-no-clip"
                  >
                    <span className="text-emerald-400 font-bold mr-1">{rIdx + 1}.</span>
                    <span>{role}</span>
                  </div>
                ))}
              </div>
              <div className="pt-1 border-t border-amber-500/20 text-[9px] text-slate-300 a4-no-clip">
                <strong className="text-emerald-300">Aura &amp; Chakra Career Alignment ({career.auraColor} • {career.primaryChakra} / {career.secondaryChakra}):</strong>{' '}
                {career.auraHealthSummary}
              </div>
            </div>

            {/* Supreme Best Business Options (All Expanded Options in Crisp 2-Column Grid) */}
            <div className="p-2.5 rounded-xl bg-emerald-950/25 border border-emerald-500/45 space-y-2 a4-list-wrap">
              <div className="a4-flex-safe border-b border-emerald-500/25 pb-1">
                <h5 className="font-serif text-[11px] font-bold text-emerald-300 uppercase">
                  Best / Supreme High-Yield Business Options for &ldquo;{activeProfile.name}&rdquo; (All {career.perfectBusinesses.length})
                </h5>
                <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/45 text-emerald-300 font-mono text-[9px] font-bold a4-badge-wrap">
                  Top Priority Enterprises
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe items-stretch">
                {career.perfectBusinesses.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-slate-950/95 border border-emerald-500/30 text-[9px] flex flex-col justify-between gap-1 h-full a4-no-clip"
                  >
                    <div>
                      <div className="a4-flex-safe font-bold text-emerald-200">
                        <span>{idx + 1}. {item.field}</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 font-mono text-emerald-300 a4-badge-wrap a4-numeric-wrap">
                          {item.successRate}% Match
                        </span>
                      </div>
                      <p className="text-slate-200 leading-snug mt-0.5 a4-no-clip">{item.reason}</p>
                    </div>
                    <div className="text-[8px] font-mono text-amber-300/90 border-t border-emerald-500/15 pt-0.5">
                      Planetary Patron: {item.governingPlanet}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });

      // PAGE 3B: Good Supportive Business Options & Hostile Sectors to Strictly Avoid
      pages.push({
        title: `Page 3B: Supportive Business Ventures & Hostile Sectors to Avoid for "${activeProfile.name}"`,
        headImg: vedicNameCareerYantra,
        headLabel: 'Supportive & Hostile Sectors',
        content: (
          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-sky-950/25 border border-sky-500/45 space-y-2 a4-list-wrap">
              <div className="a4-flex-safe border-b border-sky-500/25 pb-1">
                <h5 className="font-serif text-[11px] font-bold text-sky-300 uppercase">
                  Good Supportive Businesses, Agencies &amp; Side-Venture Options (All {career.goodBusinesses.length})
                </h5>
                <span className="px-2 py-0.5 rounded bg-sky-950 border border-sky-500/45 text-sky-300 font-mono text-[9px] font-bold a4-badge-wrap">
                  Scalable Growth Sectors
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe items-stretch">
                {career.goodBusinesses.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-slate-950/95 border border-sky-500/30 text-[9px] flex flex-col justify-between gap-1 h-full a4-no-clip"
                  >
                    <div>
                      <div className="a4-flex-safe font-bold text-sky-200">
                        <span>{idx + 1}. {item.field}</span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-950 border border-sky-500/40 font-mono text-sky-300 a4-badge-wrap a4-numeric-wrap">
                          {item.successRate}% Match
                        </span>
                      </div>
                      <p className="text-slate-200 leading-snug mt-0.5 a4-no-clip">{item.reason}</p>
                    </div>
                    <div className="text-[8px] font-mono text-amber-300/90 border-t border-sky-500/15 pt-0.5">
                      Governing Synergy: {item.governingPlanet}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-rose-950/25 border border-rose-500/45 space-y-2 a4-list-wrap">
              <div className="a4-flex-safe border-b border-rose-500/25 pb-1">
                <h5 className="font-serif text-[11px] font-bold text-rose-300 uppercase">
                  Dissonant &amp; Hostile Business / Career Sectors to Strictly Avoid (All {career.veryBadBusinesses.length})
                </h5>
                <span className="px-2 py-0.5 rounded bg-rose-950 border border-rose-500/45 text-rose-300 font-mono text-[9px] font-bold a4-badge-wrap">
                  High Planetary Friction
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe items-stretch">
                {career.veryBadBusinesses.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-slate-950/95 border border-rose-500/30 text-[9px] flex flex-col justify-between gap-1 h-full a4-no-clip"
                  >
                    <div>
                      <div className="a4-flex-safe font-bold text-rose-200">
                        <span>{idx + 1}. {item.field}</span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-500/40 font-mono text-rose-300 a4-badge-wrap">
                          {item.conflictPlanet}
                        </span>
                      </div>
                      <p className="text-slate-200 leading-snug mt-0.5 a4-no-clip">{item.dangerReason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });

      // PAGE 3C: All 6 Prescribed Vedic, Spiritual, Pranic, Sound Frequency (Hz) & Fortune Remedies for Career Breakthrough
      pages.push({
        title: 'Page 3C: All 6 Prescribed Vedic, Spiritual, Pranic, Sound Frequency (Hz) & Career Aura Remedies',
        headImg: vedicNameCareerYantra,
        headLabel: '6 Career & Spiritual Remedies',
        content: (
          <div className="space-y-3 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-amber-500/35 space-y-2 a4-no-clip">
              <h5 className="font-serif text-[10px] font-bold text-amber-200 uppercase">
                All 6 Prescribed Vedic, Spiritual, Pranic, Sound Frequency (Hz) &amp; Fortune Remedies for Career &amp; Aura Breakthrough
              </h5>
              <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe items-stretch">
                {career.fortuneReadingRemedies.map((rem, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-slate-950 border border-amber-500/25 text-[8.1px] flex flex-col justify-between gap-1 h-full text-left a4-no-clip"
                  >
                    <div className="space-y-1 a4-no-clip">
                      <div className="font-bold text-amber-300 leading-snug text-[8.4px] border-b border-amber-500/20 pb-0.5">
                        {idx + 1}. [{rem.category}] {rem.title}
                      </div>
                      <p className="text-slate-300 leading-snug">{rem.prescription}</p>
                      <div className="text-emerald-300 font-mono text-[7.5px] leading-tight">
                        <strong>Addresses:</strong> {rem.issueAddressed}
                      </div>
                    </div>
                    <div className="mt-auto pt-1 border-t border-sky-500/25 a4-flex-safe">
                      <span className="text-[7px] uppercase tracking-wider text-sky-400 font-bold">Sound Hz</span>
                      <span className="px-1.5 py-0.5 rounded bg-sky-950 border border-sky-500/45 text-sky-200 font-mono text-[7.4px] font-bold a4-badge-wrap a4-numeric-wrap">
                        🔊 {rem.frequencyHz}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {!isHealerReport && (
              <div className="p-2 rounded-xl bg-amber-950/35 border border-amber-500/45 text-[8.5px] text-amber-100 leading-snug">
                <strong className="text-amber-300 uppercase">Official Remedies Portal (www.tathastulight.com):</strong> Visit <strong className="text-emerald-300 font-mono">www.tathastulight.com</strong> for 100% genuine &amp; authentic Rudraksha, Crystals, Home Cleansing Material, Precious &amp; Semi-Precious Stones.
              </div>
            )}
          </div>
        ),
      });

      // PAGE 4A-1 & 4A-2: Dedicated 5-Pillar Vedic Gemstone (Ratna & Upratna) Recommendation Dossier (Split into 2 Spacious Pages)
      const fivePillarStones = [
        {
          pillar: `1. Life Stone (Mulank ${m} — ${mPlanet.planet})`,
          stone: gemRecommend.lifeStone,
          extra: `Core vitality, immunity, self-confidence & physical aura shield.`,
        },
        {
          pillar: `2. Bhagya Stone (Bhagyank ${b} — ${bPlanet.planet})`,
          stone: gemRecommend.destinyStone,
          extra: `Long-term wealth compounding, career elevation & destiny grace after age 30.`,
        },
        {
          pillar: `3. Rashi & Nakshatra Stone (${astro.rashi} / ${astro.nakshatra})`,
          stone: gemRecommend.rashiNakshatraStone,
          extra: `Mental peace, emotional stability & protection against Chandrashtama.`,
        },
        {
          pillar: `4. Active Gochar Transit Kavach Stone (${gemRecommend.transitStone.planet})`,
          stone: gemRecommend.transitStone,
          extra: gemRecommend.transitReason,
        },
        {
          pillar: `5. Name Vibration Amplifier Stone (Namank ${nameAnalysis.chaldeanSingle} — ${nPlanet.planet})`,
          stone: gemRecommend.nameStone,
          extra: `Amplifies public magnetism, brand recognition & commercial success.`,
        },
      ];

      pages.push({
        title: 'Page 4A: Complete 5-Pillar Vedic Gemstone (Ratna & Upratna) Recommendation & Prana-Pratishtha Vidhi',
        headImg: vedicNameCareerYantra,
        headLabel: '5-Pillar Ratna Matrix',
        content: (
          <div className="space-y-2 text-xs">
            <div className="p-2 rounded-xl bg-slate-900/95 border border-amber-500/40 a4-flex-safe a4-no-clip">
              <div className="min-w-0 flex-1">
                <h4 className="font-serif text-[11px] font-bold text-amber-200 uppercase">
                  Complete 5-Pillar Vedic Ratna Shastra Matrix for {activeProfile.name}
                </h4>
                <p className="text-[8.8px] text-slate-300 a4-list-wrap">
                  Ideal Weight Range: <strong className="text-emerald-300 a4-numeric-wrap">{gemRecommend.idealRattiRange}</strong> | Strictly Avoid: <strong className="text-rose-300">{gemRecommend.stonesToAvoid.map((s) => `${s.primaryGem} (${s.planet})`).join(', ') || 'Enemy Planet Gems'}</strong>
                </p>
              </div>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-mono text-[9px] font-bold a4-badge-wrap">
                Rashi: {astro.rashi}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe items-stretch">
              {fivePillarStones.map((item, idx) => (
                <div key={idx} className="p-2 rounded-xl bg-slate-950/95 border border-amber-500/30 text-[8.6px] space-y-1 flex flex-col justify-between a4-no-clip">
                  <div className="space-y-1">
                    <div className="a4-flex-safe font-bold text-amber-200 border-b border-amber-500/20 pb-0.5">
                      <span>{item.pillar}: <strong className="text-emerald-300">{item.stone.primaryGem} ({item.stone.sanskritName})</strong></span>
                      <span className="font-mono text-sky-300 a4-badge-wrap">Upratna: {item.stone.substituteStone}</span>
                    </div>
                    <div className="text-slate-200">
                      <strong>Metal &amp; Finger:</strong> {item.stone.metal} • {item.stone.wearingFinger} | <strong>Day/Time:</strong> {item.stone.wearingDayTime}
                    </div>
                    <div className="text-slate-200">
                      <strong>Chakra:</strong> {item.stone.chakra} | <strong>Mantra (108x):</strong> <span className="text-amber-300 font-mono">{item.stone.mantra}</span>
                    </div>
                    <div className="text-slate-300 a4-list-wrap">
                      <strong>Benefits:</strong> {(item.stone.benefits || item.stone.coreBenefits).join(' • ')} — <span className="text-emerald-200">{item.extra}</span>
                    </div>
                  </div>
                </div>
              ))}

              <div className="p-2.5 rounded-xl bg-emerald-950/25 border border-emerald-500/40 text-[8.6px] text-slate-200 space-y-1 flex flex-col justify-between a4-no-clip">
                <div className="space-y-1">
                  <strong className="text-emerald-300 uppercase block border-b border-emerald-500/25 pb-0.5">
                    5-Step Vedic Ratna Prana-Pratishtha &amp; Wearing Vidhi:
                  </strong>
                  <p>
                    1. Dip the open-back ring/pendant in Panchamrit (raw cow milk, curd, honey, ghee &amp; Gangajal) for 21–30 minutes on the prescribed morning Hora. 2. Wash with pure Gangajal and place on a red/yellow silk cloth before your Ishta Devata. 3. Offer sandalwood paste, Akshat, incense, and a cow-ghee lamp. 4. Chant the stone&apos;s Beej Mantra 108 times facing East. 5. Wear during Shukla Paksha so the stone touches your skin directly.
                  </p>
                </div>
                {!isHealerReport && (
                  <div className="pt-1 border-t border-emerald-500/30 text-amber-200 font-semibold">
                    • Visit <strong className="text-emerald-300 font-mono">www.tathastulight.com</strong> for 100% genuine &amp; authentic Rudraksha, Crystals, Home Cleansing Material, Precious &amp; Semi-Precious Stones.
                  </div>
                )}
              </div>
            </div>
          </div>
        ),
      });

      // PAGE 4B & 4C: Precious Stone Recommendations Split into Two Spacious Full-Width Pages (Zero Text Cutting)
      [
        {
          stoneRec: nameAndGrowthRatna.noNameChangeStone,
          pageTag: 'Page 4B',
          title: 'Page 4B: Precious Stone Recommendation — If You Do Not Want to Change Name (Complete Step-by-Step Guide)',
          headLabel: 'No-Name-Change Ratna',
          isGrowth: false,
          subtitleBanner: `For clients who prefer not to alter their existing name spelling (${activeProfile.originalName || activeProfile.name}) — complete Vedic wearing instructions & Prana-Pratishtha ritual.`,
        },
        {
          stoneRec: nameAndGrowthRatna.personalGrowthStone,
          pageTag: 'Page 4C',
          title: 'Page 4C: Precious Stone Recommendation — For Personal Growth, Career Authority & Self-Elevation (Complete Step-by-Step Guide)',
          headLabel: 'Personal Growth Ratna',
          isGrowth: true,
          subtitleBanner: `For accelerated Personal Growth, Career Authority & Self-Elevation for ${activeProfile.name} — complete Vedic wearing instructions & Prana-Pratishtha ritual.`,
        },
      ].forEach(({ stoneRec, title, headLabel, isGrowth, subtitleBanner }) => {
        pages.push({
          title,
          headImg: vedicNameCareerYantra,
          headLabel,
          content: (
            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-900/95 border border-amber-500/40 a4-flex-safe a4-no-clip">
                <div className="min-w-0 flex-1">
                  <h4 className="font-serif text-[10.5px] font-bold text-amber-200 uppercase">
                    {stoneRec.purposeTitle}
                  </h4>
                  <p className="text-[8.5px] text-slate-300 mt-0.5">{subtitleBanner}</p>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono text-[8.5px] font-bold a4-badge-wrap a4-numeric-wrap">
                  Weight: {stoneRec.idealRattiRange} ({stoneRec.idealCaratRange})
                </span>
              </div>

              <div
                className={`p-3 rounded-xl bg-slate-950/95 border text-[8.8px] space-y-2.5 a4-no-clip ${
                  isGrowth ? 'border-emerald-500/45' : 'border-amber-500/45'
                }`}
              >
                <div className="a4-flex-safe">
                  <span
                    className={`px-2 py-0.5 rounded font-bold uppercase text-[8px] border a4-badge-wrap ${
                      isGrowth
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                    }`}
                  >
                    {stoneRec.priorityBadge}
                  </span>
                  <span className="font-mono text-amber-300 font-bold text-[8.5px] a4-badge-wrap">
                    Planet: {stoneRec.ratna.planet} ({stoneRec.ratna.sanskritPlanet})
                  </span>
                </div>

                <div className="a4-no-clip">
                  <div className="font-serif text-[10.5px] font-bold text-amber-100 leading-tight">
                    {stoneRec.purposeTitle}
                  </div>
                  <div className="text-[8.2px] text-amber-300/85 mt-0.5">{stoneRec.purposeSubtitle}</div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-900 border border-amber-500/30 space-y-1 a4-no-clip">
                  <div className="a4-flex-safe">
                    <strong className="text-emerald-300 text-[10px]">
                      Primary Stone: {stoneRec.ratna.primaryGem} ({stoneRec.ratna.sanskritGem})
                    </strong>
                    <span className="font-mono text-amber-200 text-[8.5px] font-bold a4-badge-wrap a4-numeric-wrap">
                      {stoneRec.idealRattiRange} ({stoneRec.idealCaratRange})
                    </span>
                  </div>
                  <div className="text-sky-200 text-[8.5px] a4-list-wrap">
                    <strong>Substitute Stone (Upratna):</strong> {stoneRec.ratna.upratna}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-900/90 border border-amber-500/20 text-slate-200 leading-relaxed a4-no-clip">
                  <strong className="text-amber-300 uppercase block text-[8px] mb-0.5">
                    Why Recommended According to Vedic Astrology &amp; Chaldean Numerology:
                  </strong>
                  {stoneRec.astrologicalReason}
                </div>

                <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe">
                  <div className="p-2 rounded-lg bg-slate-900 border border-amber-500/25">
                    <strong className="text-amber-400 uppercase block text-[7.8px]">
                      1. Which Finger &amp; Hand to Wear
                    </strong>
                    <span className="text-amber-100 font-bold block mt-0.5">{stoneRec.wearingHandAndFinger}</span>
                    <span className="text-slate-400 text-[7.8px]">Chakra: {stoneRec.ratna.chakra}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-amber-500/25">
                    <strong className="text-amber-400 uppercase block text-[7.8px]">
                      2. In Which Metal &amp; Setting
                    </strong>
                    <span className="text-amber-100 font-bold block mt-0.5">{stoneRec.ratna.metal}</span>
                    <span className="text-slate-400 text-[7.8px]">Open-back touching skin</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-amber-500/25">
                    <strong className="text-emerald-400 uppercase block text-[7.8px]">
                      3. Auspicious Day, Time &amp; Nakshatra
                    </strong>
                    <span className="text-emerald-200 font-bold block mt-0.5">{stoneRec.dayAndMuhurat}</span>
                    <span className="text-slate-400 text-[7.8px]">{stoneRec.pakshaAndNakshatra}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-amber-500/25">
                    <strong className="text-sky-400 uppercase block text-[7.8px]">
                      4. Panchamrit Purification Liquid
                    </strong>
                    <span className="text-sky-200 font-bold block mt-0.5">{stoneRec.purificationIngredients}</span>
                    <span className="text-slate-400 text-[7.8px]">Soak 21–30 mins before sunrise</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-amber-950/35 border border-amber-500/35 a4-no-clip">
                  <strong className="text-amber-400 uppercase block text-[7.8px]">
                    5. Prana-Pratishtha Beej Mantra (Chant 108 Times Before Wearing)
                  </strong>
                  <span className="font-serif font-bold text-amber-100 text-[9.5px] block mt-0.5">
                    {stoneRec.beejMantra}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-emerald-950/25 border border-emerald-500/30 space-y-1 a4-list-wrap">
                  <strong className="text-emerald-300 uppercase block text-[8px]">
                    Complete Step-by-Step Wearing Ritual (Ratna Dharan Vidhi):
                  </strong>
                  {stoneRec.howToWearStepByStep.map((st, sIdx) => (
                    <div key={sIdx} className="text-slate-200 leading-snug text-[8.4px]">
                      • {st}
                    </div>
                  ))}
                </div>
              </div>

              {isGrowth && !isHealerReport && (
                <div className="p-2 rounded-xl bg-amber-950/35 border border-amber-500/45 text-[8.5px] text-amber-100 leading-snug">
                  <strong className="text-amber-300 uppercase">Official Remedies Portal (www.tathastulight.com):</strong> Visit <strong className="text-emerald-300 font-mono">www.tathastulight.com</strong> for 100% genuine &amp; authentic Rudraksha, Crystals, Home Cleansing Material, Precious &amp; Semi-Precious Stones.
                </div>
              )}
            </div>
          ),
        });
      });

      // PAGE 5: Universal Numeric Vibration Verifier + Step-by-Step Self-Calculation Formula & Master Selection Rules (Consolidated Full Page)
      pages.push({
        title: 'Page 5: Universal Numeric Vibration Verifier — Vehicle, Flat/House, Brand, Self-Calculation Formula & Selection Rules',
        headImg: vedicNameCareerYantra,
        headLabel: 'Universal Validator & Formula',
        content: (
          <div className="space-y-2 text-xs">
            <div className="p-2 rounded-xl bg-slate-900/95 border border-amber-500/40 text-[9px] text-slate-200">
              <strong className="text-amber-300 uppercase block">
                Universal Numeric Vibration Verifier (Personalized Benchmarks for Mulank {m} &amp; Bhagyank {b}):
              </strong>
              Every registration plate, house/flat door number, bank account, or commercial brand name carries an active Chaldean compound and single-digit root. Align all assets to your Friendly Planetary Roots (<strong className="text-emerald-300">{mPlanet.friendlyNumbers.join(', ')}</strong>).
            </div>

            <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe">
              {[
                { label: '1. Vehicle Registration Plate Benchmark', data: vehicleValidation },
                { label: '2. Flat / Villa / Office Door Number Benchmark', data: flatValidation },
                { label: '3. Business / Brand / Account Name Benchmark', data: businessValidation },
                { label: '4. Primary Mobile Number Benchmark', data: mobileValidation },
              ].map((card, idx) => (
                <div key={idx} className="p-2 rounded-xl bg-slate-950/95 border border-amber-500/30 text-[8.6px] space-y-1 a4-no-clip">
                  <div className="a4-flex-safe font-bold text-amber-200">
                    <span>{card.label}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono a4-badge-wrap a4-numeric-wrap">
                      {card.data.compoundNumber}➔{card.data.singleDigit} ({card.data.compatibilityScore}%)
                    </span>
                  </div>
                  <div className="text-sky-300 font-mono a4-numeric-wrap">
                    Sample: {card.data.input} • Planet: {card.data.rulingPlanet} • Status: {card.data.status}
                  </div>
                  <div className="text-slate-200 a4-no-clip">
                    <strong>Compound Title ({card.data.compoundInfo.title}):</strong> {card.data.compoundInfo.description}
                  </div>
                  <div className="text-emerald-200 leading-snug a4-no-clip">
                    <strong>Vedic Guidance:</strong> {card.data.recommendation}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-2 rounded-xl bg-slate-900/95 border border-sky-500/40 text-[8.6px] text-slate-200 space-y-1 a4-no-clip">
              <div className="a4-flex-safe font-bold text-sky-300 uppercase">
                <span>Step-by-Step Self-Calculation Formula (Calculate Your Own Vehicle, Flat &amp; Brand)</span>
                <span className="font-mono text-amber-300 a4-badge-wrap">Chaldean Key (1 to 8)</span>
              </div>
              <p className="leading-snug a4-numeric-wrap">
                <strong>Step 1 (Letters to Chaldean Values):</strong>{' '}
                <span className="font-mono text-amber-200 a4-numeric-wrap">
                  1 = A,I,J,Q,Y • 2 = B,K,R • 3 = C,G,L,S • 4 = D,M,T • 5 = E,H,N,X • 6 = U,V,W • 7 = O,Z • 8 = F,P
                </span>{' '}
                | <strong>Step 2 (Add Digits &amp; Letters):</strong> Add every letter value + every digit to get the <strong>Compound Number</strong>, then add its digits until you get a single <strong>Root Digit (1–9)</strong>. Match with your Friendly Roots (<strong className="text-emerald-300">{mPlanet.friendlyNumbers.join(', ')}</strong>).
              </p>
              <div className="pt-1 border-t border-sky-500/30 text-amber-100 leading-snug a4-no-clip">
                <strong className="text-amber-300">For more details, contact Healer:</strong>{' '}
                <strong className="text-white">{healerDisplayName}</strong>
                {brandTitle ? <> ({brandTitle})</> : null}
                {healerDisplayMobile ? (
                  <>
                    {' '}• <strong className="text-emerald-300 font-mono">📞 {healerDisplayMobile}</strong>
                  </>
                ) : null}
                {healerDisplayEmail ? (
                  <>
                    {' '}• <strong className="text-sky-300 font-mono">✉️ {healerDisplayEmail}</strong>
                  </>
                ) : null}
              </div>
            </div>

            <div className="p-2 rounded-xl bg-slate-900/90 border border-emerald-500/35 text-[8.4px] text-slate-200 space-y-1 a4-list-wrap">
              <h5 className="font-serif text-[9.8px] font-bold text-emerald-300 uppercase">
                Master Selection Rules for New Vehicles, Flats, Plots, Bank Accounts &amp; Business / Brand Names
              </h5>
              <p className="a4-numeric-wrap">
                <strong>• Vehicle Plate:</strong> Choose sums reducing to <strong className="text-amber-200">{mPlanet.friendlyNumbers.join(', ')}</strong> (Compound 19, 23, 24, 27, 32, 37, 41, 45, 46); avoid enemy roots ({mPlanet.enemyNumbers.join(', ')}). | <strong>Flat / Plot Door:</strong> Reduce to <strong className="text-amber-200">{bPlanet.friendlyNumbers.join(', ')}</strong> (place brass/copper digit <strong className="text-emerald-300">{mPlanet.friendlyNumbers[0] || m}</strong> inside doorframe if needed).
              </p>
              <p className="a4-numeric-wrap">
                <strong>• Business / Brand Name:</strong> Target Compound <strong className="text-emerald-300">19, 23, 24, 32, 37, 41, 45, or 46</strong> (friendly roots <strong className="text-amber-200">{Array.from(new Set([m, b, ...mPlanet.friendlyNumbers])).join(', ')}</strong>). | <strong>Bank Account &amp; Locker:</strong> Prioritize last 4 digits or full sum reducing to <strong className="text-amber-200">6 (Venus), 5 (Mercury), 3 (Jupiter), or {b} (Destiny)</strong>.
              </p>
            </div>
          </div>
        ),
      });
      trackModuleEnd('nameAndCareer', modStart_nameAndCareer);
    }

    // MODULE 2: Advance Mobile Audit, Combined Triad, Virtual SIMs, 3x3 Grid, Present/Missing Remedies & Maha Dasha
    if (selectedSections.advanceMobileAudit) {
      const modStart_advanceMobileAudit = trackModuleStart();
      // PAGE 6: Advance Mobile Audit, All 9 Pairs, Combined Pair Prediction & Concrete Examples
      pages.push({
        title: 'Page 6: Advance Mobile Numerology Audit, All 9 Sequential Digit Pairs & Concrete Examples',
        headImg: mobileLoShuGridArt,
        headLabel: 'Advance Mobile Audit',
        isCover: pages.length === 0,
        content: (
          <div className="space-y-2 text-xs">
            <div className="relative rounded-xl overflow-hidden border border-amber-500/40 min-h-[68px]">
              <img
                src={mobileLoShuGridArt}
                alt="Advance Mobile Numerology & Lo-Shu Cosmic Grid"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <div className="relative z-10 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-slate-950/40 p-2.5 flex flex-col justify-center">
                <span className="text-[9px] font-mono uppercase tracking-widest text-amber-400 font-bold break-words">
                  02 • ADVANCE MOBILE NUMBER VIBRATION AUDIT ({activeProfile.mobile})
                </span>
                <h3 className="font-serif text-sm font-black text-amber-100 break-words leading-snug">
                  Compound {mobileAnalysis.compoundNumber} ➔ Root {mobileAnalysis.singleDigit} • Overall Score: {mobileAnalysis.overallScore}/100 ({mobileAnalysis.verdict})
                </h3>
                <p className="text-[9px] text-emerald-300 break-words leading-snug">
                  Lucky Colours: {advMobile.luckyColours.join(', ')} | Avoid Colours: {advMobile.unluckyColours.join(', ')} | Avoid Digits in SIM: {(advMobile.avoidNumbersInMobile || []).join(', ')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe">
              <div className="p-2 rounded-xl bg-slate-950/90 border border-amber-500/30 text-[9px] space-y-1 a4-no-clip">
                <span className="font-bold text-amber-300 uppercase block a4-numeric-wrap">
                  Compound {advMobile.mobileCompound} & Root {advMobile.mobileTotal} Prediction
                </span>
                <p className="text-slate-200 leading-snug a4-no-clip">{advMobile.mobileTotalPrediction}</p>
                <p className="text-emerald-300 a4-numeric-wrap">
                  <strong>Lucky Totals:</strong> {advMobile.recommendedMobileTotals.join(', ')} | <strong>Lucky Digits:</strong> {advMobile.luckyNumbers.join(', ')} | <strong>Unlucky:</strong> {advMobile.unluckyNumbers.join(', ')} | <strong>Neutral:</strong> {advMobile.neutralNumbers.join(', ')}
                </p>
                <p className="text-sky-200 leading-snug a4-no-clip">
                  <strong>Combined Pair Summary:</strong> {advMobile.combinedPairPrediction}
                </p>
              </div>

              <div className="p-2 rounded-xl bg-slate-950/90 border border-amber-500/30 text-[8.5px] space-y-0.5 a4-list-wrap">
                <span className="font-bold text-amber-300 uppercase block a4-numeric-wrap">
                  All {advMobile.mobileCombinations.length} Adjacent 2-Digit Cellular Pairs in {activeProfile.mobile}
                </span>
                <div className="space-y-0.5 a4-list-wrap">
                  {advMobile.mobileCombinations.map((pa, idx) => (
                    <div key={idx} className="text-slate-200 leading-tight a4-numeric-wrap">
                      <strong className="font-mono text-amber-300">#{idx + 1} [{pa.pair}] ({pa.status.toUpperCase()}):</strong> {pa.prediction}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-emerald-500/35 space-y-1.5 text-[8.6px] a4-list-wrap">
              <h5 className="font-serif text-[10px] font-bold text-emerald-300 uppercase">
                {advMobile.exampleRecommendedNumbers.length === 0
                  ? 'Perfect Mobile Frequency Result & Prescribed Wallpaper Remedy'
                  : 'Recommended Mobile Examples, Wallpaper Remedy & SIM Balancing Protocol'}
              </h5>
              {advMobile.exampleRecommendedNumbers.length === 0 ? (
                <p className="text-emerald-200 a4-numeric-wrap">
                  <strong>• Perfect Mobile Frequency Result:</strong> Your mobile number <strong>{activeProfile.mobile}</strong> (Compound {advMobile.mobileCompound} ➔ Root {advMobile.mobileTotal}) already vibrates in auspicious harmony with Mulank {m} and Bhagyank {b}. No mobile number change is required.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe">
                  {advMobile.exampleRecommendedNumbers.map((ex, idx) => (
                    <div key={idx} className="p-1.5 rounded bg-slate-950 border border-emerald-500/25 text-slate-200 a4-numeric-wrap">
                      <strong className="text-amber-200">Example {idx + 1} ({ex.number}):</strong> Comp {ex.compound}➔Root {ex.total} — {ex.benefit}
                    </div>
                  ))}
                </div>
              )}
              <p className="text-amber-200 a4-no-clip">
                <strong>• Prescribed Mobile Wallpaper ({advMobile.recommendedWallpaper.title}):</strong> {advMobile.recommendedWallpaper.description} ({advMobile.recommendedWallpaper.placementAdvice})
              </p>
              {mobileAnalysis.remedies.length > 0 && (
                <div className="grid grid-cols-2 gap-1 pt-0.5 a4-print-grid-2 a4-grid-safe">
                  {mobileAnalysis.remedies.map((rem, idx) => (
                    <div key={idx} className="p-1 rounded bg-slate-950 border border-amber-500/20 text-[8.4px] text-amber-100 a4-no-clip">
                      ✓ {rem}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ),
      });

      // PAGE 7: Combined Name + D.O.B + Mobile Triad Synergy Audit & Virtual Lucky SIM Architect
      pages.push({
        title: 'Page 7: Combined Name + D.O.B + Mobile Triad Synergy Audit & Career Result',
        headImg: mobileLoShuGridArt,
        headLabel: 'Triad & Mobile Result',
        content: (
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-900/95 border-2 border-amber-500/45 space-y-1.5 a4-no-clip">
              <div className="a4-flex-safe">
                <h4 className="font-serif text-[11px] font-bold text-amber-200 uppercase">
                  1. Live Combined Name + D.O.B + Mobile Triad Synergy Audit
                </h4>
                <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400/50 text-emerald-300 font-mono font-bold text-[10px] a4-badge-wrap a4-numeric-wrap">
                  Triad {triadCompound} ➔ {triadSingle} ({triadPlanet.planet}) • {combinedTriadScore}% Synergy
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-[8.5px] a4-print-grid-2 a4-grid-safe">
                <div className="p-1.5 rounded bg-slate-950 border border-amber-500/25 a4-numeric-wrap">
                  <strong className="text-amber-300 block">Mulank ({m}) ↔ Mobile ({mobileAnalysis.singleDigit})</strong>
                  <span className="text-emerald-300 font-mono">{relMulankMobile} Relationship</span>
                </div>
                <div className="p-1.5 rounded bg-slate-950 border border-amber-500/25 a4-numeric-wrap">
                  <strong className="text-amber-300 block">Bhagyank ({b}) ↔ Mobile ({mobileAnalysis.singleDigit})</strong>
                  <span className="text-emerald-300 font-mono">{relBhagyankMobile} Relationship</span>
                </div>
                <div className="p-1.5 rounded bg-slate-950 border border-amber-500/25 a4-numeric-wrap">
                  <strong className="text-amber-300 block">Name ({nameAnalysis.chaldeanSingle}) ↔ Mobile ({mobileAnalysis.singleDigit})</strong>
                  <span className="text-emerald-300 font-mono">{relNameMobile} Relationship</span>
                </div>
                <div className="p-1.5 rounded bg-slate-950 border border-amber-500/25 a4-numeric-wrap">
                  <strong className="text-amber-300 block">Mulank ({m}) ↔ Name ({nameAnalysis.chaldeanSingle})</strong>
                  <span className="text-emerald-300 font-mono">{relMulankName} Relationship</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[8.8px] a4-print-grid-2 a4-grid-safe">
                <div className="p-1.5 rounded bg-emerald-950/30 border border-emerald-500/30 text-slate-200 a4-list-wrap">
                  <strong className="text-emerald-300 block">Combined Triad Supreme Business Sectors:</strong>
                  {combinedCareerProfile.perfectBusinesses.map((cb) => `${cb.field} (${cb.successRate}%)`).join(' • ')}
                </div>
                <div className="p-1.5 rounded bg-rose-950/30 border border-rose-500/30 text-slate-200 a4-list-wrap">
                  <strong className="text-rose-300 block">Combined Triad Sectors to Avoid:</strong>
                  {combinedCareerProfile.veryBadBusinesses.map((vb) => `${vb.field} (${vb.conflictPlanet})`).join(' • ')}
                </div>
              </div>
              <div className="p-1.5 rounded bg-amber-950/30 border border-amber-500/35 text-[8.8px] text-amber-100 a4-list-wrap">
                <strong className="text-amber-300">Combined Triad Favorable Executive &amp; Job Roles for &ldquo;{activeProfile.name}&rdquo;:</strong>{' '}
                {combinedCareerProfile.favorableProfessions.join(' • ')}
              </div>
            </div>

            {advMobile.exampleRecommendedNumbers.length === 0 &&
            !activeProfile.selectedMobileA &&
            !activeProfile.selectedMobileB ? (
              <div className="p-2.5 rounded-xl bg-emerald-950/30 border-2 border-emerald-500/45 space-y-1 text-[9.5px] a4-no-clip">
                <h4 className="font-serif text-[11px] font-bold text-emerald-300 uppercase">
                  ★ Perfect Mobile Number Frequency Result — No SIM Change Suggestion Required
                </h4>
                <p className="text-slate-200 leading-snug a4-numeric-wrap">
                  Your active mobile number <strong className="text-amber-200">{activeProfile.mobile}</strong> (Compound {advMobile.mobileCompound} ➔ Root {advMobile.mobileTotal} • {mobileAnalysis.overallScore}% Cosmic Harmony) is already in auspicious planetary alignment with your Mulank {m} and Bhagyank {b}. Only your complete Triad and Mobile frequency result is displayed — no new SIM suggestions are needed.
                </p>
              </div>
            ) : (
              <>
                {(() => {
                  const origMob = (activeProfile.originalMobile || activeProfile.mobile || '9876543210').trim();
                  const selMobA = (
                    activeProfile.selectedMobileA ||
                    advMobile.exampleRecommendedNumbers[0]?.number ||
                    `98${mPlanet.friendlyNumbers[0] || 5}651535${b}`
                  ).trim();
                  const selMobB = (
                    activeProfile.selectedMobileB ||
                    advMobile.exampleRecommendedNumbers[1]?.number ||
                    `98691656${m}6`
                  ).trim();
                  const origMobRes = analyzeMobileNumber(origMob, m, b);
                  const mobARes = analyzeMobileNumber(selMobA, m, b);
                  const mobBRes = analyzeMobileNumber(selMobB, m, b);

                  return (
                    <div className="p-2 rounded-xl bg-slate-900/95 border-2 border-amber-500/45 space-y-1 text-[8.4px] a4-no-clip">
                      <div className="a4-flex-safe border-b border-amber-500/25 pb-0.5">
                        <h4 className="font-serif text-[10px] font-bold text-amber-200 uppercase a4-numeric-wrap">
                          ★ 3-Way Mobile Comparison: Client Original Number vs Selected Number A &amp; B (Active: {activeProfile.mobile})
                        </h4>
                        <span className="font-mono text-emerald-300 font-bold a4-badge-wrap">
                          Cosmic Harmony Index % &amp; Losses vs Benefits
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 a4-print-grid-3 a4-grid-safe">
                        {[
                          { label: '1. Original Mobile', num: origMob, res: origMobRes, isOrig: true },
                          { label: '2. Selected Number A', num: selMobA, res: mobARes, isOrig: false },
                          { label: '3. Selected Number B', num: selMobB, res: mobBRes, isOrig: false },
                        ].map((item, idx) => {
                          const isCurrent = item.num === (activeProfile.mobile || '').trim();
                          return (
                            <div
                              key={idx}
                              className={`p-1.5 rounded-lg border space-y-0.5 a4-no-clip ${
                                isCurrent
                                  ? 'bg-emerald-950/40 border-emerald-400'
                                  : 'bg-slate-950 border-amber-500/25'
                              }`}
                            >
                              <div className="a4-flex-safe font-bold text-amber-200">
                                <span>{item.label}</span>
                                <span className="font-mono text-emerald-300 a4-numeric-wrap">
                                  Harmony: {item.res.overallScore}%
                                </span>
                              </div>
                              <div className="font-mono font-black text-white a4-numeric-wrap">
                                {item.num} ({item.res.compoundNumber}➔{item.res.singleDigit})
                              </div>
                              {item.isOrig ? (
                                <p className="text-rose-200 leading-tight a4-numeric-wrap">
                                  <strong>Loss / Drawback:</strong>{' '}
                                  {item.res.toxicPairsFound.length > 0
                                    ? `Negative pairs (${item.res.toxicPairsFound.map((tp) => tp.pair).join(', ')}) cause payment delays & stress.`
                                    : `Root ${item.res.singleDigit} gives ${item.res.overallScore}% Cosmic Harmony Index.`}
                                </p>
                              ) : (
                                <p className="text-emerald-200 leading-tight a4-no-clip">
                                  <strong>Benefit / Gain:</strong> Root {item.res.singleDigit} ({PLANETARY_PROFILES[item.res.singleDigit]?.planet}) boosts cashflow, authority &amp; client conversion ({item.res.overallScore}% Harmony).
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="p-2 rounded-xl bg-slate-900/95 border border-emerald-500/40 space-y-1.5 a4-no-clip">
                  <h4 className="font-serif text-[10px] font-bold text-emerald-300 uppercase">
                    2. Virtual Lucky SIM Architect — All 4 Life Goals Custom SIM Blueprints for {activeProfile.name}
                  </h4>
                  <div className="grid grid-cols-2 gap-1.5 text-[8.2px] a4-print-grid-2 a4-grid-safe">
                    {[
                      {
                        goal: '1. Business & Commercial Expansion SIM',
                        targetRoot: mPlanet.friendlyNumbers[0] || 5,
                        pairs: '56 • 65 • 51 • 15 • 35',
                        sample: `98${mPlanet.friendlyNumbers[0] || 5}651535${b}`,
                        benefit: 'Accelerates B2B inquiries, daily cash-flow turnover, digital marketing conversions & trade velocity.',
                      },
                      {
                        goal: '2. Wealth, Luxury & Asset Compounding SIM',
                        targetRoot: 6,
                        pairs: '69 • 96 • 61 • 16 • 56',
                        sample: `98691656${m}6`,
                        benefit: 'Attracts high-net-worth clientele, real-estate appreciation, luxury assets & Shukra-Kubera grace.',
                      },
                      {
                        goal: '3. Authority, Leadership & Government Fame SIM',
                        targetRoot: 1,
                        pairs: '19 • 91 • 13 • 31 • 15',
                        sample: `98193115${b}1`,
                        benefit: 'Strengthens Surya-Guru administrative command, executive promotions, tenders & public recognition.',
                      },
                      {
                        goal: '4. Family Peace, Healing & Spiritual Protection SIM',
                        targetRoot: 3,
                        pairs: '32 • 23 • 39 • 93 • 25',
                        sample: `98329325${m}3`,
                        benefit: 'Harmonizes domestic relationships, emotional intuition, consultation wisdom & ancestral blessings.',
                      },
                    ].map((sim, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-slate-950 border border-emerald-500/30 space-y-0.5 a4-no-clip">
                        <div className="a4-flex-safe font-bold text-amber-200">
                          <span>{sim.goal}</span>
                          <span className="font-mono text-emerald-300 a4-badge-wrap">Target Root {sim.targetRoot}</span>
                        </div>
                        <div className="text-sky-300 font-mono a4-numeric-wrap">
                          Power Pairs: {sim.pairs} | Blueprint: {sim.sample}
                        </div>
                        <p className="text-slate-300 leading-snug a4-no-clip">{sim.benefit}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        ),
      });

      // PAGE 8A (+ Conditional Page 8B only when >4 active chart yogas so there is zero sparse half-empty page)
      const shouldMergeYogasOnPage8A = advMobile.chartCombinations.length <= 4;
      pages.push({
        title: shouldMergeYogasOnPage8A
          ? 'Page 8A: Sacred 3×3 Square Lo-Shu Grid, Present Numbers Repetition Impact & Active Chart Yogas'
          : 'Page 8A: Sacred 3×3 Square Lo-Shu Grid & Present Numbers Repetition Impact',
        headImg: mobileLoShuGridArt,
        headLabel: '3×3 Lo-Shu Grid',
        content: (
          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-900/95 border-2 border-amber-500/45 space-y-2.5 min-w-0 a4-no-clip">
              <div className="flex justify-center">
                <div className="a4-loshu-grid-box w-80 min-h-[14rem] p-2 rounded-xl bg-slate-950 border-2 border-amber-400 shadow-xl grid grid-cols-3 grid-rows-3 gap-2 text-center font-mono a4-grid-safe">
                  {[
                    { num: 4, dir: 'SE', label: 'Rahu (Wealth)' },
                    { num: 9, dir: 'S', label: 'Mangal (Fame)' },
                    { num: 2, dir: 'SW', label: 'Chandra (Mind)' },
                    { num: 3, dir: 'E', label: 'Guru (Wisdom)' },
                    { num: 5, dir: 'C', label: 'Budh (Balance)' },
                    { num: 7, dir: 'W', label: 'Ketu (Intuition)' },
                    { num: 8, dir: 'NE', label: 'Shani (Assets)' },
                    { num: 1, dir: 'N', label: 'Surya (Career)' },
                    { num: 6, dir: 'NW', label: 'Shukra (Luxury)' },
                  ].map((cell) => {
                    const count = loShu.grid[cell.num] || 0;
                    return (
                      <div
                        key={cell.num}
                        className={`p-1.5 rounded-lg border flex flex-col items-center justify-between min-w-0 a4-no-clip ${
                          count > 0
                            ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                            : 'bg-slate-900/90 border-rose-500/35 text-slate-400'
                        }`}
                      >
                        <span className="text-[7.2px] font-bold text-amber-300 leading-none">
                          {cell.dir} [{cell.num}]
                        </span>
                        <div className="a4-loshu-digits text-[12px] font-black leading-tight my-0.5 w-full a4-numeric-cell">
                          {count > 0 ? (
                            <span className="text-emerald-300 a4-numeric-cell">{String(cell.num).repeat(count)}</span>
                          ) : (
                            <span className="text-rose-400 text-[8.5px]">MISSING</span>
                          )}
                        </div>
                        <div className="text-[7px] leading-tight a4-no-clip w-full">{cell.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 text-[9.2px] a4-list-wrap">
                <h5 className="font-serif text-[10.8px] font-bold text-amber-200 uppercase">
                  Present Numbers Repetition Impact in Birth Chart (Sepharial &amp; Lo-Shu Analysis)
                </h5>
                <div className="space-y-1.5 a4-list-wrap">
                  {advMobile.presentNumberReadings.map((pr) => (
                    <div key={pr.number} className="p-2 rounded-lg bg-slate-950 border border-amber-500/30 leading-snug a4-no-clip">
                      <strong className="text-emerald-300">
                        {pr.heading} ({pr.count}x in Grid):
                      </strong>{' '}
                      <span className="text-slate-200">{pr.description} {pr.repetitionNote || ''}</span>
                    </div>
                  ))}
                </div>
              </div>

              {shouldMergeYogasOnPage8A && advMobile.chartCombinations.length > 0 && (
                <div className="p-2 rounded-xl bg-emerald-950/25 border border-emerald-500/40 space-y-1.5 a4-no-clip">
                  <h5 className="font-serif text-[10.2px] font-bold text-emerald-300 uppercase">
                    Active 2-Digit &amp; 3-Digit Chart Combination Yogas for {activeProfile.name}
                  </h5>
                  <div className="grid grid-cols-2 gap-1.5 text-[8.6px] a4-print-grid-2 a4-grid-safe">
                    {advMobile.chartCombinations.map((y, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/35 text-emerald-100 leading-snug a4-no-clip">
                        <strong className="text-amber-200 block a4-numeric-wrap">
                          {idx + 1}. Active {y.type} ({y.combination} — {y.title}):
                        </strong>
                        <span className="a4-no-clip">{y.paragraphs.join(' ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ),
      });

      if (!shouldMergeYogasOnPage8A) {
        pages.push({
          title: 'Page 8B: All Active 2-Digit & 3-Digit Chart Combination Yogas',
          headImg: mobileLoShuGridArt,
          headLabel: 'Active Chart Yogas',
          content: (
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/90 border border-emerald-500/40 space-y-2.5 a4-no-clip">
                <h5 className="font-serif text-[11px] font-bold text-emerald-300 uppercase">
                  All Active 2-Digit &amp; 3-Digit Chart Combination Yogas for {activeProfile.name}
                </h5>
                <div className="grid grid-cols-2 gap-2.5 text-[9px] a4-print-grid-2 a4-grid-safe">
                  {advMobile.chartCombinations.map((y, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/35 text-emerald-100 leading-snug a4-no-clip">
                      <strong className="text-amber-200 block a4-numeric-wrap">
                        {idx + 1}. Active {y.type} ({y.combination} — {y.title}):
                      </strong>
                      <span className="a4-no-clip">{y.paragraphs.join(' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ),
        });
      }

      // PAGE 9 (Balanced Chunking up to 3 Missing Digits Per Page — eliminates 1-item sparse orphan pages)
      const missingRemediesList = advMobile.missingNumberRemedies || [];
      const missingChunks =
        missingRemediesList.length > 0 ? chunkBalanced(missingRemediesList, 3) : [[]];
      const missingTotalParts = missingChunks.length;
      missingChunks.forEach((missingChunk, chunkIdx) => {
        const mPart = chunkIdx + 1;
        pages.push({
          title: `Page 9${missingTotalParts > 1 ? ` (Part ${mPart} of ${missingTotalParts})` : ''}: Missing Karmic Numbers — Wear, Vastu, Sacred Rituals & Vedic Remedies`,
          headImg: mobileLoShuGridArt,
          headLabel: `Missing Digits${missingTotalParts > 1 ? ` (${mPart}/${missingTotalParts})` : ''}`,
          content: (
            <div className="space-y-2 text-xs">
              <div className="p-2 rounded-xl bg-slate-900/95 border border-rose-500/40 text-[8.8px] text-slate-200 a4-no-clip">
                <strong className="text-amber-300 uppercase a4-numeric-wrap">
                  Complete Missing Karmic Numbers Protocol ({missingRemediesList.map((mItem) => mItem.number).join(', ') || 'All Present'}){missingTotalParts > 1 ? ` — Part ${mPart} of ${missingTotalParts}` : ''}:
                </strong>{' '}
                Every missing digit in your Lo-Shu Grid represents a karmic lesson. Activate all pillars (1. Wear, 2. Vastu &amp; Feng Shui, 3. Sacred Rituals, 4. Sound Hz + Mantra &amp; Daan) below.
              </div>
              <div className="space-y-2 a4-list-wrap">
                {missingChunk.map((mr) => {
                  const dbRem = LO_SHU_VEDIC_REMEDIES_DB[mr.number];
                  return (
                    <div
                      key={mr.number}
                      className="p-2.5 rounded-xl bg-slate-950/95 border border-rose-500/35 text-[8.6px] space-y-1 a4-list-wrap"
                    >
                      <div className="a4-flex-safe font-bold text-amber-200 border-b border-rose-500/25 pb-1">
                        <span>
                          Missing Digit {mr.number} — {mr.planet} ({dbRem?.planet || mr.planet})
                        </span>
                        <span className="font-mono text-sky-300 a4-badge-wrap">
                          {dbRem?.direction || ''} • {dbRem?.element || ''}
                        </span>
                      </div>
                      {dbRem && (
                        <div className="text-rose-200 leading-snug">
                          <strong>Missing Impact:</strong> {dbRem.missingImpact}
                        </div>
                      )}
                      <div className="text-slate-200 leading-snug a4-list-wrap">
                        <strong>1. Wear:</strong> {mr.wear.join(' • ')} {dbRem ? `• ${dbRem.rudrakshaAndCrystal}` : ''}
                      </div>
                      <div className="text-emerald-300 leading-snug a4-list-wrap">
                        <strong>2. Vastu &amp; Feng Shui:</strong> {mr.vastuAndFengShui.join(' • ')}
                      </div>
                      <div className="text-amber-200 leading-snug a4-list-wrap">
                        <strong>3. Sacred Rituals:</strong> {mr.rituals.join(' • ')}
                      </div>
                      <div className="text-purple-200 font-mono leading-snug a4-numeric-wrap">
                        <strong>4. Sound Frequency (Hz):</strong> 🔊 {mr.soundFrequency}
                      </div>
                      {dbRem && (
                        <div className="text-sky-200 font-mono leading-snug a4-no-clip">
                          <strong>Mantra:</strong> {dbRem.beejMantra} ({dbRem.mantraProtocol}) | <strong>Daan:</strong> {dbRem.dailyKarmaAndDaan}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {mPart === missingTotalParts && !isHealerReport && (
                <div className="p-2 rounded-xl bg-amber-950/35 border border-amber-500/45 text-[8.5px] text-amber-100 leading-snug">
                  <strong className="text-amber-300 uppercase">Official Remedies Portal (www.tathastulight.com):</strong> Visit <strong className="text-emerald-300 font-mono">www.tathastulight.com</strong> for 100% genuine &amp; authentic Rudraksha, Crystals, Home Cleansing Material, Precious &amp; Semi-Precious Stones.
                </div>
              )}
            </div>
          ),
        });
      });

      // PAGE 10A: Complete 120-Year Classical Parashari Vimshottari Maha Dasha Timeline (All 9 Cycles on ONE Full Balanced Page)
      const activeVimshottari =
        advMobile.vimshottariDashaTimeline?.find((d) => d.isCurrent) ||
        advMobile.vimshottariDashaTimeline?.[0];
      const vimTimeline = advMobile.vimshottariDashaTimeline || [];

      pages.push({
        title: 'Page 10A: Complete 120-Year Classical Parashari Vimshottari Maha Dasha Timeline & Vedic Remedies',
        headImg: mobileLoShuGridArt,
        headLabel: '120-Yr Vimshottari Dasha',
        content: (
          <div className="space-y-2 text-xs">
            {advMobile.janmaNakshatraSummary && vimTimeline.length > 0 ? (
              <div className="p-2.5 rounded-xl bg-slate-900/95 border border-emerald-500/45 text-[8.5px] text-slate-200 space-y-2 a4-no-clip">
                <div className="a4-flex-safe border-b border-emerald-500/25 pb-1">
                  <strong className="text-emerald-300 uppercase a4-numeric-wrap">
                    A. 120-Year Classical Parashari Vimshottari Maha Dasha (Janma Nakshatra: {advMobile.janmaNakshatraSummary.nakshatra} Pada {advMobile.janmaNakshatraSummary.pada} • Moon {advMobile.janmaNakshatraSummary.moonDegreeSidereal.toFixed(2)}° • Lord: {advMobile.janmaNakshatraSummary.birthDashaLord})
                  </strong>
                  <span className="font-mono text-[8px] text-amber-300 a4-badge-wrap a4-numeric-wrap">
                    Birth Balance (Bhogya): {advMobile.janmaNakshatraSummary.birthDashaBalanceLabel}
                  </span>
                </div>
                {activeVimshottari && (
                  <div className="p-2 rounded-lg bg-emerald-950/60 border border-emerald-400/60 text-emerald-100 space-y-0.5 a4-numeric-wrap">
                    <div>
                      <strong className="text-amber-300">
                        ★ Present Active Astrological Vimshottari Maha Dasha:
                      </strong>{' '}
                      <strong>{activeVimshottari.planet} ({activeVimshottari.sanskritName})</strong> — {activeVimshottari.startDate} to {activeVimshottari.endDate} ({activeVimshottari.durationYears} Yrs) •{' '}
                      <strong className="text-emerald-300">
                        Harmony: {activeVimshottari.harmonyPercent}% ({activeVimshottari.harmonyVerdict})
                      </strong>
                      {activeVimshottari.activeAntardasha ? (
                        <span className="text-amber-200 font-semibold">
                          {' '}• Active Antardasha: {activeVimshottari.activeAntardasha}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[8.2px] text-amber-100/95 a4-no-clip">
                      <strong className="text-amber-300">Vedic Remedy:</strong> {activeVimshottari.remedy}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-1.5 a4-print-grid-3 a4-grid-safe text-[8px]">
                  {vimTimeline.map((vd, vIdx) => (
                    <div
                      key={vIdx}
                      className={`p-2 rounded-lg border space-y-0.5 a4-no-clip ${
                        vd.isCurrent
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : 'bg-slate-950 border-emerald-500/30 text-slate-200'
                      }`}
                    >
                      <div className="font-bold text-amber-200 a4-flex-safe">
                        <span>{vd.isCurrent ? '★ NOW: ' : `${vIdx + 1}. `}{vd.planet} (#{vd.dashaNumber})</span>
                        <span className="font-mono text-[7.4px] text-emerald-300 a4-badge-wrap a4-numeric-wrap">
                          {vd.harmonyPercent}% • {vd.durationYears}Y
                        </span>
                      </div>
                      <div className="font-mono text-[7.4px] text-sky-200 a4-numeric-wrap">{vd.startDate} – {vd.endDate}</div>
                      <div className="text-[7.6px] text-amber-100/90 leading-snug a4-no-clip">
                        <strong className="text-amber-300">Remedy:</strong> {vd.remedy}
                      </div>
                    </div>
                  ))}
                </div>
                {advMobile.vimshottariPastCycles && advMobile.vimshottariPastCycles.length > 0 && (
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-700 text-[8.2px] text-slate-300 font-mono a4-list-wrap a4-numeric-wrap">
                    <strong className="text-amber-200">Past Completed Astrological Cycles Since Birth:</strong>{' '}
                    {advMobile.vimshottariPastCycles
                      .map((p) => `${p.planet} (${p.startDate} – ${p.endDate})`)
                      .join(' • ')}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-900/95 border border-amber-500/40 text-amber-200 a4-no-clip">
                Birth Nakshatra Vimshottari Maha Dasha calculated directly from sidereal lunar coordinates for {activeProfile.name} (DOB: {activeProfile.dob}).
              </div>
            )}
          </div>
        ),
      });

      // PAGE 10B: 45-Year Vedic Numerology Progressive Maha Dasha Timeline (Single Full Page if <=6 cycles, else Balanced Even Split)
      const numDashaList = advMobile.dashaTimeline || [];
      const numDashaSplitIdx = numDashaList.length <= 6 ? numDashaList.length : Math.ceil(numDashaList.length / 2);
      const numDashaFirst = numDashaList.slice(0, numDashaSplitIdx);
      const numDashaRest = numDashaList.slice(numDashaSplitIdx);

      pages.push({
        title:
          numDashaRest.length > 0
            ? 'Page 10B: 45-Year Vedic Numerology Progressive Maha Dasha Timeline (Part 1: Active & Next Cycles)'
            : 'Page 10B: Complete 45-Year Vedic Numerology Progressive Maha Dasha Timeline',
        headImg: mobileLoShuGridArt,
        headLabel: numDashaRest.length > 0 ? '45-Yr Numerology Dasha (Pt 1)' : '45-Yr Numerology Dasha',
        content: (
          <div className="space-y-2 text-xs">
            <div className="p-2 rounded-xl bg-slate-900/95 border border-amber-500/40 text-[8.4px] text-slate-200 space-y-1.5 a4-no-clip">
              <div className="a4-numeric-wrap">
                <strong className="text-amber-300 uppercase">
                  B. 45-Year Vedic Numerology Progressive Maha Dasha Timeline — Starting from Present Active Cycle (DOB: {activeProfile.dob}):
                </strong>{' '}
                Begins with Mulank #{m} at birth (1→1y, 2→2y ... 9→9y = 45-Year Cycle). Starts directly from your <strong>★ Present Active Cycle</strong> (Dasha #{activeDasha?.dashaNumber} {activeDasha?.planet}, {activeDasha?.startDate} – {activeDasha?.endDate} • Harmony: {activeDasha?.harmonyPercent}%).
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[7.8px] a4-print-grid-3 a4-grid-safe">
                <div className="p-1.5 rounded bg-amber-500/20 border-2 border-amber-400 text-amber-100 a4-numeric-wrap">
                  <strong className="text-amber-300 uppercase block">★ 1. Present Active Cycle ({activeDasha?.harmonyPercent}%):</strong>
                  Dasha #{activeDasha?.dashaNumber} {activeDasha?.planet} ({activeDasha?.startDate} – {activeDasha?.endDate})
                  {activeDasha?.activeAntardasha ? ` • ${activeDasha.activeAntardasha}` : ''}
                </div>
                <div className="p-1.5 rounded bg-emerald-950/35 border border-emerald-500/40 text-emerald-200 a4-list-wrap a4-numeric-wrap">
                  <strong className="text-emerald-300 uppercase block">2. Upcoming Cycles:</strong>
                  {numDashaList
                    .filter((d) => !d.isCurrent)
                    .map((d) => `Dasha #${d.dashaNumber} (${d.harmonyPercent}% • ${d.startDate}–${d.endDate})`)
                    .join(' • ')}
                </div>
                <div className="p-1.5 rounded bg-slate-950 border border-slate-700 text-slate-300 a4-list-wrap a4-numeric-wrap">
                  <strong className="text-slate-200 uppercase block">3. Past Cycles:</strong>
                  {advMobile.pastDashaCycles && advMobile.pastDashaCycles.length > 0
                    ? advMobile.pastDashaCycles
                        .map((d) => `Dasha #${d.dashaNumber} (${d.startDate}–${d.endDate})`)
                        .join(' • ')
                    : 'Birth Cycle Currently Active'}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe">
              {numDashaFirst.map((md, idx) => (
                <div
                  key={idx}
                  className={`p-2 rounded-xl border text-[8.2px] space-y-1 a4-no-clip ${
                    md.isCurrent
                      ? 'bg-amber-500/20 border-2 border-amber-400 text-amber-100'
                      : 'bg-slate-950/95 border-emerald-500/30 text-slate-200'
                  }`}
                >
                  <div className="a4-flex-safe font-bold text-amber-200">
                    <span>
                      {md.isCurrent ? '★ 1. PRESENT ACTIVE' : `Cycle ${idx + 1}`}: Dasha #{md.dashaNumber} ({md.planet} • {md.durationYears}Y)
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[7.4px] a4-badge-wrap a4-numeric-wrap ${
                        md.isCurrent
                          ? 'bg-amber-400 text-slate-950 font-black'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      Harmony {md.harmonyPercent}% • {md.startDate}–{md.endDate}
                    </span>
                  </div>
                  <p className="leading-snug a4-no-clip">{md.paragraphs.join(' ')}</p>
                  <div className="text-[7.6px] text-amber-200/95 bg-slate-900/80 px-2 py-1 rounded border border-amber-500/25 a4-no-clip">
                    <strong className="text-amber-300">Vedic Remedy ({md.harmonyVerdict}):</strong> {md.remedy}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ),
      });

      if (numDashaRest.length > 0) {
        pages.push({
          title: 'Page 10B (Cont.): 45-Year Vedic Numerology Progressive Maha Dasha Timeline (Part 2: Future Cycles)',
          headImg: mobileLoShuGridArt,
          headLabel: '45-Yr Numerology Dasha (Pt 2)',
          content: (
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe">
                {numDashaRest.map((md, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl border text-[8.4px] space-y-1 bg-slate-950/95 border-emerald-500/30 text-slate-200 a4-no-clip"
                  >
                    <div className="a4-flex-safe font-bold text-amber-200">
                      <span>
                        Cycle {idx + numDashaSplitIdx + 1}: Dasha #{md.dashaNumber} ({md.planet} • {md.durationYears}Y)
                      </span>
                      <span className="px-1.5 py-0.5 rounded font-mono text-[7.4px] bg-emerald-950 text-emerald-300 border border-emerald-500/40 a4-badge-wrap a4-numeric-wrap">
                        Harmony {md.harmonyPercent}% • {md.startDate}–{md.endDate}
                      </span>
                    </div>
                    <p className="leading-snug a4-no-clip">{md.paragraphs.join(' ')}</p>
                    <div className="text-[7.8px] text-amber-200/95 bg-slate-900/80 px-2 py-1 rounded border border-amber-500/25 a4-no-clip">
                      <strong className="text-amber-300">Vedic Remedy ({md.harmonyVerdict}):</strong> {md.remedy}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ),
        });
      }
      trackModuleEnd('advanceMobileAudit', modStart_advanceMobileAudit);
    }

    // MODULE 3: 12-Month Monthly Forecast (4 Months Per Full Balanced Page) & 7-Day Weekly Forecast (2 Balanced Pages)
    if (selectedSections.forecast12Months) {
      const modStart_forecast12Months = trackModuleStart();
      for (let mOffset = 0; mOffset < reportDateRange.twelveMonths.length; mOffset += 4) {
        const chunkMonths = reportDateRange.twelveMonths.slice(mOffset, mOffset + 4);
        const startM = mOffset + 1;
        const endM = mOffset + chunkMonths.length;
        const partNo = Math.floor(mOffset / 4) + 1;
        pages.push({
          title: `Page 11.${partNo}: 12-Month Personalized Forecast — Months ${startM} to ${endM} (${reportDateRange.startFormatted} – ${reportDateRange.endFormatted})`,
          headImg: IMG_AUSPICIOUS_WHATSAPP,
          headLabel: `12M Forecast (M${startM}–M${endM})`,
          content: (
            <div className="space-y-2 text-xs">
              <div className="p-2 rounded-xl bg-slate-900/90 border border-amber-500/35 text-[8.8px] text-slate-200 leading-snug">
                <strong className="text-amber-300 uppercase block mb-0.5">
                  Months {startM} to {endM} Planetary &amp; Pranic Roadmap ({reportDateRange.startFormatted} – {reportDateRange.endFormatted}):
                </strong>
                Calculated from Mulank {m} ({mPlanet.planet}) &amp; Bhagyank {b} ({bPlanet.planet}) — includes monthly planetary harmony %, key karmic challenges, auspicious windows, and personalized Vedic remedies.
              </div>
              <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe items-stretch">
                {chunkMonths.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-xl bg-slate-950/92 border border-amber-500/30 flex flex-col justify-between gap-1 text-[8.4px] a4-no-clip"
                  >
                    <div className="space-y-1 a4-no-clip">
                      <div className="a4-flex-safe border-b border-amber-500/20 pb-0.5">
                        <span className="font-bold text-amber-200 text-[9.5px] leading-tight">{item.monthLabel}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono text-[7.6px] font-bold a4-badge-wrap a4-numeric-wrap border ${
                            item.harmonyPercent >= 82
                              ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                              : item.harmonyPercent >= 68
                              ? 'bg-amber-950/80 border-amber-500/50 text-amber-200'
                              : 'bg-rose-950/80 border-rose-500/50 text-rose-200'
                          }`}
                        >
                          {item.harmonyPercent}% • {item.harmonyVerdict}
                        </span>
                      </div>
                      <div className="a4-flex-safe text-[8px]">
                        <span className="text-emerald-300 font-semibold">
                          PM #{item.personalMonthNum} • {item.rulingPlanet}
                        </span>
                        <span className="font-mono text-amber-400 a4-numeric-wrap">{item.periodRange}</span>
                      </div>
                      <p className="text-slate-200 leading-snug a4-no-clip">{item.forecastSummary}</p>
                      <div className="p-1.5 rounded bg-rose-950/35 border border-rose-500/30 text-rose-200 leading-snug a4-no-clip">
                        <strong className="text-rose-300">Challenges:</strong> {item.challenges}
                      </div>
                      <div className="p-1.5 rounded bg-emerald-950/35 border border-emerald-500/30 text-emerald-200 leading-snug a4-no-clip">
                        <strong className="text-emerald-300">Remedy:</strong> {item.remedy}
                      </div>
                    </div>
                    <div className="pt-1 border-t border-slate-800 a4-flex-safe text-[7.6px] text-sky-300 font-mono a4-numeric-wrap">
                      <span>{item.moonPhaseDates}</span>
                      <span className="text-amber-300">Lucky: {item.luckyDays}</span>
                    </div>
                  </div>
                ))}
              </div>
              {partNo === 2 && (
                <div className="p-2 rounded-xl bg-emerald-950/25 border border-emerald-500/35 text-[8.4px] text-emerald-200 leading-snug">
                  <strong>Shukla Purnima &amp; Monthly Sankalpa Remedy (Months 1–8):</strong> On every Purnima window listed above, light a cow-ghee lamp in the North-East corner at sunset, chant <strong className="text-amber-200">"{mPlanet.beejMantra}"</strong> 108 times, and offer white sweets or grain charity.
                </div>
              )}
              {partNo === 3 && (
                <div className="p-2 rounded-xl bg-amber-950/30 border border-amber-500/35 text-[8.4px] text-amber-100 leading-snug">
                  <strong>Annual Wealth &amp; Protection Siddha Protocol (Months 9–12):</strong> Keep an energized Bhojpatra or copper <strong className="text-emerald-300">{bPlanet.planet} Yantra</strong> in your locker/wallet and recite <strong className="text-amber-200">"{bPlanet.beejMantra}"</strong> + <strong className="text-emerald-300">"{mPlanet.beejMantra}"</strong> (108x) daily before starting work.
                </div>
              )}
            </div>
          ),
        });
      }

      const sevenDayForecastItems = [
        {
          day: 'Sunday (Ravivar — Surya / Sun • Color: Ruby Gold)',
          window: 'Shubh: 08:15 AM – 12:15 PM | Avoid Rahu: 04:30 PM – 06:00 PM',
          career: 'Peak day for government approvals, executive authority decisions & leadership pitches.',
          love: 'Honour father/elders; avoid ego clashes in domestic discussions.',
          vitality: 'Solar plexus & heart vitality; practice 15 mins morning sunlight pranayama.',
          mantra: 'Om Hram Hreem Hroum Sah Suryaya Namah (108x) • Offer Surya Arghya at Sunrise',
        },
        {
          day: 'Monday (Somvar — Chandra / Moon • Color: Pearl White)',
          window: 'Shubh: 09:00 AM – 11:45 AM | Avoid Rahu: 07:30 AM – 09:00 AM',
          career: 'Auspicious for liquid cash flow, public relations, hospitality & creative planning.',
          love: 'Deep emotional bonding, maternal blessings & domestic tranquility.',
          vitality: 'Hydration & mental calm; drink water from a silver vessel.',
          mantra: 'Om Shram Shreem Shroum Sah Chandraya Namah (108x) • Shiva Jalabhishek',
        },
        {
          day: 'Tuesday (Mangalvar — Mangal / Mars • Color: Coral Red)',
          window: 'Shubh: 10:30 AM – 01:30 PM | Avoid Rahu: 03:00 PM – 04:30 PM',
          career: 'Ideal for land/property inspection, engineering, debt recovery & bold execution.',
          love: 'Channel passion constructively; avoid impulsive speech with spouse.',
          vitality: 'High muscular stamina & blood circulation; avoid spicy food at night.',
          mantra: 'Om Kram Kreem Kroum Sah Bhaumaya Namah (108x) • Recite Hanuman Chalisa',
        },
        {
          day: 'Wednesday (Budhvar — Budh / Mercury • Color: Emerald Green)',
          window: 'Shubh: 09:15 AM – 12:00 PM | Avoid Rahu: 12:00 PM – 01:30 PM',
          career: 'Best day for commercial contracts, banking, accounting, IT/software & trade.',
          love: 'Clear, joyful communication & resolving misunderstandings.',
          vitality: 'Nervous system & throat chakra balance; walk barefoot on green grass.',
          mantra: 'Om Bram Breem Broum Sah Budhaya Namah (108x) • Offer Durva to Lord Ganesha',
        },
        {
          day: 'Thursday (Guruvar — Brihaspati / Jupiter • Color: Saffron Yellow)',
          window: 'Shubh: 07:30 AM – 11:30 AM | Avoid Rahu: 01:30 PM – 03:00 PM',
          career: 'Supreme Siddha day for gold/wealth investments, education, advisory & expansion.',
          love: 'Auspicious for marriage talks, family rituals & mentor blessings.',
          vitality: 'Liver & metabolic harmony; apply Kesar/Haldi tilak on forehead.',
          mantra: 'Om Gram Greem Groum Sah Gurave Namah (108x) • Chana Dal & Yellow Cloth Daan',
        },
        {
          day: 'Friday (Shukravar — Shukra / Venus • Color: Diamond White/Pink)',
          window: 'Shubh: 08:30 AM – 10:30 AM | Avoid Rahu: 10:30 AM – 12:00 PM',
          career: 'Favorable for vehicle purchase, jewelry, fashion, media & luxury commerce.',
          love: 'Peak romantic harmony, spouse gifts & relationship healing.',
          vitality: 'Reproductive & hormonal balance; use natural rose/sandalwood attar.',
          mantra: 'Om Dram Dreem Droum Sah Shukraya Namah (108x) • Recite Sri Suktam at Sandhya',
        },
        {
          day: 'Saturday (Shanivar — Shani / Saturn • Color: Royal Navy Blue)',
          window: 'Shubh: 11:30 AM – 02:30 PM | Avoid Rahu: 09:00 AM – 10:30 AM',
          career: 'Dedicated to machinery, long-term real estate, audits, staff welfare & discipline.',
          love: 'Practice patience, loyalty & karmic forgiveness within the family.',
          vitality: 'Joint, bone & grounding care; light sesame oil lamp under Peepal tree.',
          mantra: 'Om Pram Preem Proum Sah Shanaischaraya Namah (108x) • Til Oil Deepdaan at Sunset',
        },
      ];

      pages.push({
        title: 'Page 13: Complete 7-Day Weekly Per-Day Planetary Rhythm (Sunday to Saturday) with Vedic Mantra Chants',
        headImg: IMG_AUSPICIOUS_WHATSAPP,
        headLabel: '7-Day Planetary Rhythm',
        content: (
          <div className="space-y-1.5 text-xs a4-compact-7day">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-[9px] text-amber-100 leading-snug">
              <strong>7-Day Per-Day Planetary Rhythm — Complete Sunday to Saturday Guide ({reportDateRange.startFormatted} – {reportDateRange.endFormatted}):</strong> Complete Career/Wealth, Love/Family, and Health/Vitality guidance with auspicious Muhurat windows and Vedic Planetary Beej Mantras on one unified sheet.
            </div>
            <div className="space-y-1.5">
              {sevenDayForecastItems.map((d, idx) => (
                <div key={idx} className="p-1.5 rounded-xl bg-slate-950/95 border border-amber-500/30 text-[8.4px] space-y-0.5 a4-no-clip">
                  <div className="a4-flex-safe a4-7day-title font-bold text-amber-200 border-b border-amber-500/20 pb-0.5">
                    <span>{idx + 1}. {d.day}</span>
                    <span className="font-mono text-emerald-300 text-[8px] a4-numeric-wrap">{d.window}</span>
                  </div>
                  <div className="text-slate-200 a4-no-clip leading-snug">
                    <strong>Career:</strong> {d.career} | <strong>Love:</strong> {d.love} | <strong>Vitality:</strong> {d.vitality}
                  </div>
                  <div className="text-amber-300 font-mono text-[8px] a4-no-clip leading-snug">🕉️ {d.mantra}</div>
                </div>
              ))}
            </div>
          </div>
        ),
      });
      trackModuleEnd('forecast12Months', modStart_forecast12Months);
    }

    // MODULE 4: Audited Life Path Calendar — Best Upcoming Muhurat Timings in Next 12 Months (Balanced 5–6 Events Per Full Page)
    if (selectedSections.auditedCalendar12Months) {
      const modStart_auditedCalendar12Months = trackModuleStart();
      const eventChunks = chunkBalanced(bestEvents12M.events12M, 6);
      let runningEvOffset = 0;
      eventChunks.forEach((evChunk, chunkIdx) => {
        const evOffset = runningEvOffset;
        runningEvOffset += evChunk.length;
        const evPart = chunkIdx + 1;
        const evStartNo = evOffset + 1;
        const evEndNo = evOffset + evChunk.length;
        pages.push({
          title: `Page 14.${evPart}: Best Upcoming Muhurat Timings in Next 12 Months (Part ${evPart}: Events ${evStartNo}–${evEndNo})`,
          headImg: planetaryTransitsArt,
          headLabel: `12M Muhurats (Pt ${evPart})`,
          content: (
            <div className="space-y-2 text-xs">
              <div className="p-2 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-[8.8px] text-emerald-100 leading-snug">
                <strong>Vedic Astrology 12-Month Event Muhurat Calendar (Part {evPart} — Events {evStartNo} to {evEndNo}):</strong> Calculated from <strong>{reportDateRange.startFormatted}</strong> through <strong>{reportDateRange.endFormatted}</strong> for {activeProfile.name}'s Janma Rashi (<strong>{astro.rashi}</strong>), Nakshatra (<strong>{astro.nakshatra}</strong>), Mulank {m}, and Bhagyank {b}.
              </div>

              <div className="a4-table-wrap rounded-xl border border-amber-500/40 bg-slate-950/95">
                <table className="w-full table-fixed border-collapse text-left text-[8.2px]">
                  <thead>
                    <tr className="bg-amber-950/70 text-amber-200 border-b border-amber-500/40">
                      <th className="w-[20%] py-1.5 px-1.5 font-bold">Life Event &amp; Category</th>
                      <th className="w-[25%] py-1.5 px-1.5 font-bold">Best Date, Window, Choghadiya &amp; Avoid Rahu</th>
                      <th className="w-[29%] py-1.5 px-1.5 font-bold">Nakshatra Yoga &amp; Astrological Reason</th>
                      <th className="w-[26%] py-1.5 px-1.5 font-bold">Backup Dates &amp; Pre-Event Mantra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {evChunk.map((ev, idx) => (
                      <tr key={ev.id} className="align-top">
                        <td className="py-1.5 px-1.5 font-bold text-amber-200 a4-no-clip">
                          <div>{evOffset + idx + 1}. {ev.title}</div>
                          <div className="text-[7.5px] text-slate-400 font-normal">{ev.category}</div>
                        </td>
                        <td className="py-1.5 px-1.5 font-mono a4-numeric-wrap space-y-0.5">
                          <div className="text-emerald-300 font-bold">{ev.bestUpcomingDate}</div>
                          <div className="text-sky-300 text-[7.5px]">{ev.bestTimeWindow}</div>
                          <div className="text-amber-200 text-[7.5px]">{ev.choghadiyaAndHora}</div>
                          <div className="text-rose-300 text-[7.5px]">Avoid Rahu: {ev.rahuKaalToAvoid}</div>
                        </td>
                        <td className="py-1.5 px-1.5 text-slate-200 leading-snug a4-no-clip">
                          <div className="text-amber-300 font-semibold text-[7.5px] mb-0.5">{ev.nakshatraYoga}</div>
                          {ev.vedicAstrologyReason}
                        </td>
                        <td className="py-1.5 px-1.5 a4-list-wrap">
                          <div className="text-amber-300 font-mono text-[7.5px] a4-numeric-wrap">
                            <strong>Alt:</strong> {ev.secondaryUpcomingDates.join(' • ')}
                          </div>
                          <div className="text-emerald-200 text-[7.5px] mt-0.5 leading-snug">
                            <strong>Mantra:</strong> {ev.mantraAndDhikrBeforeEvent}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ),
        });
      });
      trackModuleEnd('auditedCalendar12Months', modStart_auditedCalendar12Months);
    }

    // MODULE 5: All 5 Planetary Transits (Dedicated Page) & Complete 12-Month Lunar Phases (4 Months Per Spacious Page)
    if (selectedSections.transitsAndMoon12Months) {
      const modStart_transitsAndMoon12Months = trackModuleStart();
      pages.push({
        title: `Page 16A: All 5 Major Planetary Transits (Navagraha Gochar) for ${astro.rashi} (${astro.nakshatra})`,
        headImg: planetaryTransitsArt,
        headLabel: 'Navagraha Gochar Transits',
        content: (
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-900/90 border border-indigo-500/40 space-y-2.5">
              <h4 className="font-serif text-[11px] font-bold text-amber-200 uppercase">
                All 5 Major Planetary Transits (Navagraha Gochar) for {astro.rashi} ({astro.nakshatra})
              </h4>
              <div className="grid grid-cols-2 gap-2.5 a4-print-grid-2 a4-grid-safe">
                {CELESTIAL_TRANSITS.map((tr, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-indigo-500/30 text-[8.6px] space-y-1 a4-no-clip">
                    <div className="a4-flex-safe font-bold text-amber-200 border-b border-indigo-500/20 pb-0.5">
                      <span>{tr.planet} in {tr.sign}</span>
                      <span className="font-mono text-sky-300 a4-badge-wrap">{tr.impactLevel}</span>
                    </div>
                    <div className="text-[8px] font-mono text-slate-400 a4-numeric-wrap">{tr.startDate} ➔ {tr.endDate}</div>
                    <p className="text-slate-200 leading-snug">{tr.summary}</p>
                    <div className="text-emerald-300 font-semibold">Remedy: {tr.recommendation}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });

      for (let lOffset = 0; lOffset < lunar12Months.length; lOffset += 6) {
        const lunarChunk = lunar12Months.slice(lOffset, lOffset + 6);
        const lPart = Math.floor(lOffset / 6) + 1;
        const lStart = lOffset + 1;
        const lEnd = lOffset + lunarChunk.length;
        const isLastLunarPart = lOffset + 6 >= lunar12Months.length;
        pages.push({
          title: `Page 16.${lPart + 1}: 12-Month Purnima / Amavasya / Ekadashi & Parallel Astro Remedies (Months ${lStart}–${lEnd})`,
          headImg: planetaryTransitsArt,
          headLabel: `Lunar Phases (M${lStart}–M${lEnd})`,
          content: (
            <div className="space-y-2.5 text-xs">
              <div className="a4-table-wrap rounded-xl border border-amber-500/40 bg-slate-950/95">
                <div className="a4-flex-safe bg-amber-950/60 px-2.5 py-1.5 border-b border-amber-500/35">
                  <h4 className="font-serif text-[10.5px] font-bold text-amber-200 uppercase">
                    Complete 12-Month Shukla Purnima / Krishna Amavasya / Ekadashi &amp; Remedies (Months {lStart}–{lEnd})
                  </h4>
                  <span className="text-[8.5px] font-mono text-emerald-300 font-bold a4-numeric-wrap">
                    {reportDateRange.startFormatted} – {reportDateRange.endFormatted}
                  </span>
                </div>
                <table className="w-full table-fixed border-collapse text-left text-[8.4px]">
                  <thead>
                    <tr className="bg-slate-900 text-amber-300 border-b border-amber-500/30">
                      <th className="w-[16%] py-1.5 px-1.5 font-bold">Month &amp; Ruler</th>
                      <th className="w-[26%] py-1.5 px-1.5 font-bold">Purnima, Amavasya &amp; Ekadashi</th>
                      <th className="w-[29%] py-1.5 px-1.5 font-bold">Vedic Astrological Prediction</th>
                      <th className="w-[29%] py-1.5 px-1.5 font-bold">Parallel Vedic Remedy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {lunarChunk.map((mp) => (
                      <tr key={mp.monthIndex} className="align-top">
                        <td className="py-1.5 px-1.5 font-bold text-amber-200 a4-no-clip">
                          <div>{mp.monthLabel}</div>
                          <div className="text-[7.5px] font-mono text-sky-300 mt-0.5">{mp.rulingPlanet}</div>
                        </td>
                        <td className="py-1.5 px-1.5 font-mono text-[7.8px] a4-numeric-wrap space-y-0.5">
                          <div className="text-amber-100"><strong>Purnima:</strong> {mp.shuklaPurnima}</div>
                          <div className="text-rose-200"><strong>Amavasya:</strong> {mp.krishnaAmavasya}</div>
                          <div className="text-emerald-200"><strong>Ekadashi:</strong> {mp.shuklaEkadashi} • {mp.krishnaEkadashi}</div>
                        </td>
                        <td className="py-1.5 px-1.5 text-slate-200 leading-snug a4-no-clip">
                          {mp.astrologicalPrediction}
                        </td>
                        <td className="py-1.5 px-1.5 text-emerald-300 leading-snug a4-no-clip">
                          {mp.parallelRemedy}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {isLastLunarPart && (
                <div className="grid grid-cols-3 gap-2 text-[8.8px] a4-print-grid-3">
                  <div className="p-2 rounded-xl bg-slate-900/95 border border-amber-500/35">
                    <strong className="text-amber-300 block">Shukla Purnima Siddhi Vidhi:</strong>
                    <span className="text-slate-200">
                      Offer raw milk &amp; Akshat Arghya to Chandra Dev at moonrise, light a cow-ghee lamp in North-East, and chant "{mPlanet.beejMantra}" 108x.
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/95 border border-rose-500/35">
                    <strong className="text-rose-300 block">Krishna Amavasya Pitru Kavach:</strong>
                    <span className="text-slate-200">
                      Perform Pitru Tarpan at noon, light a sesame oil lamp under a Peepal tree at sunset, and donate black sesame &amp; grains.
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/95 border border-emerald-500/35">
                    <strong className="text-emerald-300 block">Ekadashi Sri Hari Sankalpa:</strong>
                    <span className="text-slate-200">
                      Observe Sattvic diet on Shukla &amp; Krishna Ekadashi, offer Tulsi leaves to Lord Vishnu, and recite "Om Namo Bhagavate Vasudevaya" 108x.
                    </span>
                  </div>
                </div>
              )}
            </div>
          ),
        });
      }
      trackModuleEnd('transitsAndMoon12Months', modStart_transitsAndMoon12Months);
    }

    // MODULE 6: Daily Vedic Mantras (Page 18A) & Complete 9-Planet Navagraha Table (Page 18B)
    if (selectedSections.dailyMantras) {
      const modStart_dailyMantras = trackModuleStart();
      pages.push({
        title: 'Page 18A: All 4 Daily Time-Phase Vedic Mantras (Mala, Mudra, Sound Frequency & Meaning)',
        headImg: chakraHealingArt,
        headLabel: 'Daily Vedic Mantras',
        content: (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5 a4-print-grid-2 a4-grid-safe">
              {[
                {
                  slot: `1. Brahma Muhurat / Sunrise (05:30–07:30 AM) — Mulank ${m} (${mPlanet.planet})`,
                  sanskrit: SANSKRit_BEEJ_DEVANAGARI[m]?.devanagari || '',
                  mantra: mPlanet.beejMantra,
                  soundHz: mPlanet.soundFrequencyHz || '126.22 Hz & 528 Hz',
                  malaMudra: `108x • Rudraksha / Ruby Mala • Gyan or Surya Mudra • Face East`,
                  meaning: `Invokes ${mPlanet.deity} & ${mPlanet.planet} solar prana for health, authority, and decision clarity.`,
                },
                {
                  slot: `2. Midday Abhijit Muhurat (11:45 AM–12:35 PM) — Bhagyank ${b} (${bPlanet.planet})`,
                  sanskrit: SANSKRit_BEEJ_DEVANAGARI[b]?.devanagari || '',
                  mantra: bPlanet.beejMantra,
                  soundHz: bPlanet.soundFrequencyHz || '183.58 Hz & 852 Hz',
                  malaMudra: `27x or 108x • Sphatik / Tulsi Mala • Prana or Kubera Mudra • Face North-East`,
                  meaning: `Activates ${bPlanet.deity} & ${bPlanet.planet} destiny grace for commercial wealth and career breakthroughs.`,
                },
                {
                  slot: `3. Evening Sandhya Kaal (06:00–07:30 PM) — Active ${activeDasha.planet} Maha Dasha & Rashi (${astro.rashi})`,
                  sanskrit: SANSKRit_BEEJ_DEVANAGARI[activeDasha.dashaNumber]?.devanagari || '',
                  mantra: `${activeDashaPlanet.beejMantra} • ${rashiLordPlanet.beejMantra}`,
                  soundHz: activeDashaPlanet.soundFrequencyHz || '221.23 Hz & 639 Hz',
                  malaMudra: `108x • Chandan / Rudraksha Mala • Dhyana Mudra • Face North`,
                  meaning: `Harmonizes your active ${activeDasha.planet} Maha Dasha (${activeDasha.startDate}–${activeDasha.endDate}) and Janma Rashi (${astro.rashi}).`,
                },
                {
                  slot: `4. Night Shayan Kaal (09:30–10:30 PM) — Navagraha & Rahu Kaal Protection Kavach`,
                  sanskrit: `ॐ ब्रह्मा मुरारिस्त्रिपुरांतकारी भानुः शशी भूमिसुतो बुधश्च ।`,
                  mantra: `${panchang.todayBeejMantra} • Om Namo Bhagavate Vasudevaya`,
                  soundHz: `432 Hz Cosmic Tuning & 528 Hz Pranic Shield`,
                  malaMudra: `27x • Rudraksha Mala • Apana Mudra • Before Sleep`,
                  meaning: `Clears subconscious psychic fatigue, shields all 9 Chakras from Rahu Kaal (${panchang.rahuKaalWindow.start}–${panchang.rahuKaalWindow.end}) & Gochar friction.`,
                },
              ].map((mCard, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-950 border border-amber-500/35 text-[8.8px] flex flex-col justify-between gap-1.5 h-full text-left"
                >
                  <div className="space-y-1.5">
                    <div className="text-[8.6px] uppercase text-amber-300 font-bold leading-snug border-b border-amber-500/25 pb-1">
                      {mCard.slot}
                    </div>
                    <div className="text-amber-100 font-serif text-[10px] leading-snug">{mCard.sanskrit}</div>
                    <div className="font-serif font-bold text-emerald-300 text-[9.5px] leading-snug">{mCard.mantra}</div>
                    <div className="text-sky-300 font-mono text-[8.2px] leading-snug">{mCard.malaMudra}</div>
                    <p className="text-slate-200 leading-snug">{mCard.meaning}</p>
                  </div>
                  <div className="mt-auto pt-1 border-t border-purple-500/30 a4-flex-safe">
                    <span className="text-[7.6px] uppercase tracking-wider text-purple-300 font-bold">
                      Sound Frequency (Hz)
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-purple-950 border border-purple-500/50 text-purple-100 font-mono text-[8px] font-bold a4-badge-wrap a4-numeric-wrap">
                      🔊 {mCard.soundHz}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ),
      });

      pages.push({
        title: 'Page 18B: Complete 9-Planet (Navagraha) Vedic Beej Mantra, Sound Hz, Deity & Gemstone Table',
        headImg: chakraHealingArt,
        headLabel: '9-Planet Navagraha Table',
        content: (
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-900/90 border border-amber-500/35 space-y-2 a4-no-clip">
              <h4 className="font-serif text-[11px] font-bold text-amber-200">
                Complete 9-Planet (Navagraha) Vedic Beej Mantra, Sound Frequency (Hz), Deity, Gemstone &amp; Lucky Day Table
              </h4>
              <div className="grid grid-cols-3 gap-2 a4-print-grid-3 a4-grid-safe items-stretch">
                {Object.values(PLANETARY_PROFILES).map((p) => (
                  <div
                    key={p.number}
                    className="p-2 rounded-lg bg-slate-950 border border-amber-500/25 text-[8.4px] flex flex-col justify-between gap-1 h-full a4-no-clip"
                  >
                    <div className="space-y-1 a4-no-clip">
                      <div className="font-bold text-amber-200 leading-snug">
                        #{p.number} {p.planet} ({p.sanskritName}) • {p.deity}
                      </div>
                      <div className="text-emerald-300 font-serif leading-snug">{p.beejMantra}</div>
                      <div className="text-slate-200 leading-snug a4-list-wrap">
                        Stone: {p.gemstone} • Days: {p.luckyDays.join(', ')} • Color: {p.luckyColor}
                      </div>
                    </div>
                    <div className="mt-auto pt-1 border-t border-purple-500/25 text-purple-200 font-mono text-[7.8px] font-semibold a4-numeric-wrap">
                      🔊 {p.soundFrequencyHz || '432 Hz'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });
      trackModuleEnd('dailyMantras', modStart_dailyMantras);
    }

    // MODULE 7: Vedic Yoga, Pranayama, Visual Posture Diagrams & 7-Day Weekly Planner
    if (selectedSections.yogaAndPranayama) {
      const modStart_yogaAndPranayama = trackModuleStart();
      const galleryAsanas = yogaPlan.dailyAsanas.slice(0, 6);
      pages.push({
        title: `Page 18A: Vedic Yoga & Pranayama Blueprint — Visual Posture Gallery, Breathing & Health Remedies`,
        headImg: chakraHealingArt,
        headLabel: 'Yoga & Pranayama',
        content: (
          <div className="space-y-1.5 text-xs">
            <div className="p-1.5 rounded-xl bg-slate-900/95 border border-emerald-500/40 text-[8.3px] text-slate-200 space-y-0.5 a4-no-clip">
              <div className="a4-flex-safe font-bold text-amber-200">
                <span>
                  Vedic Chikitsa-Jyotish Yoga &amp; Pranayama Blueprint for {activeProfile.name}
                </span>
                <span className="font-mono text-emerald-300 a4-badge-wrap">
                  {yogaPlan.primaryChakra} • {yogaPlan.secondaryChakra}
                </span>
              </div>
              <p className="leading-snug text-slate-300">{yogaPlan.dominantDoshaConstitution}</p>
              <div className="text-amber-300 font-mono text-[7.6px] a4-list-wrap">
                <strong>Selected Health Focus:</strong>{' '}
                {yogaPlan.selectedHealthConcerns.length > 0
                  ? yogaPlan.selectedHealthConcerns.map((hc) => hc.label).join(' • ')
                  : 'General Pranic Vitality & 9-Chakra Harmony'}
              </div>
            </div>

            <div className="space-y-1">
              <h5 className="font-serif text-[9.5px] font-bold text-amber-200 uppercase">
                1. Visual Yoga Posture Card Gallery (Birth Chart &amp; Selected Health Prescriptions — All {galleryAsanas.length} Asanas)
              </h5>
              <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe items-stretch">
                {galleryAsanas.map((asana, idx) => (
                  <div
                    key={asana.id}
                    className="p-1.5 rounded-xl bg-slate-950/95 border border-amber-500/30 text-[7.5px] flex gap-2 items-start h-full a4-no-clip"
                  >
                    <YogaPostureIllustration
                      diagramType={asana.diagramType}
                      chakraColor={asana.chakraColor}
                      className="w-14 h-14 shrink-0"
                    />
                    <div className="space-y-0.5 min-w-0 flex-1 text-left a4-no-clip">
                      <div className="font-bold text-amber-200 leading-tight">
                        {idx + 1}. {asana.sanskritName} ({asana.englishName})
                      </div>
                      <div className="text-emerald-300 font-mono text-[7.1px] a4-numeric-wrap">
                        {asana.durationOrReps} • {asana.targetChakra}
                      </div>
                      <div className="text-sky-200 leading-tight">{asana.astrologicalReason}</div>
                      <div className="text-slate-300 leading-tight a4-list-wrap">
                        <strong>Steps:</strong> {asana.stepByStepAlignment.slice(0, 2).join(' ')}
                      </div>
                      <div className="text-amber-200 leading-tight a4-list-wrap">
                        <strong>Benefits:</strong> {asana.therapeuticBenefits.join(' • ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });

      pages.push({
        title: `Page 18A (Cont.): Prescribed Daily Pranayama Breathing & Hasta Mudra Protocols`,
        headImg: chakraHealingArt,
        headLabel: 'Pranayama & Mudras',
        content: (
          <div className="space-y-3 text-xs">
            <div className="space-y-2">
              <h5 className="font-serif text-[11px] font-bold text-emerald-300 uppercase">
                2. Prescribed Daily Pranayama Breathing &amp; Hasta Mudra Protocols
              </h5>
              <div className="grid grid-cols-1 gap-2.5 a4-list-wrap">
                {yogaPlan.dailyPranayamas.map((prana, idx) => (
                  <div
                    key={prana.id}
                    className="p-2.5 rounded-xl bg-slate-950/95 border border-emerald-500/30 text-[8.8px] space-y-1 a4-no-clip"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PranayamaIllustration
                        diagramType={prana.diagramType}
                        className="w-12 h-12 shrink-0"
                      />
                      <div className="min-w-0 flex-1 a4-no-clip">
                        <div className="font-bold text-amber-200">
                          {idx + 1}. {prana.sanskritName}
                        </div>
                        <div className="text-[8.2px] text-emerald-300 font-mono a4-numeric-wrap">
                          {prana.roundsAndDuration} • Ratio: {prana.breathingRatio} • {prana.mudraAndBandha}
                        </div>
                      </div>
                    </div>
                    <p className="text-slate-200 leading-snug a4-no-clip">{prana.stepByStepTechnique.join(' ')}</p>
                    <div className="text-amber-300 font-mono text-[8.2px] a4-no-clip">
                      Mantra: {prana.beejMantra}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });

      pages.push({
        title: `Page 18B: 7-Day Weekly Vedic Yoga & Pranayama Planner (Vara-Jyotish Schedule) & Dietary Sadhana`,
        headImg: chakraHealingArt,
        headLabel: '7-Day Yoga Planner',
        content: (
          <div className="space-y-2 text-xs">
            <div className="a4-table-wrap rounded-xl border border-amber-500/40 bg-slate-950/95">
              <div className="a4-flex-safe bg-amber-950/60 px-2.5 py-1 border-b border-amber-500/35">
                <h4 className="font-serif text-[10px] font-bold text-amber-200 uppercase">
                  7-Day Weekly Yoga &amp; Pranayama Schedule (Tailored to Mulank {m}, Bhagyank {b} &amp; {astro.rashi})
                </h4>
                <span className="text-[8px] font-mono text-emerald-300 font-bold a4-badge-wrap">
                  Daily Practice Tracker
                </span>
              </div>
              <table className="w-full table-fixed border-collapse text-left text-[8px]">
                <thead>
                  <tr className="bg-slate-900 text-amber-300 border-b border-amber-500/30">
                    <th className="w-[18%] py-1 px-1.5 font-bold">Day &amp; Planet</th>
                    <th className="w-[26%] py-1 px-1.5 font-bold">Morning Yoga Asanas</th>
                    <th className="w-[26%] py-1 px-1.5 font-bold">Pranayama &amp; Mudra</th>
                    <th className="w-[30%] py-1 px-1.5 font-bold">Focus Area, Mantra &amp; Synergy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-200">
                  {yogaPlan.weeklyPlanner.map((dayItem, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-1.5 px-1.5 font-bold text-amber-200 a4-no-clip">
                        <div>☐ {dayItem.dayName}</div>
                        <div className="text-[7.2px] text-sky-300 font-mono">{dayItem.hindiDay} • {dayItem.rulingPlanet}</div>
                      </td>
                      <td className="py-1.5 px-1.5 a4-list-wrap">
                        {dayItem.morningAsanas.map((ma, mIdx) => (
                          <div key={mIdx} className="text-emerald-300 font-semibold">
                            • {ma.sanskritName} ({ma.duration})
                          </div>
                        ))}
                      </td>
                      <td className="py-1.5 px-1.5 a4-no-clip">
                        <div className="font-bold text-amber-100">{dayItem.pranayamaPractice.name} ({dayItem.pranayamaPractice.rounds})</div>
                        <div className="text-[7.2px] text-sky-300">{dayItem.mudraAndMantra.mudra}</div>
                      </td>
                      <td className="py-1.5 px-1.5 a4-no-clip space-y-0.5">
                        <div className="text-slate-200">{dayItem.themeTitle} — {dayItem.personalChartSynergy}</div>
                        <div className="text-amber-300 font-mono text-[7.2px]">{dayItem.mudraAndMantra.mantra}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-2 rounded-xl bg-emerald-950/25 border border-emerald-500/35 text-[8.8px] text-slate-200 space-y-1 a4-no-clip">
              <strong className="text-emerald-300 uppercase block">
                Ayurvedic Dinacharya, Pranic Hydration &amp; Yoga Sadhana Rules for {activeProfile.name}:
              </strong>
              <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe">
                {yogaPlan.ayurvedicAharaTips.map((tip, idx) => (
                  <div key={idx} className="p-1.5 rounded bg-slate-950/90 border border-emerald-500/25 text-[8.2px] a4-no-clip">
                    ✓ {tip}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });
      trackModuleEnd('yogaAndPranayama', modStart_yogaAndPranayama);
    }

    // MODULE 8: Complete Partner Milan (Groom & Bride Natal Table + Visual Ashtakoot + All 9 Chakras + Couple Ratna)
    if (selectedSections.partnerMilanChakras) {
      const modStart_partnerMilanChakras = trackModuleStart();
      // PAGE 19: Groom & Bride Complete Natal Details + Visual Ashtakoot Guna Milan Chart Box + Marital Name Harmonizer
      pages.push({
        title: `Page 19: Partner Milan — Groom (${groomProfile.name}) & Bride (${brideProfile.name}) Details & Ashtakoot Guna Milan Chart`,
        headImg: IMG_PARTNER_FAMILY,
        headLabel: 'Ashtakoot Milan Chart',
        content: (
          <div className="space-y-1.5 text-xs">
            <div className="p-2 rounded-xl bg-slate-900/95 border border-amber-500/40 a4-table-wrap">
              <div className="a4-flex-safe mb-1">
                <h4 className="font-serif text-[10.5px] font-bold text-amber-200 uppercase">
                  1. Groom ({groomProfile.name}) &amp; Bride ({brideProfile.name}) Complete Birth &amp; Astrological Details
                </h4>
                <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400/50 text-emerald-300 font-mono font-bold text-[9.5px] a4-badge-wrap a4-numeric-wrap">
                  Total Ashtakoot Score: {partnerMilan.totalPoints}/36 Gunas ({partnerMilan.overallPercentage}%) • {partnerMilan.verdict}
                </span>
              </div>
              <table className="w-full table-fixed text-left border-collapse text-[8.2px]">
                <thead>
                  <tr className="bg-amber-950/60 text-amber-200 border-b border-amber-500/30">
                    <th className="w-[22%] py-1 px-1.5 font-bold">Parameter</th>
                    <th className="w-[39%] py-1 px-1.5 font-bold text-amber-300">Groom (Male): {groomProfile.name}</th>
                    <th className="w-[39%] py-1 px-1.5 font-bold text-rose-300">Bride (Female): {brideProfile.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 bg-slate-950/90 text-slate-200">
                  <tr>
                    <td className="py-0.5 px-1.5 font-semibold text-amber-400">Name &amp; Namank</td>
                    <td className="py-0.5 px-1.5 font-mono a4-numeric-wrap">{groomProfile.name} (Comp {groomNameAnalysis.totalChaldeanCompound} ➔ Root {groomNameAnalysis.chaldeanSingle})</td>
                    <td className="py-0.5 px-1.5 font-mono a4-numeric-wrap">{brideProfile.name} (Comp {brideNameAnalysis.totalChaldeanCompound} ➔ Root {brideNameAnalysis.chaldeanSingle})</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-1.5 font-semibold text-amber-400">DOB, Time &amp; Place</td>
                    <td className="py-0.5 px-1.5 font-mono a4-numeric-wrap">{groomProfile.dob} • {formatTime12HourAmPm(groomProfile.tob)} • {groomProfile.pob}</td>
                    <td className="py-0.5 px-1.5 font-mono a4-numeric-wrap">{brideProfile.dob} • {formatTime12HourAmPm(brideProfile.tob)} • {brideProfile.pob}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-1.5 font-semibold text-amber-400">Mulank &amp; Bhagyank</td>
                    <td className="py-0.5 px-1.5 a4-numeric-wrap">Mulank {partnerMilan.p1Mulank} ({groomMulankPlanet.planet}) • Bhagyank {partnerMilan.p1Bhagyank} ({groomBhagyankPlanet.planet})</td>
                    <td className="py-0.5 px-1.5 a4-numeric-wrap">Mulank {partnerMilan.p2Mulank} ({brideMulankPlanet.planet}) • Bhagyank {partnerMilan.p2Bhagyank} ({brideBhagyankPlanet.planet})</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-1.5 font-semibold text-amber-400">Rashi, Sun &amp; Nakshatra</td>
                    <td className="py-0.5 px-1.5 text-emerald-300 a4-no-clip">{partnerMilan.p1Astrology.rashi} (Sun: {partnerMilan.p1Astrology.sunSign}) • {partnerMilan.p1Astrology.nakshatra} (Pada {partnerMilan.p1Astrology.pada})</td>
                    <td className="py-0.5 px-1.5 text-emerald-300 a4-no-clip">{partnerMilan.p2Astrology.rashi} (Sun: {partnerMilan.p2Astrology.sunSign}) • {partnerMilan.p2Astrology.nakshatra} (Pada {partnerMilan.p2Astrology.pada})</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* HIGHLIGHTED ENEMY NUMBERS (MULANK / BHAGYANK) & ENEMY PLANETS (RASHI LORD) BOX */}
            {(() => {
              const pEnemy = analyzeEnemyNumbersAndPlanets(
                groomProfile.name,
                partnerMilan.p1Mulank,
                partnerMilan.p1Bhagyank,
                partnerMilan.p1Astrology.rashi,
                brideProfile.name,
                partnerMilan.p2Mulank,
                partnerMilan.p2Bhagyank,
                partnerMilan.p2Astrology.rashi,
                'partner'
              );
              return (
                <div
                  className={`p-2 rounded-xl border-2 text-[8px] space-y-1 a4-no-clip ${
                    pEnemy.hasEnemyClash
                      ? 'bg-rose-950/55 border-rose-500/75'
                      : 'bg-emerald-950/30 border-emerald-500/45'
                  }`}
                >
                  <div className="a4-flex-safe">
                    <strong className={`uppercase text-[8.4px] ${pEnemy.hasEnemyClash ? 'text-rose-200' : 'text-emerald-200'}`}>
                      {pEnemy.hasEnemyClash ? '⚠ ' : '✓ '}Enemy Numbers (Mulank / Bhagyank) &amp; Enemy Planets (Rashi Lord) Highlight:
                    </strong>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[7.6px] a4-badge-wrap ${
                        pEnemy.hasEnemyClash
                          ? 'bg-rose-600 text-white'
                          : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                      }`}
                    >
                      {pEnemy.severityLabel}
                    </span>
                  </div>
                  <div className="text-slate-200 leading-snug">{pEnemy.plainSummary}</div>
                  {pEnemy.clashes.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5 a4-print-grid-2 a4-grid-safe">
                      {pEnemy.clashes.map((cl, idx) => (
                        <div key={idx} className="p-1.5 rounded-lg bg-slate-950/90 border border-rose-500/45 space-y-0.5">
                          <div className="font-bold text-rose-300 text-[7.5px] uppercase">{cl.category}</div>
                          <div className="font-mono text-amber-200 font-bold text-[7.6px]">{cl.pairBadge}</div>
                          <div className="text-slate-200 leading-snug">{cl.laymanImpact}</div>
                          <div className="text-emerald-200 leading-snug">
                            <strong>Remedy:</strong> {cl.simpleRemedy}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Exact 7-Column Ashtakoot Guna Milan Summary Box */}
            <div className="p-2 rounded-xl bg-slate-900/95 border border-amber-500/40 a4-table-wrap">
              <div className="a4-flex-safe mb-1">
                <h4 className="font-serif text-[10.5px] font-bold text-amber-200 uppercase">
                  2. Ashtakoot Koota (Dimension) + Marital Domain + Max Gunas + Obtained Gunas + Visual Guna Milan Chart + Verdict
                </h4>
                <span className="text-[8px] font-mono text-amber-300 a4-numeric-wrap">
                  18+ Gunas = Auspicious • 24+ = Very Good • 28+ = Uttam Milan
                </span>
              </div>
              <table className="w-full table-fixed text-left border-collapse text-[8px]">
                <thead>
                  <tr className="bg-amber-950/70 text-amber-200 border-b border-amber-500/30">
                    <th className="w-[5%] py-1 px-1 font-bold text-center">#</th>
                    <th className="w-[22%] py-1 px-1.5 font-bold">Ashtakoot Koota (Dimension)</th>
                    <th className="w-[22%] py-1 px-1.5 font-bold">Marital Domain</th>
                    <th className="w-[9%] py-1 px-1 font-bold text-center">Max Gunas</th>
                    <th className="w-[11%] py-1 px-1 font-bold text-center">Obtained Gunas</th>
                    <th className="w-[18%] py-1 px-1.5 font-bold">Visual Guna Milan Chart</th>
                    <th className="w-[13%] py-1 px-1 font-bold text-center">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 bg-slate-950/90 text-slate-200">
                  {partnerMilan.dimensions.map((dim, idx) => {
                    const pct = Math.round((dim.obtainedPoints / Math.max(1, dim.maxPoints)) * 100);
                    return (
                      <tr key={idx}>
                        <td className="py-1 px-1 text-center font-mono font-bold text-amber-400">{idx + 1}</td>
                        <td className="py-1 px-1.5 font-bold text-amber-100">
                          {dim.name} <span className="text-amber-300/80 font-normal">({dim.sanskritName})</span>
                        </td>
                        <td className="py-1 px-1.5 text-slate-300">{dim.description}</td>
                        <td className="py-1 px-1 text-center font-mono text-slate-300">{dim.maxPoints}</td>
                        <td className="py-1 px-1 text-center font-mono font-extrabold text-amber-300">{dim.obtainedPoints}</td>
                        <td className="py-1 px-1.5">
                          <div className="flex items-center gap-1">
                            <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 75
                                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                    : pct >= 50
                                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                                    : 'bg-gradient-to-r from-rose-500 to-orange-400'
                                }`}
                                style={{ width: `${Math.max(8, pct)}%` }}
                              />
                            </div>
                            <span className="font-mono text-[7.5px] text-amber-200 w-7 text-right">{pct}%</span>
                          </div>
                        </td>
                        <td className="py-1 px-1 text-center">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[7px] font-bold uppercase ${
                              dim.verdict === 'Excellent'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : dim.verdict === 'Good'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            }`}
                          >
                            {dim.verdict}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-amber-950/60 border-t-2 border-amber-500/40 font-bold text-amber-100">
                    <td colSpan={3} className="py-1 px-1.5 uppercase text-amber-200">
                      Total Ashtakoot Guna Milan Score ({groomProfile.name} &amp; {brideProfile.name})
                    </td>
                    <td className="py-1 px-1 text-center font-mono">36</td>
                    <td className="py-1 px-1 text-center font-mono text-emerald-300 text-[9.5px]">{partnerMilan.totalPoints}</td>
                    <td className="py-1 px-1.5">
                      <div className="flex items-center gap-1">
                        <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden border border-amber-500/40">
                          <div
                            className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-300 rounded-full"
                            style={{ width: `${Math.max(10, partnerMilan.overallPercentage)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[8px] text-amber-200 w-7 text-right">{partnerMilan.overallPercentage}%</span>
                      </div>
                    </td>
                    <td className="py-1 px-1 text-center">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[7px] uppercase">
                        {partnerMilan.totalPoints >= 18 ? 'Shubh Milan' : 'Remedy Req.'}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* 9-Chakra Harmony Overall Score & Chakras Needing Remedies Box (Directly below Ashtakoot Score) */}
            {(() => {
              const pInsights = buildPartnerMilanHarmonyInsights(
                partnerMilan,
                groomProfile.name,
                brideProfile.name
              );
              return (
                <div className="p-2 rounded-xl bg-purple-950/35 border border-purple-400/50 a4-flex-safe text-[8.2px] a4-no-clip">
                  <div className="min-w-0 flex-1 a4-list-wrap">
                    <strong className="text-purple-200 uppercase block text-[8.5px]">
                      9-Chakra Harmony Overall Score ({groomProfile.name} &amp; {brideProfile.name})
                    </strong>
                    <span className="text-slate-200">
                      {pInsights.chakrasNeedingRemediesCount > 0
                        ? `Chakras Needing Remedies (${pInsights.chakrasNeedingRemediesCount} / 9): ${pInsights.chakrasNeedingRemediesNames.join(', ')}`
                        : 'All 9 Chakras are naturally balanced and harmonious.'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 a4-badge-wrap">
                    <span className="px-2 py-1 rounded-lg bg-slate-950 border border-purple-400/50 text-amber-200 font-mono font-black text-[9.5px] a4-numeric-wrap">
                      {pInsights.overallNineChakraScore}% Harmony
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-rose-950/80 border border-rose-400/50 text-rose-200 font-mono font-bold text-[8.5px] a4-numeric-wrap">
                      {pInsights.chakrasNeedingRemediesCount} / 9 Chakras Need Remedies
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Width-Wise 3-Column Marital Name Vibration Harmonizer */}
            <div className="grid grid-cols-3 gap-1.5 text-[8px] a4-print-grid-3 a4-grid-safe">
              {partnerMilan.perfectNameSuggestions.slice(0, 2).map((item, idx) => (
                <div
                  key={idx}
                  className={`p-1.5 rounded-xl bg-slate-950/95 border text-slate-200 a4-no-clip ${
                    idx === 0 ? 'border-amber-500/30' : 'border-rose-500/30'
                  }`}
                >
                  <strong className={`${idx === 0 ? 'text-amber-300' : 'text-rose-300'} uppercase block`}>
                    {item.partnerLabel}: {item.suggestedPerfectName}
                  </strong>
                  Natal: {item.currentName} ➔ Comp {item.compound} (Root {item.root} • {item.title}) — {item.maritalBenefit}
                </div>
              ))}
              <div className="p-1.5 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-emerald-100 a4-no-clip">
                <strong className="text-emerald-300 uppercase block">Joint Couple Resonance Verdict:</strong>
                {partnerMilan.summary}
              </div>
            </div>
          </div>
        ),
      });

      // PAGE 19B (Split into 2 spacious pages of 4 Kootas each for comfortable handwritten readability)
      for (let kOffset = 0; kOffset < partnerMilan.dimensions.length; kOffset += 4) {
        const kChunk = partnerMilan.dimensions.slice(kOffset, kOffset + 4);
        const kPart = Math.floor(kOffset / 4) + 1;
        const kTotalParts = Math.ceil(partnerMilan.dimensions.length / 4);
        pages.push({
          title: `Page 19B-${kPart}: Partner Milan — Ashtakoot Koota Diagnostics & Remedies (Kootas ${kOffset + 1}–${kOffset + kChunk.length} • Part ${kPart} of ${kTotalParts})`,
          headImg: IMG_PARTNER_FAMILY,
          headLabel: `Kootas ${kOffset + 1}–${kOffset + kChunk.length}`,
          content: (
            <div className="space-y-2 text-xs a4-koota-enlarged flex flex-col flex-1">
              <div className="p-2.5 rounded-xl bg-slate-900/95 border border-amber-500/40 text-[10px] text-slate-200 a4-no-clip">
                <strong className="text-amber-300 uppercase">
                  Ashtakoot Koota Deep Analysis &amp; Groom/Bride Remedies ({groomProfile.name} &amp; {brideProfile.name}) — Kootas {kOffset + 1} to {kOffset + kChunk.length}:
                </strong>{' '}
                Personalized Groom, Bride &amp; Joint Vedic remedies with sound frequencies.
              </div>
              <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe flex-1 items-stretch content-stretch">
                {kChunk.map((dim, localIdx) => {
                  const idx = kOffset + localIdx;
                  const pct = Math.round((dim.obtainedPoints / Math.max(1, dim.maxPoints)) * 100);
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-950/95 border border-amber-500/40 text-[10px] flex flex-col justify-between gap-1.5 h-full a4-no-clip"
                    >
                      <div className="space-y-1.5">
                        <div className="a4-flex-safe a4-koota-title font-bold text-amber-200 border-b border-amber-500/25 pb-1">
                          <span>
                            Koota {idx + 1}: {dim.name} ({dim.sanskritName})
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono text-[9px] a4-badge-wrap a4-numeric-wrap">
                            {dim.obtainedPoints}/{dim.maxPoints} Gunas ({pct}%) • {dim.verdict}
                          </span>
                        </div>
                        <div className="a4-flex-safe text-amber-300/95 font-semibold">
                          <span>Domain: {dim.description}</span>
                          {dim.soundFrequencyHz && (
                            <span className="text-purple-300 font-mono text-[9px] a4-numeric-wrap">🔊 {dim.soundFrequencyHz}</span>
                          )}
                        </div>
                        <p className="text-slate-200 leading-snug">{dim.detailedAnalysis}</p>
                        <div className="text-emerald-300 leading-snug">
                          <strong>Vedic Koota Remedy:</strong> {dim.remedy}
                        </div>
                      </div>
                      <div className="space-y-1.5 mt-auto pt-1 border-t border-amber-500/20">
                        <div className="grid grid-cols-2 gap-1.5 text-[9.2px] a4-print-grid-2 a4-grid-safe">
                          <div className="p-1.5 rounded bg-sky-950/40 border border-sky-500/30 text-sky-200">
                            <strong className="text-sky-300">Groom ({groomProfile.name}):</strong> {dim.groomRemedy}
                          </div>
                          <div className="p-1.5 rounded bg-rose-950/40 border border-rose-500/30 text-rose-200">
                            <strong className="text-rose-300">Bride ({brideProfile.name}):</strong> {dim.brideRemedy}
                          </div>
                        </div>
                        <div className="p-1.5 rounded bg-emerald-950/35 border border-emerald-500/30 text-emerald-200 text-[9.2px]">
                          <strong className="text-emerald-300">Joint Couple Practice:</strong> {dim.bothRemedy}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ),
        });
      }

      // PAGES 20–21 (3 Chakras per Full Balanced Page across 3 pages — zero 1-chakra sparse orphan page)
      for (let cOffset = 0; cOffset < partnerMilan.chakraChallenges.length; cOffset += 3) {
        const cChunk = partnerMilan.chakraChallenges.slice(cOffset, cOffset + 3);
        const cPart = Math.floor(cOffset / 3) + 1;
        const cTotalParts = Math.ceil(partnerMilan.chakraChallenges.length / 3);
        const isLastChakraPage = cOffset + 3 >= partnerMilan.chakraChallenges.length;
        const rangeLabel =
          cChunk.length === 1
            ? `Chakra ${cOffset + 1}`
            : `Chakras ${cOffset + 1}–${cOffset + cChunk.length}`;

        pages.push({
          title: `Page 20-${cPart}: Partner Milan — 9-Chakra Marital Diagnostics, Aura Scan & Remedies (${rangeLabel} • Part ${cPart} of ${cTotalParts})`,
          headImg: IMG_PARTNER_FAMILY,
          headLabel: `${rangeLabel} Diagnostics`,
          content: (
            <div className="space-y-1.5 text-xs">
              <div className="space-y-1.5">
                {cChunk.map((ch, localIdx) => {
                  const idx = cOffset + localIdx;
                  return (
                    <div
                      key={idx}
                      className="p-2 rounded-xl bg-slate-950/95 border border-amber-500/40 text-[8.6px] leading-snug flex flex-col justify-between gap-1 text-left a4-no-clip"
                    >
                      <div className="space-y-1 a4-no-clip">
                        <div className="a4-flex-safe items-start border-b border-amber-500/30 pb-0.5">
                          <div className="min-w-0 flex-1">
                            <div className="font-serif font-bold text-amber-200 text-[10.5px] leading-tight">
                              {idx + 1}. {ch.chakraName}
                            </div>
                            <div className="text-[8px] text-amber-400/95 font-mono mt-0.5">
                              {ch.sanskritName} • {ch.element} • Carrier: {ch.affectedPartner}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[8px] font-bold a4-badge-wrap a4-numeric-wrap border ${
                              ch.alignmentScore >= 75
                                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                                : ch.alignmentScore >= 55
                                ? 'bg-amber-950/80 border-amber-500/50 text-amber-200'
                                : 'bg-rose-950/80 border-rose-500/50 text-rose-200'
                            }`}
                          >
                            {ch.alignmentScore}% • {ch.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe">
                          <div className="text-slate-200">
                            <strong className="text-amber-300">Post-Marriage Challenge:</strong> {ch.postMarriageIssue}
                          </div>
                          <div className="text-slate-300">
                            <strong className="text-sky-300">Diagnosis:</strong> {ch.fortuneReadingDiagnosis}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 pt-0.5 border-t border-slate-800 a4-print-grid-2 a4-grid-safe">
                          <div className="text-slate-200">
                            <strong className="text-sky-300">Groom ({groomProfile.name}):</strong> {ch.groomChallengeDetail}
                          </div>
                          <div className="text-slate-200">
                            <strong className="text-pink-300">Bride ({brideProfile.name}):</strong> {ch.brideChallengeDetail}
                          </div>
                        </div>

                        <div className="p-1.5 rounded-lg bg-slate-900/90 border border-emerald-500/30 space-y-0.5">
                          <div className="text-sky-200">
                            <strong>Groom Remedy:</strong> {ch.groomRemedy}
                          </div>
                          <div className="text-pink-200">
                            <strong>Bride Remedy:</strong> {ch.brideRemedy}
                          </div>
                          <div className="text-emerald-300">
                            <strong>Joint Remedy:</strong> {ch.bothRemedy}
                          </div>
                        </div>
                      </div>

                      <div className="pt-0.5 border-t border-amber-500/25 grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono text-[8px] text-amber-200 a4-grid-safe">
                        <div className="a4-numeric-wrap">
                          <strong className="text-purple-300">Sound:</strong> 🔊 {ch.soundFrequencyHz || (idx >= 5 ? '852 Hz' : '528 Hz')}
                        </div>
                        <div>
                          <strong className="text-sky-300">Crystal:</strong> {ch.healingCrystal}
                        </div>
                        <div className="col-span-2">
                          <strong className="text-emerald-300">Mantra:</strong> {ch.beejMantra} • <strong className="text-amber-300">Aura Scan:</strong> {ch.auraScanRemedy}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isLastChakraPage && (
                  <div className="p-2 rounded-xl bg-amber-950/30 border-2 border-amber-500/45 text-[8.5px] text-amber-100 space-y-1 text-left a4-no-clip">
                    <strong className="text-amber-300 uppercase block border-b border-amber-500/30 pb-0.5 text-[9.5px]">
                      10. Master Marital Compatibility Summary &amp; Bedroom Vastu Shield ({groomProfile.name} &amp; {brideProfile.name}):
                    </strong>
                    <p className="leading-snug">{partnerMilan.summary}</p>
                    <p className="text-emerald-300 leading-snug">
                      <strong>Couple Vastu &amp; Crystal Prescription:</strong> Keep a pair of natural Rose Quartz and Pyrite crystals in the South-West corner of the master bedroom, sleep with heads towards South, and chant your joint Sahasrara Mantra together every Friday evening.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ),
        });
      }

      // PAGE 21B: Partner Milan — Relationship Harmony Verdict & Groom's Full Step-by-Step Precious Stone Guide
      pages.push({
        title: `Page 21B: Partner Milan — Relationship Harmony Verdict & Groom (${groomProfile.name}) Precious Stone Guide`,
        headImg: IMG_PARTNER_FAMILY,
        headLabel: 'Groom Harmony Ratna',
        content: (
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-900/95 border border-amber-500/40 a4-flex-safe a4-no-clip">
              <div className="min-w-0 flex-1">
                <h4 className="font-serif text-[10.5px] font-bold text-amber-200 uppercase">
                  Precious Stone Recommendation for Relationship Harmony (Bride &amp; Groom)
                </h4>
                <p className="text-[8.2px] text-slate-300 mt-0.5">
                  Prescribed according to Vedic Sidereal Astrology (Janma Rashi, 7th House Kalatra/Mangalya Karaka, 36-Guna Ashtakoot Milan &amp; 9-Chakra Bio-Field Diagnostics).
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-serif text-[8.5px] font-bold a4-badge-wrap">
                Who Needs To Wear: {partnerRatnaRec.whoNeedsItBadge}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950/90 border border-amber-500/35 text-[8.5px] text-slate-200 leading-relaxed a4-no-clip">
              <strong className="text-amber-300 uppercase block text-[8px] mb-0.5">
                Vedic Astrological Harmony Verdict (Bride vs Groom Requirement):
              </strong>
              {partnerRatnaRec.whoNeedsItSummary}
            </div>

            {(() => {
              const rec = partnerRatnaRec.groomStone;
              return (
                <div className="p-3 rounded-xl bg-slate-950/95 border border-amber-500/45 text-[8.6px] space-y-2 a4-no-clip">
                  <div className="a4-flex-safe">
                    <span className="px-2 py-0.5 rounded font-bold uppercase text-[7.8px] border bg-amber-500/20 text-amber-200 border-amber-500/40 a4-badge-wrap">
                      {rec.priorityBadge}
                    </span>
                    <span className="font-mono text-amber-300 font-bold text-[8.2px] a4-badge-wrap">
                      Planet: {rec.ratna.planet} ({rec.ratna.sanskritPlanet})
                    </span>
                  </div>

                  <div className="a4-no-clip">
                    <div className="font-serif text-[10.2px] font-bold text-amber-100 leading-tight">
                      {rec.purposeTitle}
                    </div>
                    <div className="text-[8px] text-amber-300/85 mt-0.5">{rec.purposeSubtitle}</div>
                  </div>

                  <div className="p-2 rounded-lg bg-slate-900 border border-amber-500/30 space-y-0.5 a4-no-clip">
                    <div className="a4-flex-safe">
                      <strong className="text-emerald-300 text-[9.5px]">
                        Primary Stone: {rec.ratna.primaryGem} ({rec.ratna.sanskritGem})
                      </strong>
                      <span className="font-mono text-amber-200 text-[8.2px] font-bold a4-badge-wrap a4-numeric-wrap">
                        {rec.idealRattiRange} ({rec.idealCaratRange})
                      </span>
                    </div>
                    <div className="text-sky-200 text-[8.2px] a4-list-wrap">
                      <strong>Substitute Stone (Upratna):</strong> {rec.ratna.upratna}
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-slate-900/90 border border-amber-500/20 text-slate-200 leading-snug a4-no-clip">
                    <strong className="text-amber-300 uppercase block text-[7.8px]">
                      How It Creates Relationship &amp; Marital Harmony:
                    </strong>
                    {rec.astrologicalReason}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe">
                    <div className="p-1.5 rounded bg-slate-900 border border-amber-500/25">
                      <strong className="text-amber-400 uppercase block text-[7.4px]">
                        1. Which Finger &amp; Hand to Wear
                      </strong>
                      <span className="text-amber-100 font-bold block">{rec.wearingHandAndFinger}</span>
                      <span className="text-slate-400 text-[7.4px]">Chakra: {rec.ratna.chakra}</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-amber-500/25">
                      <strong className="text-amber-400 uppercase block text-[7.4px]">
                        2. In Which Metal &amp; Setting
                      </strong>
                      <span className="text-amber-100 font-bold block">{rec.ratna.metal}</span>
                      <span className="text-slate-400 text-[7.4px]">Open-back touching skin</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-amber-500/25">
                      <strong className="text-emerald-400 uppercase block text-[7.4px]">
                        3. Auspicious Day, Time &amp; Nakshatra
                      </strong>
                      <span className="text-emerald-200 font-bold block">{rec.dayAndMuhurat}</span>
                      <span className="text-slate-400 text-[7.4px]">{rec.pakshaAndNakshatra}</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-amber-500/25">
                      <strong className="text-sky-400 uppercase block text-[7.4px]">
                        4. Panchamrit Purification Liquid
                      </strong>
                      <span className="text-sky-200 font-bold block">{rec.purificationIngredients}</span>
                      <span className="text-slate-400 text-[7.4px]">Soak 21–30 mins before sunrise</span>
                    </div>
                  </div>

                  <div className="p-2 rounded bg-amber-950/35 border border-amber-500/35">
                    <strong className="text-amber-400 uppercase block text-[7.4px]">
                      5. Prana-Pratishtha Beej Mantra (Chant 108 Times Before Wearing)
                    </strong>
                    <span className="font-serif font-bold text-amber-100 text-[9px]">{rec.beejMantra}</span>
                  </div>

                  <div className="p-2 rounded bg-emerald-950/25 border border-emerald-500/30 space-y-0.5">
                    <strong className="text-emerald-300 uppercase block text-[7.6px]">
                      Complete Step-by-Step Wearing Ritual (Ratna Dharan Vidhi):
                    </strong>
                    {rec.howToWearStepByStep.map((st, sIdx) => (
                      <div key={sIdx} className="text-slate-200 leading-snug text-[8px]">
                        • {st}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        ),
      });

      // PAGE 21C: Partner Milan — Bride's Full Step-by-Step Precious Stone Guide, Couple Strengths, Frictions, Rudraksha & Bedroom Crystal Synergy
      pages.push({
        title: `Page 21C: Partner Milan — Bride (${brideProfile.name}) Precious Stone Guide, Couple Strengths, Rudraksha & Bedroom Synergy`,
        headImg: IMG_PARTNER_FAMILY,
        headLabel: 'Bride Ratna & Synergy',
        content: (
          <div className="space-y-2 text-xs">
            {(() => {
              const rec = partnerRatnaRec.brideStone;
              return (
                <div className="p-2.5 rounded-xl bg-slate-950/95 border border-rose-500/45 text-[8.2px] space-y-1.5 a4-no-clip">
                  <div className="a4-flex-safe">
                    <span className="px-2 py-0.5 rounded font-bold uppercase text-[7.5px] border bg-rose-500/20 text-rose-200 border-rose-500/40 a4-badge-wrap">
                      {rec.priorityBadge}
                    </span>
                    <span className="font-mono text-amber-300 font-bold text-[7.8px] a4-badge-wrap">
                      Planet: {rec.ratna.planet} ({rec.ratna.sanskritPlanet})
                    </span>
                  </div>

                  <div className="a4-no-clip">
                    <div className="font-serif text-[9.8px] font-bold text-amber-100 leading-tight">
                      {rec.purposeTitle}
                    </div>
                    <div className="text-[7.6px] text-amber-300/85">{rec.purposeSubtitle}</div>
                  </div>

                  <div className="p-1.5 rounded-lg bg-slate-900 border border-amber-500/30 space-y-0.5 a4-no-clip">
                    <div className="a4-flex-safe">
                      <strong className="text-emerald-300 text-[9px]">
                        Primary Stone: {rec.ratna.primaryGem} ({rec.ratna.sanskritGem})
                      </strong>
                      <span className="font-mono text-amber-200 text-[7.8px] font-bold a4-badge-wrap a4-numeric-wrap">
                        {rec.idealRattiRange} ({rec.idealCaratRange})
                      </span>
                    </div>
                    <div className="text-sky-200 text-[7.8px] a4-list-wrap">
                      <strong>Substitute Stone (Upratna):</strong> {rec.ratna.upratna}
                    </div>
                  </div>

                  <div className="p-1.5 rounded-lg bg-slate-900/90 border border-amber-500/20 text-slate-200 leading-snug a4-no-clip">
                    <strong className="text-amber-300 uppercase block text-[7.4px]">
                      How It Creates Relationship &amp; Marital Harmony:
                    </strong>
                    {rec.astrologicalReason}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe">
                    <div className="p-1.5 rounded bg-slate-900 border border-amber-500/25">
                      <strong className="text-amber-400 uppercase block text-[7px]">
                        1. Which Finger &amp; Hand to Wear
                      </strong>
                      <span className="text-amber-100 font-bold block">{rec.wearingHandAndFinger}</span>
                      <span className="text-slate-400 text-[7px]">Chakra: {rec.ratna.chakra}</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-amber-500/25">
                      <strong className="text-amber-400 uppercase block text-[7px]">
                        2. In Which Metal &amp; Setting
                      </strong>
                      <span className="text-amber-100 font-bold block">{rec.ratna.metal}</span>
                      <span className="text-slate-400 text-[7px]">Open-back touching skin</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-amber-500/25">
                      <strong className="text-emerald-400 uppercase block text-[7px]">
                        3. Auspicious Day, Time &amp; Nakshatra
                      </strong>
                      <span className="text-emerald-200 font-bold block">{rec.dayAndMuhurat}</span>
                      <span className="text-slate-400 text-[7px]">{rec.pakshaAndNakshatra}</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-amber-500/25">
                      <strong className="text-sky-400 uppercase block text-[7px]">
                        4. Panchamrit Purification Liquid
                      </strong>
                      <span className="text-sky-200 font-bold block">{rec.purificationIngredients}</span>
                      <span className="text-slate-400 text-[7px]">Soak 21–30 mins before sunrise</span>
                    </div>
                  </div>

                  <div className="p-1.5 rounded bg-amber-950/35 border border-amber-500/35">
                    <strong className="text-amber-400 uppercase block text-[7px]">
                      5. Prana-Pratishtha Beej Mantra (Chant 108 Times Before Wearing)
                    </strong>
                    <span className="font-serif font-bold text-amber-100">{rec.beejMantra}</span>
                  </div>

                  <div className="p-1.5 rounded bg-emerald-950/25 border border-emerald-500/30 space-y-0.5">
                    <strong className="text-emerald-300 uppercase block text-[7.4px]">
                      Complete Step-by-Step Wearing Ritual (Ratna Dharan Vidhi):
                    </strong>
                    {rec.howToWearStepByStep.map((st, sIdx) => (
                      <div key={sIdx} className="text-slate-200 leading-snug text-[7.6px]">
                        • {st}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {(() => {
              const pInsights = buildPartnerMilanHarmonyInsights(
                partnerMilan,
                groomProfile.name,
                brideProfile.name
              );
              return (
                <>
                  <div className="grid grid-cols-2 gap-1.5 text-[7.6px] a4-print-grid-2">
                    <div className="p-2 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-slate-200 space-y-0.5">
                      <strong className="text-emerald-300 uppercase block">
                        Key Partner Strengths ({groomProfile.name} &amp; {brideProfile.name})
                      </strong>
                      {pInsights.keyStrengths.slice(0, 3).map((s, sI) => (
                        <div key={sI}>• {s}</div>
                      ))}
                    </div>
                    <div className="p-2 rounded-xl bg-rose-950/30 border border-rose-500/40 text-slate-200 space-y-0.5">
                      <strong className="text-rose-300 uppercase block">
                        Key Karmic Frictions &amp; Focus Areas ({pInsights.chakrasNeedingRemediesCount}/9 Chakras Need Remedies)
                      </strong>
                      {pInsights.keyFrictions.slice(0, 3).map((f, fI) => (
                        <div key={fI}>• {f}</div>
                      ))}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-950/25 border border-amber-500/40 text-[7.8px] text-amber-100 leading-snug">
                    <strong className="text-amber-300 uppercase">Sacred Rudraksha Remedies:</strong>{' '}
                    <strong>Couple Unity:</strong> {pInsights.rudrakshaRemedies.coupleUnityRudraksha} |{' '}
                    <strong>Groom:</strong> {pInsights.rudrakshaRemedies.groomRudraksha} |{' '}
                    <strong>Bride:</strong> {pInsights.rudrakshaRemedies.brideRudraksha} •{' '}
                    <span className="text-emerald-300">Mantra: {pInsights.rudrakshaRemedies.rudrakshaMantra}</span>
                  </div>
                </>
              );
            })()}

            <div className="p-2 rounded-xl bg-emerald-950/30 border border-emerald-500/45 text-[8px] text-emerald-100 leading-snug space-y-1">
              <div>
                <strong className="text-emerald-300 uppercase tracking-wider block mb-0.5">
                  Joint Couple Relationship Harmony &amp; Bedroom Crystal Synergy:
                </strong>
                {partnerRatnaRec.jointHarmonyStoneSummary}
              </div>
              {!isHealerReport && (
                <div className="pt-1 border-t border-emerald-500/30 text-amber-200 font-semibold">
                  • Visit <strong className="text-emerald-300 font-mono">www.tathastulight.com</strong> for 100% genuine &amp; authentic Rudraksha, Crystals, Home Cleansing Material, Precious &amp; Semi-Precious Stones.
                </div>
              )}
            </div>
          </div>
        ),
      });
      trackModuleEnd('partnerMilanChakras', modStart_partnerMilanChakras);
    }

    // MODULE 9: PARIVAR MILAN 9-CHAKRA DIAGNOSTICS, VEDIC ASTROLOGY & GEMSTONE/RUDRAKSHA (MULTI-PAGE SPACIOUS LAYOUT — ZERO OVERFLOW)
    if (selectedSections.parivarMilan && parivarReport) {
      const modStart_parivarMilan = trackModuleStart();

      // PARIVAR OVERVIEW PAGE: Final Conclusive Family Harmony Graph + Collective Vastu & Gemstone/Rudraksha Plan
      const parivarCount = parivarReport.memberResults.length;
      pages.push({
        title:
          parivarCount > 0
            ? `Parivar Milan Overview — Family Harmony Graph, Collective Home Vastu & Rudraksha Charter (${parivarCount} Saved Member(s))`
            : 'Parivar Milan Overview — Collective Family, Business Partner & Staff Harmony Charter',
        headImg: IMG_PARTNER_FAMILY,
        headLabel: 'Parivar Harmony Graph',
        content: (
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/95 border border-amber-500/45 space-y-2 a4-no-clip">
              <div className="flex items-start justify-between gap-2 flex-wrap border-b border-amber-500/30 pb-1.5">
                <div className="min-w-0 flex-1">
                  <span className="text-[8px] font-mono uppercase tracking-widest text-amber-400 font-bold block">
                    FINAL CONCLUSIVE RESULT • PARIVAR HARMONY GRAPH
                  </span>
                  <h4 className="font-serif text-[11px] font-bold text-amber-100 leading-snug">
                    {parivarCount > 0
                      ? `Comparative 9-Chakra & Vedic Harmony of ${activeProfile.name} with ${parivarCount} Saved Member(s)`
                      : `9-Chakra & Vedic Harmony Charter for ${activeProfile.name} (Pending Member Entries)`}
                  </h4>
                </div>
                {parivarCount > 0 ? (
                  <span className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[8.5px] font-bold a4-badge-wrap a4-numeric-wrap">
                    Overall Harmony: {parivarReport.averageFamilyHarmony}% ({parivarReport.familyCollectiveVerdict})
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-200 font-mono text-[8.5px] font-bold a4-badge-wrap">
                    Status: No Members Added Yet (Add up to 5 Members in Parivar Milan)
                  </span>
                )}
              </div>

              {parivarCount > 0 ? (
                <div className="space-y-2 a4-list-wrap">
                  {parivarReport.memberResults.map((res, rIdx) => (
                    <div key={res.member.id} className="p-2 rounded-lg bg-slate-900/90 border border-amber-500/25 space-y-1 a4-no-clip">
                      <div className="a4-flex-safe text-[8.6px]">
                        <span className="font-bold text-amber-100 a4-numeric-wrap">
                          #{rIdx + 1} {res.member.name} ({res.member.relation}) • M:{res.memberMulank}/B:{res.memberBhagyank}/N:{res.memberNamank} • {res.memberAstrology.rashi}
                        </span>
                        <span className="font-mono font-bold text-emerald-300 a4-badge-wrap a4-numeric-wrap">
                          {res.overallHarmonyScore}% ({res.harmonyVerdict})
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            res.overallHarmonyScore >= 78
                              ? 'bg-emerald-500'
                              : res.overallHarmonyScore >= 64
                              ? 'bg-amber-400'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.max(8, Math.min(100, res.overallHarmonyScore))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-slate-900 border border-amber-500/30 text-amber-200 text-[9px] leading-relaxed">
                  No Family, Business Partner, or Staff members have been saved yet for {activeProfile.name}. Add up to 5 members inside the Parivar Milan module to generate your Comparative Harmony Graph and per-member 9-Chakra &amp; Vedic Astrology diagnostic sheets.
                </div>
              )}

              <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-500/35 text-[8.6px] text-amber-100 leading-relaxed space-y-2">
                <div>
                  <strong className="text-amber-300 uppercase block text-[8px] mb-0.5">
                    Collective Family Synthesis &amp; Home Vastu Remedy:
                  </strong>
                  {parivarReport.collectiveHomeVastuAndParivarRemedy}
                </div>
                <div className="text-emerald-200 border-t border-amber-500/25 pt-2">
                  <strong className="text-emerald-300 uppercase block text-[8px] mb-0.5">
                    Collective Parivar Gemstone &amp; Rudraksha Harmony Plan:
                  </strong>
                  {parivarReport.collectiveGemstoneAndRudrakshaRemedy}
                </div>
              </div>

              <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-400/50 text-[8px] font-bold text-amber-200 uppercase tracking-wide leading-snug">
                ⚠️ {parivarReport.importantDisclaimer}
              </div>
            </div>
          </div>
        ),
      });

      // PER-MEMBER DEDICATED DIAGNOSTIC & CHAKRA REMEDY PAGES (1 Member Overview Page + 4 Chakras per Remedy Page)
      parivarReport.memberResults.forEach((res, idx) => {
        const chakrasNeedingHarmony = res.nineChakraDiagnostics.filter((ch) => ch.status !== 'Harmonious');
        const allNineChakraPercentLine = res.nineChakraDiagnostics
          .map((ch) => `#${ch.chakraNumber} ${ch.chakraName.replace(' Chakra', '')}: ${ch.alignmentScore}%`)
          .join(' • ');

        pages.push({
          title: res.isStaffOrWorker
            ? `Servant / Staff / Worker #${idx + 1}: ${res.member.name} — Money, Loyalty, Trust & Enemy Number/Planet Audit`
            : res.isBusinessPartner
            ? `Business Partner #${idx + 1}: ${res.member.name} — Money, Loyalty, Trust & Enemy Number/Planet Audit`
            : `Parivar Milan Member #${idx + 1}: ${res.member.name} (${res.member.relation}) — Vedic Astrology, Enemy Check & Ratna/Rudraksha`,
          headImg: res.isStaffOrWorker
            ? IMG_STAFF_EMPLOYEE
            : res.isBusinessPartner
            ? IMG_BUSINESS_PARTNER
            : IMG_PARTNER_FAMILY,
          headLabel: res.isStaffOrWorker
            ? `Staff / Worker #${idx + 1}`
            : res.isBusinessPartner
            ? `Business Partner #${idx + 1}`
            : `Parivar #${idx + 1} • ${res.member.relation}`,
          content: (
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950/95 border border-amber-500/40 space-y-2 text-[8.4px] a4-no-clip">
                <div className="a4-flex-safe border-b border-amber-500/30 pb-1.5">
                  <div className="min-w-0 flex-1">
                    <span className="font-serif font-bold text-amber-200 text-[10.2px] uppercase block">
                      {res.isStaffOrWorker
                        ? `SERVANT / STAFF / WORKER DIAGNOSTICS (MONEY, LOYALTY & TRUST) — #${idx + 1}: ${res.member.name}`
                        : res.isBusinessPartner
                        ? `BUSINESS PARTNERSHIP DIAGNOSTICS (MONEY, LOYALTY & TRUST) — PARTNER #${idx + 1}: ${res.member.name}`
                        : `COMPLETE 9-CHAKRA PARIVAR DIAGNOSTICS — MEMBER #${idx + 1}: ${res.member.name} (${res.member.relation})`}
                    </span>
                    <span className="text-[7.8px] font-mono text-sky-300 a4-numeric-wrap block">
                      DOB: {res.member.dob} • Mulank #{res.memberMulank} | Bhagyank #{res.memberBhagyank} | Namank #{res.memberNamank} • {res.memberAstrology.rashi} ({res.memberAstrology.nakshatra})
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-500/40 font-mono text-emerald-300 font-bold text-[8.2px] a4-badge-wrap a4-numeric-wrap">
                    Harmony: {res.overallHarmonyScore}% ({res.harmonyVerdict})
                  </span>
                </div>

                {/* HIGHLIGHTED ENEMY NUMBERS (MULANK / BHAGYANK) & ENEMY PLANETS (RASHI LORD) BOX */}
                <div
                  className={`p-2 rounded-lg border-2 space-y-1 text-[8px] a4-no-clip ${
                    res.enemyAnalysis.hasEnemyClash
                      ? 'bg-rose-950/55 border-rose-500/75'
                      : 'bg-emerald-950/30 border-emerald-500/45'
                  }`}
                >
                  <div className="a4-flex-safe">
                    <strong className={`uppercase text-[8.2px] ${res.enemyAnalysis.hasEnemyClash ? 'text-rose-200' : 'text-emerald-200'}`}>
                      {res.enemyAnalysis.hasEnemyClash ? '⚠ ' : '✓ '}Enemy Numbers (Mulank / Bhagyank) &amp; Enemy Planets (Rashi Lord) Highlight:
                    </strong>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[7.4px] a4-badge-wrap ${
                        res.enemyAnalysis.hasEnemyClash
                          ? 'bg-rose-600 text-white'
                          : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                      }`}
                    >
                      {res.enemyAnalysis.severityLabel}
                    </span>
                  </div>
                  <div className="text-slate-200 leading-snug">{res.enemyAnalysis.plainSummary}</div>
                  {res.enemyAnalysis.clashes.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5 a4-print-grid-2 a4-grid-safe">
                      {res.enemyAnalysis.clashes.map((cl, cIdx) => (
                        <div key={cIdx} className="p-1.5 rounded bg-slate-950/90 border border-rose-500/45 space-y-0.5">
                          <div className="font-bold text-rose-300 text-[7.4px] uppercase">{cl.category}</div>
                          <div className="font-mono text-amber-200 font-bold text-[7.5px]">{cl.pairBadge}</div>
                          <div className="text-slate-200 leading-snug">{cl.laymanImpact}</div>
                          <div className="text-emerald-200 leading-snug">
                            <strong>Remedy:</strong> {cl.simpleRemedy}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* DEDICATED BUSINESS PARTNER COMPATIBILITY BOX (MONEY, LOYALTY, TRUST & CONTRACT) */}
                {res.isBusinessPartner && res.businessMetrics && (
                  <div className="p-2 rounded-lg bg-sky-950/40 border-2 border-sky-400/55 space-y-1.5 text-[8px] a4-no-clip">
                    <div className="a4-flex-safe border-b border-sky-400/30 pb-1">
                      <strong className="text-sky-200 uppercase text-[8.4px]">
                        Business Partnership Audit (Money, Loyalty, Trust &amp; Written Contract):
                      </strong>
                      <span className="font-mono font-bold text-amber-200 text-[7.8px] a4-numeric-wrap">
                        Money {res.businessMetrics.moneyAndProfitTrustScore}% • Loyalty {res.businessMetrics.loyaltyAndCommitmentScore}% • Trust {res.businessMetrics.decisionAndTransparencyScore}% • Work {res.businessMetrics.workEthicsAndDeliveryScore}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe">
                      <div className="p-1.5 rounded bg-slate-950/90 border border-sky-500/30 text-slate-200 leading-snug">
                        <strong className="text-amber-300">Money &amp; Profit:</strong> {res.businessMetrics.moneyExplanation}
                      </div>
                      <div className="p-1.5 rounded bg-slate-950/90 border border-sky-500/30 text-slate-200 leading-snug">
                        <strong className="text-emerald-300">Loyalty:</strong> {res.businessMetrics.loyaltyExplanation}
                      </div>
                      <div className="p-1.5 rounded bg-slate-950/90 border border-sky-500/30 text-slate-200 leading-snug">
                        <strong className="text-sky-300">Trust &amp; Clarity:</strong> {res.businessMetrics.trustExplanation}
                      </div>
                      <div className="p-1.5 rounded bg-amber-950/35 border border-amber-500/35 text-amber-100 leading-snug">
                        <strong className="text-amber-300">Role Split &amp; Contract:</strong> {res.businessMetrics.contractAndRoleAdvice}
                      </div>
                    </div>
                  </div>
                )}

                {/* DEDICATED SERVANT / STAFF / WORKER AUDIT BOX (MONEY, LOYALTY, TRUST & DISCIPLINE) */}
                {res.isStaffOrWorker && res.staffMetrics && (
                  <div className="p-2 rounded-lg bg-teal-950/40 border-2 border-teal-400/55 space-y-1.5 text-[8px] a4-no-clip">
                    <div className="a4-flex-safe border-b border-teal-400/30 pb-1">
                      <strong className="text-teal-200 uppercase text-[8.4px]">
                        Servant / Staff / Worker Audit (Money Honesty, Loyalty, Trust &amp; Boundaries):
                      </strong>
                      <span className="font-mono font-bold text-amber-200 text-[7.8px] a4-numeric-wrap">
                        Money {res.staffMetrics.moneyAndHonestyScore}% • Loyalty {res.staffMetrics.loyaltyAndRetentionScore}% • Trust {res.staffMetrics.trustAndReliabilityScore}% • Discipline {res.staffMetrics.disciplineAndWorkEthicsScore}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe">
                      <div className="p-1.5 rounded bg-slate-950/90 border border-teal-500/30 text-slate-200 leading-snug">
                        <strong className="text-amber-300">Money &amp; Cash Honesty:</strong> {res.staffMetrics.moneyExplanation}
                      </div>
                      <div className="p-1.5 rounded bg-slate-950/90 border border-teal-500/30 text-slate-200 leading-snug">
                        <strong className="text-emerald-300">Loyalty &amp; Stay:</strong> {res.staffMetrics.loyaltyExplanation}
                      </div>
                      <div className="p-1.5 rounded bg-slate-950/90 border border-teal-500/30 text-slate-200 leading-snug">
                        <strong className="text-teal-300">Trust &amp; Reliability:</strong> {res.staffMetrics.trustExplanation}
                      </div>
                      <div className="p-1.5 rounded bg-amber-950/35 border border-amber-500/35 text-amber-100 leading-snug">
                        <strong className="text-amber-300">Supervision &amp; Boundaries:</strong> {res.staffMetrics.managementAndBoundaryAdvice}
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-2 rounded-lg bg-slate-900/90 border border-amber-500/25 space-y-1 leading-relaxed a4-no-clip">
                  <p className="text-slate-200">{res.executiveSummary}</p>
                  <div className="pt-1 border-t border-amber-500/20 text-[7.8px] a4-list-wrap a4-numeric-wrap">
                    <strong className="text-amber-300">All 9 Chakras Alignment % (#1 Earth Star to #9 Soul Star):</strong>{' '}
                    <span className="text-emerald-200 font-mono a4-numeric-wrap">{allNineChakraPercentLine}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe">
                  <div className="p-2 rounded-lg bg-emerald-950/25 border border-emerald-500/35 space-y-1 a4-list-wrap">
                    <strong className="text-emerald-300 uppercase block text-[7.8px]">
                      {res.isStaffOrWorker
                        ? `Key Staff / Worker Strengths (${res.member.name}):`
                        : res.isBusinessPartner
                        ? `Key Business Strengths (${res.member.name}):`
                        : `Key Parivar Strengths (${res.member.name}):`}
                    </strong>
                    {res.keyStrengths.map((st, sIdx) => (
                      <div key={sIdx} className="text-slate-200 leading-snug">
                        • {st}
                      </div>
                    ))}
                  </div>
                  <div className="p-2 rounded-lg bg-rose-950/25 border border-rose-500/35 space-y-1">
                    <strong className="text-rose-300 uppercase block text-[7.8px]">
                      {res.isStaffOrWorker
                        ? `Key Staff / Worker Watch-Outs (${res.member.name}):`
                        : res.isBusinessPartner
                        ? `Key Business Risks & Watch-Outs (${res.member.name}):`
                        : `Key Relationship Friction & Focus Areas (${res.member.name}):`}
                    </strong>
                    {res.keyFrictions.map((fr, fIdx) => (
                      <div key={fIdx} className="text-slate-200 leading-snug">
                        • {fr}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 a4-print-grid-2">
                  <div className="p-2 rounded-lg bg-indigo-950/35 border border-indigo-400/35 space-y-1 leading-snug">
                    <strong className="text-indigo-200 uppercase block text-[7.8px]">
                      {res.isStaffOrWorker
                        ? `Vedic Astrology Staff / Worker Sync (${res.vedicAstrologyHarmony.rashiHarmonyScore}%):`
                        : res.isBusinessPartner
                        ? `Vedic Astrology Business Sync (${res.vedicAstrologyHarmony.rashiHarmonyScore}%):`
                        : `Vedic Astrology Family Harmony (${res.vedicAstrologyHarmony.rashiHarmonyScore}%):`}
                    </strong>
                    <div className="text-amber-200">
                      <strong>Bhakoot Axis:</strong> {res.vedicAstrologyHarmony.bhakootAxisLabel}
                    </div>
                    <div className="text-sky-200">
                      <strong>Tara Bala:</strong> {res.vedicAstrologyHarmony.taraBalaName} ({res.vedicAstrologyHarmony.taraBalaFavorability})
                    </div>
                    <div className="text-slate-200">
                      <strong>Rashi Lord Maitri:</strong> {res.vedicAstrologyHarmony.rashiLordMaitri} • {res.vedicAstrologyHarmony.sunSignSynergy}
                    </div>
                    <div className="text-emerald-200">
                      <strong>Vedic Remedy:</strong> {res.vedicAstrologyHarmony.vedicRemedy}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-amber-950/25 border border-amber-500/35 space-y-1 leading-snug">
                    <strong className="text-amber-300 uppercase block text-[7.8px]">
                      Gemstone (Ratna) &amp; Rudraksha Remedies:
                    </strong>
                    <div className="text-amber-100">
                      <strong>Gemstone:</strong> Client: {res.gemstoneAndRudrakshaRemedy.clientGemstone} | {res.member.name}: {res.gemstoneAndRudrakshaRemedy.memberGemstone}
                    </div>
                    <div className="text-slate-200">
                      <strong>Substitute &amp; Method:</strong> {res.gemstoneAndRudrakshaRemedy.gemstoneSubstitute} • {res.gemstoneAndRudrakshaRemedy.weightAndCarat} • {res.gemstoneAndRudrakshaRemedy.metalAndFinger} ({res.gemstoneAndRudrakshaRemedy.wearingDayAndTime})
                    </div>
                    <div className="text-emerald-200">
                      <strong>
                        {res.isStaffOrWorker
                          ? 'Workplace / Staff Shield Rudraksha:'
                          : res.isBusinessPartner
                          ? 'Business Harmony Rudraksha:'
                          : 'Family Unity Rudraksha:'}
                      </strong>{' '}
                      {res.gemstoneAndRudrakshaRemedy.familyUnityRudraksha} • {res.gemstoneAndRudrakshaRemedy.clientRudraksha} &amp; {res.gemstoneAndRudrakshaRemedy.memberRudraksha}
                    </div>
                    <div className="text-sky-200">
                      <strong>Mantra:</strong> {res.gemstoneAndRudrakshaRemedy.rudrakshaMantra}
                    </div>
                  </div>
                </div>

                {chakrasNeedingHarmony.length === 0 ? (
                  <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 font-semibold">
                    All 9 Chakras (#1 Earth Star to #9 Soul Star) with {res.member.name} ({res.member.relation}) are in smooth natural harmony (76%+).
                  </div>
                ) : (
                  <div className="p-2 rounded-lg bg-amber-950/30 border border-amber-500/35 text-amber-200 text-[8px]">
                    <strong>Next Page(s) — Simple Step-by-Step Remedies:</strong> {chakrasNeedingHarmony.length} of 9 Chakras need active remedies for {activeProfile.name} &amp; {res.member.name} ({chakrasNeedingHarmony.map((c) => `#${c.chakraNumber} ${c.chakraName.replace(' Chakra', '')} (${c.alignmentScore}%)`).join(', ')}).
                  </div>
                )}
              </div>
            </div>
          ),
        });

        // Balanced chunking up to 3 chakras per page — eliminates 1-chakra 70%-blank orphan pages
        const parivarChakraChunks = chunkBalanced(chakrasNeedingHarmony, 3);
        let parivarChakraCursor = 0;
        parivarChakraChunks.forEach((chunk, chunkIdx) => {
          const cOffset = parivarChakraCursor;
          parivarChakraCursor += chunk.length;
          const partNum = chunkIdx + 1;
          const totalParts = parivarChakraChunks.length;
          pages.push({
            title: res.isStaffOrWorker
              ? `Servant / Staff / Worker #${idx + 1}: ${res.member.name} — Workplace & Staff Harmony Remedies${totalParts > 1 ? ` (Part ${partNum} of ${totalParts})` : ''}`
              : res.isBusinessPartner
              ? `Business Partner #${idx + 1}: ${res.member.name} — Business Chakra & Office Remedies${totalParts > 1 ? ` (Part ${partNum} of ${totalParts})` : ''}`
              : `Parivar Milan Member #${idx + 1}: ${res.member.name} (${res.member.relation}) — Chakra Harmony Remedies${totalParts > 1 ? ` (Part ${partNum} of ${totalParts})` : ''}`,
            headImg: res.isStaffOrWorker
              ? IMG_STAFF_EMPLOYEE
              : res.isBusinessPartner
              ? IMG_BUSINESS_PARTNER
              : IMG_PARTNER_FAMILY,
            headLabel: `Chakra Remedies • ${res.member.name}`,
            content: (
              <div className="space-y-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-900/95 border border-amber-500/40 a4-flex-safe a4-no-clip">
                  <div className="min-w-0 flex-1">
                    <div className="text-[8.6px] font-mono uppercase text-amber-300 font-bold">
                      {res.isStaffOrWorker
                        ? `SERVANT / STAFF / WORKER REMEDIES — #${idx + 1}: ${res.member.name.toUpperCase()}`
                        : res.isBusinessPartner
                        ? `BUSINESS PARTNERSHIP REMEDIES — PARTNER #${idx + 1}: ${res.member.name.toUpperCase()}`
                        : `PARIVAR MILAN CHAKRA REMEDIES — MEMBER #${idx + 1}: ${res.member.name.toUpperCase()} (${res.member.relation.toUpperCase()})`}
                    </div>
                    <div className="font-serif text-[11.5px] font-bold text-amber-100 mt-0.5">
                      Chakras Needing Harmony &amp; Simple Remedies ({chakrasNeedingHarmony.length} of 9 — Showing {cOffset + 1}–{cOffset + chunk.length})
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-500/40 font-mono text-[9px] font-bold text-emerald-300 a4-badge-wrap a4-numeric-wrap">
                    Harmony: {res.overallHarmonyScore}%
                  </span>
                </div>

                <div className="space-y-2">
                  {chunk.map((ch) => (
                    <div
                      key={ch.chakraNumber}
                      className="p-2.5 rounded-xl bg-slate-950/95 border border-amber-500/40 text-[8.8px] space-y-1 leading-snug a4-no-clip"
                    >
                      <div className="a4-flex-safe font-bold text-amber-100 border-b border-amber-500/30 pb-1 text-[10.4px]">
                        <span>
                          #{ch.chakraNumber} {ch.sanskritName} ({ch.chakraName})
                        </span>
                        <span
                          className={`font-mono text-[8.8px] a4-badge-wrap a4-numeric-wrap ${
                            ch.status === 'Moderate Blockage' ? 'text-amber-300' : 'text-rose-300'
                          }`}
                        >
                          {ch.alignmentScore}% ({ch.status})
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[8.2px] a4-print-grid-2 a4-grid-safe">
                        <div className="text-slate-200">
                          <strong className="text-amber-300">Client Pattern ({activeProfile.name}):</strong> {ch.clientPatternDetail}
                        </div>
                        <div className="text-slate-200">
                          <strong className="text-indigo-300">{res.member.relation} Pattern ({res.member.name}):</strong> {ch.memberPatternDetail}
                        </div>
                      </div>
                      <div className="text-rose-200/95">
                        <strong>
                          {res.isStaffOrWorker
                            ? 'Mutual Staff / Worker Issue:'
                            : res.isBusinessPartner
                            ? 'Mutual Business Issue:'
                            : `Mutual ${res.member.relation} Issue:`}
                        </strong>{' '}
                        {ch.mutualFamilyIssue}
                      </div>
                      <div className="text-amber-200">
                        <strong>1. Aura &amp; Crystal ({ch.beejMantra}):</strong> {ch.auraScanRemedy}
                      </div>
                      <div className="text-sky-200">
                        <strong>2. Individual Remedies:</strong> {ch.clientRemedy} | {ch.memberRemedy}
                      </div>
                      <div className="text-emerald-200">
                        <strong>
                          {res.isStaffOrWorker
                            ? '3. Workplace / Home Staff Vastu Remedy:'
                            : res.isBusinessPartner
                            ? '3. Joint Office / Business Remedy:'
                            : '3. Joint Family Remedy:'}
                        </strong>{' '}
                        {ch.jointFamilyRemedy}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ),
          });
        });
      });

      trackModuleEnd('parivarMilan', modStart_parivarMilan);
    }

    // MODULE 10: Next 12 Months All-India Festivals (6 Festivals per Full Balanced Page + Vastu Blueprint merged when final page has <=4 festivals)
    if (selectedSections.festivals12Months) {
      const modStart_festivals12Months = trackModuleStart();

      const vastuBlueprintCard = (
        <div className="p-2.5 rounded-xl bg-slate-950/95 border-2 border-amber-500/45 space-y-2 a4-no-clip">
          <div className="a4-flex-safe border-b border-amber-500/30 pb-1">
            <h4 className="font-serif text-[11px] font-bold text-amber-200 uppercase">
              Complete Home &amp; Office Vastu Shastra, Rudraksha &amp; Yantra Blueprint for {activeProfile.name}
            </h4>
            <span className="text-[9px] font-mono text-emerald-300 font-bold a4-badge-wrap">
              Elements: {mPlanet.element} &amp; {bPlanet.element}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[8.5px] leading-snug a4-print-grid-3 a4-grid-safe">
            <div className="p-2 rounded-lg bg-slate-900 border border-amber-500/35 space-y-1 a4-no-clip">
              <strong className="text-amber-300 block uppercase">
                1. Work Desk, Locker &amp; Sleep Vastu:
              </strong>
              <p className="text-slate-100">
                Face <strong>East, North-East (Ishan Kon), or North</strong> during financial signings &amp; client calls. Keep cash locker in <strong>South-West</strong> opening towards North. Sleep with head towards <strong>South or East</strong> and place energized <strong>Shree Yantra</strong> in North-East.
              </p>
            </div>

            <div className="p-2 rounded-lg bg-slate-900 border border-emerald-500/35 space-y-1 a4-no-clip">
              <strong className="text-emerald-300 block uppercase">
                2. Ratna, Rudraksha &amp; Crystal Shield:
              </strong>
              <p className="text-slate-100">
                Wear natural <strong>{gemRecommend.lifeStone.primaryGem}</strong> ({mPlanet.planet}) + <strong>{gemRecommend.destinyStone.primaryGem}</strong> ({bPlanet.planet}) alongside authentic Rudraksha after chanting <strong>&ldquo;{bPlanet.beejMantra}&rdquo;</strong> 108x at sunrise.
              </p>
              {!isHealerReport && (
                <p className="text-amber-200 font-semibold">
                  Genuine authentic remedies: <strong className="text-emerald-300 font-mono">www.tathastulight.com</strong>
                </p>
              )}
            </div>

            <div className="p-2 rounded-lg bg-indigo-950/35 border border-indigo-400/40 space-y-1 a4-no-clip">
              <strong className="text-indigo-200 block uppercase">
                3. Weekly Home Aura &amp; Sound Cleansing:
              </strong>
              <p className="text-slate-100">
                Every <strong>{mPlanet.luckyDays[0] || 'Thursday'}</strong> &amp; Purnima, mop with sea-salt water, diffuse loban/camphor in the Brahmasthan, light a cow-ghee diya facing East, and play <strong>528 Hz / Gayatri Mantra</strong> for 15 minutes.
              </p>
            </div>
          </div>
        </div>
      );

      // Distribute all 12-Month All-India Festivals evenly across 4 full-height, full-width pages (e.g., 5 per page for 20 festivals)
      // so text size stays large and every sheet fills complete height x width down to the Sankalpa box & footer.
      const totalFestPages = festivals.length >= 4 ? 4 : Math.max(1, festivals.length);
      const festPageChunks: typeof festivals[] = [];
      let fCursor = 0;
      for (let p = 0; p < totalFestPages; p++) {
        const remainingItems = festivals.length - fCursor;
        const remainingPages = totalFestPages - p;
        const takeCount = Math.ceil(remainingItems / remainingPages);
        if (takeCount > 0) {
          festPageChunks.push(festivals.slice(fCursor, fCursor + takeCount));
          fCursor += takeCount;
        }
      }

      let runningFestOffset = 0;
      festPageChunks.forEach((fChunk, chunkIdx) => {
        const fOffset = runningFestOffset;
        runningFestOffset += fChunk.length;
        const fPart = chunkIdx + 1;
        const fTotalParts = festPageChunks.length;
        const hasOddTrailingCard = fChunk.length % 2 === 1;

        pages.push({
          title: `Page 22-${fPart}: Next 12 Months All-India Festivals — 4-Window Puja Muhurats & Remedies (${fOffset + 1}–${fOffset + fChunk.length} • Part ${fPart} of ${fTotalParts})`,
          headImg: IMG_DUAL_DASHA_FESTIVALS,
          headLabel: `Festivals (${fOffset + 1}–${fOffset + fChunk.length}) • ${fPart}/${fTotalParts}`,
          content: (
            <div className="space-y-2 text-xs a4-festivals-fullpage flex flex-col flex-1">
              <div className="grid grid-cols-2 gap-2 a4-print-grid-2 a4-grid-safe flex-1 items-stretch content-stretch">
                {fChunk.map((fest, localIdx) => {
                  const idx = fOffset + localIdx;
                  const isFullSpanLast = hasOddTrailingCard && localIdx === fChunk.length - 1;
                  return (
                    <div
                      key={fest.id}
                      className={`p-2.5 rounded-xl bg-slate-950/95 border border-amber-500/40 text-[9.4px] flex flex-col justify-between gap-1 leading-snug h-full a4-no-clip ${
                        isFullSpanLast ? 'col-span-2' : ''
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="a4-flex-safe a4-fest-title font-bold text-amber-100 border-b border-amber-500/25 pb-0.5">
                          <span>
                            {idx + 1}. {fest.name} ({fest.hindiName})
                          </span>
                          <span className="font-mono text-emerald-300 a4-badge-wrap a4-numeric-wrap">
                            {fest.personalImpactScore}% ({fest.personalVerdictTag})
                          </span>
                        </div>
                        <div className="text-sky-300 font-mono text-[8.6px] a4-numeric-wrap">
                          {fest.date} ({fest.dayOfWeek}) • {fest.vikramSamvatTithi} • Planet #{fest.governingNumber} ({fest.governingPlanet})
                        </div>
                        <p className="text-slate-200 leading-snug">{fest.howFestivalWillBeForClient}</p>
                      </div>
                      <div className="space-y-0.5 pt-1 border-t border-amber-500/20">
                        <div className="text-emerald-300 leading-snug a4-numeric-wrap">
                          <strong>1. Siddha:</strong> {fest.auspiciousBestPoojaTime.window} | <strong>2. Punya:</strong> {fest.normalGoodPoojaTime.window}
                        </div>
                        <div className="text-rose-300 leading-snug a4-numeric-wrap">
                          <strong>3. Bhadra:</strong> {fest.avoidBhadraPoojaTime.window} | <strong>4. Rahu:</strong> {fest.badPoojaTime.window}
                        </div>
                        <div className="text-amber-200 leading-snug">
                          <strong>Offerings &amp; Diya:</strong> {fest.personalizedRitualAndAuraRemedy.offerings} • {fest.personalizedRitualAndAuraRemedy.diyaAndDirection}
                        </div>
                        <div className="text-sky-200 leading-snug">
                          <strong>Aura Tip:</strong> {fest.personalizedRitualAndAuraRemedy.auraCleansingTip} | <strong>Mantra:</strong> {fest.personalizedRitualAndAuraRemedy.mantraForClient}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ),
        });
      });

      pages.push({
        title: `Page 24: Complete Home & Office Vastu Shastra, Rudraksha & Yantra Blueprint for ${activeProfile.name}`,
        headImg: vedicNameCareerYantra,
        headLabel: 'Vastu & Rudraksha Blueprint',
        content: <div className="space-y-3 text-xs">{vastuBlueprintCard}</div>,
      });
      trackModuleEnd('festivals12Months', modStart_festivals12Months);
    }

    // MODULE 11: Islamic-Vedic Remedies (Split into 3 Spacious Pages: Asma-ul-Husna + Surahs 1–2, Surahs 3–5, and 7-Day Dhikr & 1–9 Adad)
    if (selectedSections.islamicVedicRemedies) {
      const modStart_islamicVedicRemedies = trackModuleStart();

      pages.push({
        title: 'Page 25A: Islamic-Vedic Remedies — 3 Personal Asma-ul-Husna Wazifas & Quranic Surah Remedies (Part 1: #1–#2)',
        headImg: islamicNoorArt,
        headLabel: 'Ilm-ul-Adad & Wazifas',
        content: (
          <div
            className="space-y-2.5 text-xs a4-text-box-wrap a4-section-no-break"
            style={{
              pageBreakInside: 'avoid',
              breakInside: 'avoid',
              overflowWrap: 'break-word',
              whiteSpace: 'normal',
              wordBreak: 'break-word',
            }}
          >
            <div
              className="relative rounded-xl overflow-hidden border border-emerald-500/45 min-h-[60px] a4-section-no-break"
              style={{
                pageBreakInside: 'avoid',
                breakInside: 'avoid',
                overflowWrap: 'break-word',
                whiteSpace: 'normal',
                wordBreak: 'break-word',
              }}
            >
              <img
                src={islamicNoorArt}
                alt="Islamic-Vedic Noor Sacred Geometry"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <div className="relative z-10 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-slate-950/40 p-2.5 flex flex-col justify-center">
                <span
                  className="text-[8.5px] font-mono uppercase tracking-widest text-emerald-400 font-bold break-words whitespace-normal"
                  style={{ overflowWrap: 'break-word', whiteSpace: 'normal' }}
                >
                  09 • ISLAMIC-VEDIC REMEDIES (ILM-UL-ADAD • ASMA-UL-HUSNA • QURANIC DUAS)
                </span>
                <h3
                  className="font-serif text-[10.2px] font-bold text-amber-100 leading-snug break-words whitespace-normal mt-0.5"
                  style={{ overflowWrap: 'break-word', whiteSpace: 'normal' }}
                >
                  Abjad Name Total: {islamicReport.abjadCompoundEstimate} ➔ Root {islamicReport.abjadRootNumber} • {islamicReport.personalizedSummaryParagraph}
                </h3>
              </div>
            </div>

            <div
              className="grid grid-cols-3 gap-2 a4-print-grid-3 a4-section-no-break"
              style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
            >
              {[
                { label: `1. Psychic (Adad ${m})`, item: islamicReport.primaryAsmaRemedy },
                { label: `2. Destiny (Adad ${b})`, item: islamicReport.destinyAsmaRemedy },
                { label: `3. Name Adad (${islamicReport.abjadRootNumber})`, item: islamicReport.nameAsmaRemedy },
              ].map((card, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/35 text-[8.2px] space-y-1 min-w-0 break-words whitespace-normal overflow-hidden a4-section-no-break"
                  style={{
                    pageBreakInside: 'avoid',
                    breakInside: 'avoid',
                    overflowWrap: 'break-word',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                  }}
                >
                  <span className="text-[7.6px] font-bold uppercase text-emerald-400 block">
                    {card.label} • {card.item.planetarySphere}
                  </span>
                  <div className="font-serif text-[11px] font-bold text-amber-200">
                    {card.item.arabicName}
                  </div>
                  <div className="font-bold text-amber-100">
                    {card.item.transliteration} ({card.item.meaning}) — Abjad {card.item.abjadCount}
                  </div>
                  <div className="text-emerald-300 font-mono">
                    Tasbih: {card.item.recommendedDailyCount} • {card.item.bestPrayerTime}
                  </div>
                  <p className="text-slate-200 leading-snug">{card.item.spiritualBenefit}</p>
                  <div className="text-sky-200 leading-snug">
                    <strong>Solves:</strong> {card.item.specificChallengeSolved}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 min-w-0">
              <h5 className="font-serif text-[9.8px] font-bold text-amber-200 uppercase">
                Prescribed Quranic Surah, Dua, Sadaqah &amp; Sunnah Stone/Attar Remedies (Part 1: #1–#2)
              </h5>
              <div className="overflow-hidden rounded-xl border border-amber-500/35 bg-slate-950/95 a4-no-clip">
                <div className="grid grid-cols-12 bg-amber-950/60 border-b border-amber-500/35 px-2.5 py-1.5 text-[7.8px] font-bold text-amber-200 uppercase a4-grid-safe">
                  <div className="col-span-3 pr-2 min-w-0">Life Area &amp; Challenge</div>
                  <div className="col-span-4 px-2 border-l border-amber-500/25 min-w-0">Surah / Dua &amp; Transliteration</div>
                  <div className="col-span-2 px-2 border-l border-amber-500/25 min-w-0">Protocol</div>
                  <div className="col-span-3 pl-2 border-l border-amber-500/25 min-w-0">Sadaqah &amp; Stone/Attar</div>
                </div>
                <div className="divide-y divide-amber-500/20">
                  {islamicReport.quranicRemedies.slice(0, 2).map((qr, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 px-2.5 py-2 text-[8px] leading-snug items-start a4-section-no-break a4-grid-safe"
                    >
                      <div className="col-span-3 pr-2 min-w-0">
                        <div className="font-bold text-amber-200">
                          {idx + 1}. {qr.lifeArea}
                        </div>
                        <div className="text-rose-200/95 mt-0.5">
                          <strong>Challenge:</strong> {qr.planetaryChallenge}
                        </div>
                      </div>
                      <div className="col-span-4 px-2 border-l border-amber-500/20 min-w-0 space-y-0.5">
                        <div className="font-bold text-amber-100">{qr.surahOrDuaName}</div>
                        <div className="text-amber-200/95 font-serif text-[8.5px]">{qr.arabicSnippet}</div>
                        <div className="text-sky-200 italic">&ldquo;{qr.transliteration}&rdquo;</div>
                        <div className="text-slate-300">({qr.translationSummary})</div>
                      </div>
                      <div className="col-span-2 px-2 border-l border-amber-500/20 min-w-0 text-emerald-200">
                        {qr.recitationProtocol}
                      </div>
                      <div className="col-span-3 pl-2 border-l border-amber-500/20 min-w-0 space-y-0.5">
                        <div className="text-emerald-300">
                          <strong>Sadaqah:</strong> {qr.sadaqahCharityItem}
                        </div>
                        <div className="text-amber-200">
                          <strong>Stone/Attar:</strong> {qr.halalStoneAndAttar}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ),
      });

      pages.push({
        title: 'Page 25B: Islamic-Vedic Remedies — Quranic Surahs (#3–#5) & Complete 7-Day Weekly Dhikr Schedule',
        headImg: islamicNoorArt,
        headLabel: 'Surahs (#3–#5) & 7-Day Dhikr',
        content: (
          <div className="space-y-2 text-xs a4-text-box-wrap a4-section-no-break">
            <div className="overflow-hidden rounded-xl border border-amber-500/35 bg-slate-950/95 a4-no-clip">
              <div className="grid grid-cols-12 bg-amber-950/60 border-b border-amber-500/35 px-2 py-1.5 text-[7.8px] font-bold text-amber-200 uppercase a4-grid-safe">
                <div className="col-span-3 pr-2 min-w-0">Life Area &amp; Challenge (#3–#5)</div>
                <div className="col-span-4 px-2 border-l border-amber-500/25 min-w-0">Surah / Dua &amp; Transliteration</div>
                <div className="col-span-2 px-2 border-l border-amber-500/25 min-w-0">Protocol</div>
                <div className="col-span-3 pl-2 border-l border-amber-500/25 min-w-0">Sadaqah &amp; Stone/Attar</div>
              </div>
              <div className="divide-y divide-amber-500/20">
                {islamicReport.quranicRemedies.slice(2).map((qr, idx) => (
                  <div
                    key={idx + 2}
                    className="grid grid-cols-12 px-2 py-1.5 text-[8px] leading-snug items-start a4-section-no-break a4-grid-safe"
                  >
                    <div className="col-span-3 pr-2 min-w-0">
                      <div className="font-bold text-amber-200">
                        {idx + 3}. {qr.lifeArea}
                      </div>
                      <div className="text-rose-200/95 mt-0.5">
                        <strong>Challenge:</strong> {qr.planetaryChallenge}
                      </div>
                    </div>
                    <div className="col-span-4 px-2 border-l border-amber-500/20 min-w-0 space-y-0.5">
                      <div className="font-bold text-amber-100">{qr.surahOrDuaName}</div>
                      <div className="text-amber-200/95 font-serif text-[8.4px]">{qr.arabicSnippet}</div>
                      <div className="text-sky-200 italic">&ldquo;{qr.transliteration}&rdquo;</div>
                      <div className="text-slate-300">({qr.translationSummary})</div>
                    </div>
                    <div className="col-span-2 px-2 border-l border-amber-500/20 min-w-0 text-emerald-200">
                      {qr.recitationProtocol}
                    </div>
                    <div className="col-span-3 pl-2 border-l border-amber-500/20 min-w-0 space-y-0.5">
                      <div className="text-emerald-300">
                        <strong>Sadaqah:</strong> {qr.sadaqahCharityItem}
                      </div>
                      <div className="text-amber-200">
                        <strong>Stone/Attar:</strong> {qr.halalStoneAndAttar}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-emerald-500/40 space-y-1.5 a4-section-no-break">
              <h5 className="font-serif text-[10.5px] font-bold text-emerald-300 uppercase border-b border-emerald-500/30 pb-1">
                Complete 7-Day Daily Dhikr, Wazifa &amp; Sadaqah Harmony Schedule ({activeProfile.name})
              </h5>
              <div className="grid grid-cols-2 gap-1.5 a4-print-grid-2 a4-grid-safe">
                {islamicReport.weeklyDhikrSchedule.map((d, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-slate-950 border border-emerald-500/30 text-[8.2px] leading-snug min-w-0 break-words whitespace-normal space-y-0.5 a4-no-clip"
                  >
                    <div className="font-bold text-amber-200">
                      {d.day} ({d.islamicPlanet}) — <span className="text-emerald-300">{d.primaryDhikr}</span>{' '}
                      <span className="font-mono text-amber-200">({d.count})</span>
                    </div>
                    <div className="text-slate-200">{d.benefit}</div>
                    <div className="text-sky-300">
                      <strong>Sadaqah:</strong> {d.sadaqahAction}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      });

      // PAGE 26B: Complete 1-to-9 Ilm-ul-Adad Asma-ul-Husna Reference Matrix + Official Attestation & QR
      pages.push({
        title: 'Page 26B: Complete 1–9 Ilm-ul-Adad Asma-ul-Husna Reference Matrix, QR & Healer Seal',
        headImg: islamicNoorArt,
        headLabel: '1–9 Adad Matrix & Seal',
        content: (
          <div
            className="space-y-3 text-xs a4-text-box-wrap a4-section-no-break"
            style={{
              pageBreakInside: 'avoid',
              breakInside: 'avoid',
              overflowWrap: 'break-word',
              whiteSpace: 'normal',
              wordBreak: 'break-word',
            }}
          >
            <div
              className="p-3 rounded-xl bg-slate-900/90 border border-amber-500/40 space-y-2 a4-section-no-break"
              style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
            >
              <h5 className="font-serif text-[12px] font-bold text-amber-200 uppercase border-b border-amber-500/30 pb-1">
                2. Complete 1-to-9 Ilm-ul-Adad Asma-ul-Husna Reference Matrix
              </h5>
              <div className="grid grid-cols-3 gap-2 a4-print-grid-3 a4-grid-safe">
                {islamicReport.allNineAsmaRemedies.map((asma) => (
                  <div
                    key={asma.number}
                    className="p-2.5 rounded-xl bg-slate-950 border border-amber-500/30 text-[9px] leading-relaxed min-w-0 break-words whitespace-normal space-y-0.5 a4-no-clip"
                    style={{ overflowWrap: 'break-word', whiteSpace: 'normal', wordBreak: 'break-word' }}
                  >
                    <div className="font-bold text-amber-200 break-words whitespace-normal">
                      Adad #{asma.number} ({asma.planetarySphere.split('(')[0].trim()}) — {asma.arabicName}
                    </div>
                    <div className="text-emerald-300 font-semibold break-words whitespace-normal">
                      {asma.transliteration} ({asma.meaning}) • {asma.recommendedDailyCount}
                    </div>
                    <div className="text-slate-200 break-words whitespace-normal">
                      {asma.bestPrayerTime} • {asma.spiritualBenefit}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="p-3 rounded-xl bg-gradient-to-r from-amber-950/70 via-slate-950 to-emerald-950/70 border-2 border-amber-400/60 flex items-center justify-between gap-3 min-w-0 break-words whitespace-normal a4-section-no-break"
              style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
            >
              {reportQrDataUrl && (
                <div className="p-1 rounded-xl bg-amber-100 border border-amber-400 shrink-0 text-center">
                  <img
                    src={reportQrDataUrl}
                    alt="Scan for Mobile PDF Report"
                    className="w-14 h-14 object-contain mx-auto"
                  />
                  <span className="a4-qr-caption block text-[6px] font-mono font-black text-slate-950 mt-0.5">
                    SCAN LIVE REPORT
                  </span>
                </div>
              )}
              <div className="min-w-0 flex-1 break-words whitespace-normal">
                <div className="text-[8.5px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                  OFFICIAL SPIRITUAL DOSSIER ATTESTATION &amp; DYNAMIC QR MOBILE VERIFICATION
                </div>
                <div className="font-serif text-[12px] font-black text-amber-100 mt-0.5 break-words whitespace-normal">
                  {healerDisplayName} — {brandTitle}
                </div>
                <div className="text-[9px] text-emerald-300 font-mono break-words whitespace-normal">
                  📞 {healerDisplayMobile} • ✉️ {healerDisplayEmail} • 📍 {healerDisplayAddress}
                </div>
                <div className="text-[8.5px] text-amber-200/90 mt-0.5 break-words whitespace-normal">
                  Scan QR code with any smartphone camera for instant mobile verification of this personalized spiritual dossier.
                </div>
              </div>
              <img
                src={brandLogo}
                alt={brandTitle}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border-2 border-amber-400 shadow-lg shrink-0"
              />
            </div>
          </div>
        ),
      });
      trackModuleEnd('islamicVedicRemedies', modStart_islamicVedicRemedies);
    }

    // FINAL CLOSING CHAPTER (1–2 PAGES): AI-Generated Complete Report Summary in Simple Paragraph Format
    // including Next 10 Years Future (Without Remedies vs. With Remedies) based on Vedic + Parashar Astrology & Numerology,
    // ending with Heartfelt Thank You & Spiritual Blessings from the TATHASTU Family.
    const closingSummary: AiReportSummaryData =
      aiReportSummary ||
      buildClassicalFallbackSummary({
        profile: activeProfile,
        healerName: healerDisplayName,
        brandTitle,
        language,
      });

    const closingStartIdx = pages.length;
    pages.push({
      title: `Final Summary (Part 1 of 2): Complete Report Summary & Next 10 Years Future (${closingSummary.startYear}–${closingSummary.endYear})`,
      headImg: spiritualReportBanner,
      headLabel: 'Complete Summary • Vedic & Parashar',
      content: (
        <div className="space-y-2.5 text-[9.5px] leading-relaxed">
          <div className="p-2.5 rounded-xl bg-amber-950/35 border border-amber-500/45 flex flex-wrap items-center justify-between gap-2 text-[8.3px]">
            <div className="font-bold text-amber-200">
              Vedic Astrology + Numerology &amp; Parashar Hora (BPHS Vimshottari Mahadasha) Synthesis
            </div>
            <div className="font-mono text-emerald-300">
              {closingSummary.parasharMahadashaLabel} • Horizon: {closingSummary.startYear}–{closingSummary.endYear}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/90 border border-amber-500/40 space-y-2.5">
            <div className="border-b border-amber-500/30 pb-1.5">
              <h3 className="font-serif text-[11px] font-black text-amber-300 uppercase tracking-wide">
                1. Complete Report Summary in Simple Words ({activeProfile.name})
              </h3>
              <p className="text-[8px] text-amber-200/80 mt-0.5">
                Easy-to-understand overview combining your Vedic Kundli ({astro.rashi}, {astro.nakshatra}), Parashar Vimshottari Mahadasha, and Numerology (Mulank {m} &amp; Bhagyank {b}).
              </p>
            </div>
            <div className="space-y-2.5 text-slate-100 text-[9.6px] leading-[1.6] text-justify">
              {closingSummary.executiveSummaryParagraphs.slice(0, 2).map((para, idx) => (
                <p key={`exec-p-${idx}`}>{para}</p>
              ))}
              {closingSummary.parasharVedicFoundationParagraph && (
                <p className="text-amber-100/95">{closingSummary.parasharVedicFoundationParagraph}</p>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-950/30 border-2 border-rose-500/45 space-y-2.5">
            <div className="border-b border-rose-500/30 pb-1.5">
              <h3 className="font-serif text-[11px] font-black text-rose-200 uppercase tracking-wide">
                2. Without Remedies — Where Your Future Goes in the Next 10 Years ({closingSummary.startYear} to {closingSummary.endYear})
              </h3>
              <p className="text-[8px] text-rose-200/80 mt-0.5">
                Parashar Dasha Reference: {closingSummary.next10YearDashaSummary} • Honest guidance on what happens if imbalances remain uncorrected.
              </p>
            </div>
            <div className="space-y-2.5 text-slate-100 text-[9.6px] leading-[1.6] text-justify">
              {closingSummary.withoutRemedies10YearParagraphs.slice(0, 2).map((para, idx) => (
                <p key={`without-p-${idx}`}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      ),
    });

    pages.push({
      title: `Final Summary (Part 2 of 2): Next 10 Years Future With Remedies & Tathastu Family Blessings`,
      headImg: chakraHealingArt,
      headLabel: '10-Year Remedies & Tathastu Blessings',
      content: (
        <div className="space-y-2.5 text-[9.5px] leading-relaxed">
          <div className="p-3.5 rounded-xl bg-emerald-950/35 border-2 border-emerald-500/50 space-y-2.5">
            <div className="border-b border-emerald-500/30 pb-1.5">
              <h3 className="font-serif text-[11px] font-black text-emerald-200 uppercase tracking-wide">
                1. With Remedies — Where Your Future Reaches in the Next 10 Years ({closingSummary.startYear} to {closingSummary.endYear})
              </h3>
              <p className="text-[8px] text-emerald-200/85 mt-0.5">
                How Vedic + Parashar Astrology &amp; Numerology remedies transform your career, wealth, health, family peace, and long-term success.
              </p>
            </div>
            <div className="space-y-2.5 text-slate-100 text-[9.6px] leading-[1.6] text-justify">
              {closingSummary.withRemedies10YearParagraphs.slice(0, 2).map((para, idx) => (
                <p key={`with-p-${idx}`}>{para}</p>
              ))}
              {closingSummary.simpleRemedyRoadmapParagraph && (
                <p className="p-2.5 rounded-lg bg-slate-950/75 border border-emerald-500/30 text-emerald-100">
                  {closingSummary.simpleRemedyRoadmapParagraph}
                </p>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-950/55 via-slate-950 to-amber-950/45 border-2 border-amber-400/60 space-y-2.5 a4-no-clip">
            <div className="border-b border-amber-400/35 pb-1.5 a4-flex-safe">
              <h3 className="font-serif text-[11px] font-black text-amber-300 uppercase tracking-wide">
                2. Heartfelt Thank You From The TATHASTU Family &amp; Spiritual Blessings
              </h3>
              <span className="text-[8px] font-mono text-amber-200 uppercase a4-badge-wrap">
                {TATHASTU_BRAND_NAME} • {TATHASTU_TAGLINE}
              </span>
            </div>
            <p className="text-amber-50 text-[9.6px] leading-[1.6] text-justify">
              {closingSummary.tathastuThankYouParagraph}
            </p>
            <div className="space-y-1.5 pt-1">
              {closingSummary.spiritualBlessings.slice(0, 3).map((blessing, idx) => (
                <p
                  key={`blessing-${idx}`}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-950/45 border border-amber-400/35 text-amber-200 italic text-[9px] leading-snug"
                >
                  {blessing}
                </p>
              ))}
            </div>
          </div>

          <div
            className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/70 via-slate-950 to-emerald-950/70 border-2 border-amber-400/60 flex items-center justify-between gap-2.5 min-w-0 break-words whitespace-normal a4-section-no-break"
            style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
          >
            {reportQrDataUrl && (
              <div className="p-1 rounded-xl bg-amber-100 border border-amber-400 shrink-0 text-center">
                <img
                  src={reportQrDataUrl}
                  alt="Scan for Mobile PDF Report"
                  className="w-14 h-14 object-contain mx-auto"
                />
                <span className="block text-[6px] font-mono font-black text-slate-950 mt-0.5">
                  SCAN LIVE REPORT
                </span>
              </div>
            )}
            <div className="min-w-0 flex-1 break-words whitespace-normal">
              <div className="text-[8px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                WITH DIVINE GRATITUDE • OFFICIAL TATHASTU FAMILY ATTESTATION
              </div>
              <div className="font-serif text-[11px] font-black text-amber-100 mt-0.5 break-words whitespace-normal">
                Healer {healerDisplayName} — {brandTitle}
              </div>
              <div className="text-[8.5px] text-emerald-300 font-mono break-words whitespace-normal">
                📞 {healerDisplayMobile} • ✉️ {healerDisplayEmail} • 📍 {healerDisplayAddress}
              </div>
              <div className="text-[8px] text-amber-200/90 mt-0.5 break-words whitespace-normal">
                Om Shanti, Shanti, Shantih • Tathastu Divya Jyoti Sada Sahayate — May Divine Light Guide Your Path Always.
              </div>
            </div>
            <img
              src={brandLogo}
              alt={brandTitle}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border-2 border-amber-400 shadow-lg shrink-0"
            />
          </div>
        </div>
      ),
    });

    const closingEndIdx = pages.length;
    const actualClosingRange = {
      startPage: closingStartIdx + 3,
      endPage: closingEndIdx + 2,
      pageCount: closingEndIdx - closingStartIdx,
    };

    const isWhatsAppNotificationHubTab =
      sectionTitle.toLowerCase().includes('good/bad time') ||
      sectionTitle.toLowerCase().includes('whatsapp');

    if (includeActiveTabInPrint && !isWhatsAppNotificationHubTab) {
      pages.push({
        title: `Active Module View — ${sectionTitle}`,
        headImg: spiritualReportBanner,
        headLabel: sectionTitle,
        isCover: pages.length === 0,
        content: <div className="text-xs a4-section-no-break a4-no-clip">{children}</div>,
      });
    }

    // PAGE 1: DYNAMIC 'INDEX OF MODULES' BUILT FROM EXACT LIVE RENDERED PAGE RANGES (100% EXACT MATCH ACROSS PREVIEW, PRINT & DOWNLOAD PDF)
    const actualTotalPages = pages.length + 2;
    const indexPage = {
      title: `Page 1: Index of Modules & Master Spiritual Dossier Guide (${selectedModuleEntries.length} Active Modules • ${actualTotalPages} Pages)`,
      headImg: spiritualReportBanner,
      headLabel: 'Index of Modules',
      isCover: true,
      content: (
        <div className="space-y-2 text-xs a4-section-no-break a4-no-clip">
          <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/80 via-slate-950 to-indigo-950/80 border-2 border-amber-400/60 a4-flex-safe a4-no-clip">
            <div className="min-w-0 flex-1">
              <span className="text-[8px] font-mono uppercase tracking-widest text-amber-300 font-bold block">
                MASTER DOSSIER TABLE OF CONTENTS • ACTIVE MODULE DIRECTORY
              </span>
              <h3 className="font-serif text-[13px] font-black text-amber-100 leading-tight">
                INDEX OF MODULES INCLUDED IN THIS PERSONALIZED REPORT ({selectedModuleEntries.length} ACTIVE MODULES)
              </h3>
              <p className="text-[8.5px] text-slate-200 mt-0.5 leading-snug a4-numeric-wrap">
                Prepared exclusively for <strong className="text-amber-200">{activeProfile.name}</strong> (DOB: {activeProfile.dob} • Place: {activeProfile.pob || 'New Delhi'}) — Every page number below matches this Print Preview &amp; PDF 1:1.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-emerald-400/50 text-right a4-badge-wrap a4-numeric-wrap">
              <div className="text-[7.5px] font-mono uppercase text-emerald-300 font-bold">
                Total Dossier Length
              </div>
              <div className="font-mono text-sm font-black text-amber-200">
                {actualTotalPages} A4 Pages
              </div>
              <div className="text-[7.2px] font-mono text-sky-300">
                {selectedModuleEntries.length} Selected Module(s)
              </div>
            </div>
          </div>

          <div className="a4-index-table-card overflow-hidden rounded-xl border border-amber-500/45 bg-slate-950/95 a4-no-clip flex flex-col flex-1">
            <div className="a4-index-table-head grid grid-cols-12 bg-amber-950/70 border-b border-amber-500/40 px-2.5 py-2 text-[8px] font-bold text-amber-200 uppercase a4-grid-safe">
              <div className="col-span-3 pr-1.5">Module # &amp; Active Module Name</div>
              <div className="col-span-4 px-1.5 border-l border-amber-500/25">
                Chapters, Diagnostics &amp; Remedies Included
              </div>
              <div className="col-span-3 px-1.5 border-l border-amber-500/25">
                Key Personalized Result ({activeProfile.name})
              </div>
              <div className="col-span-2 pl-1.5 border-l border-amber-500/25 text-right">
                Page No.
              </div>
            </div>
            <div className="a4-index-table-body divide-y divide-amber-500/20">
              <div className="grid grid-cols-12 px-2.5 py-1 text-[8px] items-center bg-slate-900/70 leading-snug a4-grid-safe">
                <div className="col-span-3 pr-1.5 font-bold text-amber-200">
                  00. Index of Modules &amp; Executive Charter
                </div>
                <div className="col-span-4 px-1.5 border-l border-amber-500/20 text-slate-300">
                  Master Table of Contents, Active Module Directory &amp; Dedicated Executive Snapshot Page
                </div>
                <div className="col-span-3 px-1.5 border-l border-amber-500/20 text-emerald-300 font-mono a4-numeric-wrap">
                  Mulank {m} ({mPlanet.planet}) | Bhagyank {b} ({bPlanet.planet}) • {astro.rashi}
                </div>
                <div className="col-span-2 pl-1.5 border-l border-amber-500/20 text-right font-mono font-bold text-amber-300 a4-numeric-wrap">
                  Pages 1–2 (2p)
                </div>
              </div>
              {selectedModuleEntries.map((entry, idx) => {
                const rng = modulePageRangesMap[entry.key];
                const pgText =
                  rng && rng.startPage > 0
                    ? rng.startPage === rng.endPage
                      ? `Page ${rng.startPage} (1p)`
                      : `Pages ${rng.startPage}–${rng.endPage} (${rng.pageCount}p)`
                    : `${modulePageCounts[entry.key] || 1}p`;
                return (
                  <div
                    key={entry.key}
                    className="grid grid-cols-12 px-2.5 py-1 text-[8px] items-center leading-snug a4-grid-safe"
                  >
                    <div className="col-span-3 pr-1.5 font-bold text-amber-100">
                      {String(idx + 1).padStart(2, '0')}. {entry.title}
                    </div>
                    <div className="col-span-4 px-1.5 border-l border-amber-500/20 text-slate-300">
                      {entry.chaptersAndScope}
                    </div>
                    <div className="col-span-3 px-1.5 border-l border-amber-500/20 text-emerald-200 a4-numeric-wrap">
                      {entry.personalizedHighlight}
                    </div>
                    <div className="col-span-2 pl-1.5 border-l border-amber-500/20 text-right font-mono font-bold text-amber-300 a4-numeric-wrap">
                      {pgText}
                    </div>
                  </div>
                );
              })}
              <div className="grid grid-cols-12 px-2.5 py-1 text-[8px] items-center leading-snug bg-amber-950/35 a4-grid-safe">
                <div className="col-span-3 pr-1.5 font-bold text-amber-200">
                  {String(selectedModuleEntries.length + 1).padStart(2, '0')}. Complete Report Summary, 10-Year Future (With vs. Without Remedies) &amp; Tathastu Blessings
                </div>
                <div className="col-span-4 px-1.5 border-l border-amber-500/20 text-slate-200">
                  Simple Paragraph Summary (Vedic + Parashar Astrology &amp; Numerology), Next 10 Years Future Without vs. With Remedies, Thank You &amp; Spiritual Blessings
                </div>
                <div className="col-span-3 px-1.5 border-l border-amber-500/20 text-emerald-300 a4-numeric-wrap">
                  Parashar Dasha: {closingSummary.parasharMahadashaLabel} • {closingSummary.startYear}–{closingSummary.endYear}
                </div>
                <div className="col-span-2 pl-1.5 border-l border-amber-500/20 text-right font-mono font-bold text-amber-300 a4-numeric-wrap">
                  Pages {actualClosingRange.startPage}–{actualClosingRange.endPage} ({actualClosingRange.pageCount}p)
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    };

    // PAGE 2: DEDICATED SPACIOUS EXECUTIVE PERSONALIZED SNAPSHOT & CORE REMEDIES AT A GLANCE
    const executiveSnapshotPage = {
      title: `Page 2: Executive Personalized Snapshot & Core Remedies At A Glance (${activeProfile.name})`,
      headImg: spiritualReportBanner,
      headLabel: 'Executive Snapshot',
      isCover: false,
      content: (
        <div className="space-y-3 text-xs a4-section-no-break a4-no-clip">
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-950/70 via-slate-950 to-emerald-950/60 border-2 border-amber-400/55 a4-flex-safe a4-no-clip">
            <div className="min-w-0 flex-1">
              <span className="text-[9px] font-mono uppercase tracking-widest text-amber-300 font-bold block">
                EXECUTIVE CHARTER • QUICK REFERENCE SUMMARY
              </span>
              <h3 className="font-serif text-[14px] font-black text-amber-100 leading-tight mt-0.5">
                EXECUTIVE PERSONALIZED SNAPSHOT &amp; CORE REMEDIES AT A GLANCE ({activeProfile.name.toUpperCase()})
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-emerald-400/50 text-[9.5px] font-mono text-emerald-300 font-bold a4-badge-wrap a4-numeric-wrap">
              12-Month Validity: {reportDateRange.startFormatted} – {reportDateRange.endFormatted}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 text-[10.5px] leading-relaxed">
            <div className="p-3.5 rounded-xl bg-slate-900/95 border border-amber-500/35 space-y-1.5 a4-no-clip">
              <div className="font-bold text-amber-300 uppercase text-[11px]">
                1. Core Numerology &amp; Vedic Natal Pillars
              </div>
              <div className="text-slate-100">
                <strong>Mulank (Driver):</strong> #{m} ({mPlanet.planet}) • <strong>Bhagyank (Conductor):</strong> #{b} ({bPlanet.planet}) • <strong>Vedic Rashi:</strong> {astro.rashi} ({astro.nakshatra}, Pada {astro.pada})
              </div>
              <div className="text-emerald-300 font-mono a4-list-wrap a4-numeric-wrap">
                Friendly Numbers: {mPlanet.friendlyNumbers.join(', ')} • Lucky Days: {mPlanet.luckyDays.join(', ')} • Lucky Colors: {mPlanet.luckyColor}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/95 border border-amber-500/35 space-y-1.5 a4-no-clip">
              <div className="font-bold text-amber-300 uppercase text-[11px]">
                2. Name Spelling &amp; Mobile Frequency Alignment
              </div>
              <div className="text-slate-100 a4-numeric-wrap">
                <strong>Current Name:</strong> {activeProfile.name} (Compound #{nameAnalysis.totalChaldeanCompound} → Root #{nameAnalysis.chaldeanSingle}) • <strong>Best Tuned Spelling:</strong> {topPerfectChoice?.suggestedName || activeProfile.name} (Compound #{topPerfectChoice?.compoundNumber ?? nameAnalysis.totalChaldeanCompound} → Root #{topPerfectChoice?.singleDigit ?? nameAnalysis.chaldeanSingle})
              </div>
              <div className="text-sky-300 font-mono a4-numeric-wrap">
                Mobile Audit: {activeProfile.mobile || '9876543210'} → Root #{mobileAnalysis.singleDigit} ({mobileAnalysis.verdict}) • Top Career Sector: {career.perfectBusinesses[0]?.field || career.favorableProfessions[0] || 'Leadership'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/95 border border-amber-500/35 space-y-1.5 a4-no-clip">
              <div className="font-bold text-amber-300 uppercase text-[11px]">
                3. Primary 5-Pillar Ratna Gemstone &amp; Rudraksha Shield
              </div>
              <div className="text-slate-100">
                <strong>Primary Maharatna:</strong> {gemRecommend.lifeStone.primaryGem} ({gemRecommend.lifeStone.sanskritGem}) set in {gemRecommend.lifeStone.metal} on {gemRecommend.lifeStone.finger} ({gemRecommend.lifeStone.wearingDay})
              </div>
              <div className="text-emerald-300">
                <strong>Destiny Stone:</strong> {gemRecommend.destinyStone.primaryGem} • <strong>Personal Growth Stone:</strong> {nameAndGrowthRatna.personalGrowthStone.ratna.primaryGem}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/95 border border-amber-500/35 space-y-1.5 a4-no-clip">
              <div className="font-bold text-amber-300 uppercase text-[11px]">
                4. Daily Beej Mantra, Vastu Direction &amp; Healer Attestation
              </div>
              <div className="text-slate-100">
                <strong>Daily Power Mantra:</strong> &ldquo;{bPlanet.beejMantra}&rdquo; (Chant 108x Every Morning) • <strong>Prime Vastu Disha:</strong> East / North-East (Ishan Kon)
              </div>
              <div className="text-amber-200 a4-numeric-wrap">
                <strong>Authorized Healer:</strong> {healerDisplayName} ({brandTitle}) • 📞 {healerDisplayMobile}
              </div>
            </div>
          </div>
        </div>
      ),
    };

    pages.unshift(indexPage, executiveSnapshotPage);
    return pages;
  };

  const isWhatsAppHubActiveScreen =
    sectionTitle.toLowerCase().includes('good/bad time') ||
    sectionTitle.toLowerCase().includes('whatsapp');
  const shouldBuildA4Pages = Boolean(
    activeProfile &&
      (isPrintPreviewOpen || needsOffscreenPdfCapture || isGeneratingPdf || isPrintMediaActive)
  );
  const discreteA4Pages = shouldBuildA4Pages ? buildDiscreteA4Pages() : [];
  const estimatedPageCount = useMemo(() => {
    const modulesSum = (Object.keys(modulePageCounts) as (keyof ReportSectionSelection)[]).reduce(
      (sum, key) => sum + (selectedSections[key] ? modulePageCounts[key] : 0),
      0
    );
    return 2 + modulesSum + (includeActiveTabInPrint && !isWhatsAppHubActiveScreen ? 1 : 0);
  }, [modulePageCounts, selectedSections, includeActiveTabInPrint, isWhatsAppHubActiveScreen]);
  const totalPageCount = shouldBuildA4Pages ? discreteA4Pages.length : estimatedPageCount;

  const SHREE_YANTRA_PLATE_IMAGE_PATH = '/assets/aistudio/wp8754154_d55216c3.jpg';

  const renderContextualChapterVisualFiller = (
    headImg: string,
    headLabel: string,
    cleanTitle: string,
    pageNum: number
  ) => {
    if (!activeProfile || !multiSectionReportData) return null;
    const fillerMPlanet = PLANETARY_PROFILES[multiSectionReportData.m] || PLANETARY_PROFILES[1];
    const fillerBPlanet = PLANETARY_PROFILES[multiSectionReportData.b] || PLANETARY_PROFILES[1];
    const isIslamicPage =
      headImg === islamicNoorArt ||
      cleanTitle.toLowerCase().includes('islamic') ||
      cleanTitle.toLowerCase().includes('dhikr') ||
      headLabel.toLowerCase().includes('adad');

    const primaryAsma = multiSectionReportData.islamicReport?.primaryAsmaRemedy;

    return (
      <div
        className="a4-dynamic-page-spacer a4-section-no-break a4-no-clip"
        style={{
          pageBreakInside: 'avoid',
          breakInside: 'avoid',
          overflowWrap: 'anywhere',
          whiteSpace: 'normal',
          wordBreak: 'break-word',
        }}
      >
        <div className="rounded-xl border border-amber-500/45 bg-slate-950/92 p-2.5 grid grid-cols-12 gap-2.5 items-center shadow-md a4-grid-safe">
          {/* Left Highlighted Spiritual Key Box */}
          <div className="col-span-5 p-2 rounded-lg bg-amber-950/45 border border-amber-500/35 space-y-0.5 min-w-0">
            <div className="text-[7.5px] font-mono uppercase tracking-wider text-amber-300 font-bold">
              {isIslamicPage
                ? `ILM-UL-ADAD SPIRITUAL DIRECTIVE • PAGE #${pageNum}`
                : `KEY SPIRITUAL DIRECTIVE • PAGE #${pageNum}`}
            </div>
            <div className="text-[9px] font-serif font-bold text-amber-100 leading-snug">
              {cleanTitle}
            </div>
            <div className="text-[8px] text-slate-200 leading-snug">
              {isIslamicPage ? (
                <>
                  Calibrated for <strong className="text-amber-200">{activeProfile.name}</strong> • Adad #{multiSectionReportData.m} &amp; Destiny Adad #{multiSectionReportData.b}
                </>
              ) : (
                <>
                  Calibrated for <strong className="text-amber-200">{activeProfile.name}</strong> • Mulank #{multiSectionReportData.m} ({fillerMPlanet.planet}) &amp; Bhagyank #{multiSectionReportData.b} ({fillerBPlanet.planet})
                </>
              )}
            </div>
          </div>

          {/* Center Aspect-Ratio-Locked Unstretched Sacred Yantra Plate (Shree Yantra for Vedic/General, Islamic Noor Geometry for Islamic Remedies) */}
          <div className="col-span-2 flex flex-col items-center justify-center min-w-0 overflow-hidden">
            {isIslamicPage ? (
              <>
                <div className="relative w-14 h-14 rounded-lg overflow-hidden border-2 border-emerald-400 shadow-lg shrink-0 bg-slate-900">
                  <img
                    src={islamicNoorArt}
                    alt={`Ilm-ul-Adad Noor Geometry Page ${pageNum}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
                  >
                    <rect x="22" y="22" width="56" height="56" fill="none" stroke="#6EE7B7" strokeWidth="2" />
                    <rect
                      x="22"
                      y="22"
                      width="56"
                      height="56"
                      fill="none"
                      stroke="#FDE68A"
                      strokeWidth="2"
                      transform="rotate(45 50 50)"
                    />
                    <circle cx="50" cy="50" r="16" fill="none" stroke="#FDE68A" strokeWidth="1.8" />
                  </svg>
                </div>
              </>
            ) : (
              <>
                <div className="relative w-14 h-14 rounded-lg overflow-hidden border-2 border-amber-400 shadow-lg shrink-0 bg-[#f6ec65] p-0.5 flex items-center justify-center">
                  <img
                    src={SHREE_YANTRA_PLATE_IMAGE_PATH}
                    alt={`Sacred Shree Yantra Plate Page ${pageNum}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
              </>
            )}
          </div>

          {/* Right Highlighted Remedy & Mantra Box */}
          <div className="col-span-5 p-2 rounded-lg bg-emerald-950/45 border border-emerald-500/35 space-y-0.5 min-w-0">
            {isIslamicPage ? (
              <>
                <div className="text-[7.5px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  PRESCRIBED WAZIFA &amp; SADAQAH BOX
                </div>
                <div className="text-[8.5px] font-bold text-emerald-200 leading-snug">
                  Dhikr: {primaryAsma ? `${primaryAsma.transliteration} (${primaryAsma.recommendedDailyCount})` : 'Ya Allahu Ya Rahmanu (100x Daily)'}
                </div>
                <div className="text-[8px] text-slate-200 leading-snug">
                  Best Prayer Time: {primaryAsma?.bestPrayerTime || 'After Fajr & Maghrib'} • Guided by <strong className="text-amber-200">{healerDisplayName}</strong>
                </div>
              </>
            ) : (
              <>
                <div className="text-[7.5px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  PRESCRIBED SANKALPA &amp; REMEDY BOX
                </div>
                <div className="text-[8.5px] font-bold text-emerald-200 leading-snug">
                  Mantra: &ldquo;{fillerBPlanet.beejMantra}&rdquo; (108x Daily)
                </div>
                <div className="text-[8px] text-slate-200 leading-snug">
                  Sacred Shree Yantra Direction: North-East (Ishan Kon) • Healer <strong className="text-amber-200">{healerDisplayName}</strong>
                  {!isHealerReport && (
                    <span className="block text-[7.5px] text-amber-200 mt-0.5">
                      Visit <strong className="text-emerald-300 font-mono">www.tathastulight.com</strong> for 100% genuine &amp; authentic Rudraksha, Crystals, Home Cleansing Material, Precious &amp; Semi-Precious Stones.
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderSacredClosingBlessingBanner = () => {
    if (!activeProfile) return null;
    return (
      <div
        className="a4-dynamic-page-spacer a4-section-no-break"
        style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
      >
        <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/90 via-slate-950/95 to-emerald-950/90 border-2 border-amber-400/75 text-center space-y-1 shadow-lg">
          <div className="text-[9px] font-serif font-bold tracking-widest text-amber-300 uppercase">
            ॥ सर्वे भवन्तु सुखिनः • सर्वे सन्तु निरामयाः • तथास्तु ॥
          </div>
          <p className="text-[9.5px] text-amber-100 leading-snug italic">
            "Infinite Gratitude to the Supreme Universe &amp; Divine Cosmic Intelligence. May the sacred vibrations of your numbers, planets, and mantras illuminate every step of <strong className="text-amber-300 not-italic">{activeProfile.name}</strong>'s life with boundless health, abundance, harmony, and spiritual grace."
          </p>
          <div className="inline-block px-3 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-[9px] font-serif font-black tracking-wider text-emerald-300 uppercase">
            ✨ Thank You for Being a Cherished Part of the TATHASTU Family — One Place, Every Divine Solution! ✨
          </div>
          {!isHealerReport && (
            <div className="text-[8.5px] text-amber-200 font-semibold pt-0.5">
              Visit <strong className="text-emerald-300 font-mono">www.tathastulight.com</strong> for 100% Genuine &amp; Authentic Rudraksha, Crystals, Home Cleansing Material, Precious &amp; Semi-Precious Stones.
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDiscreteA4PagesStack = (scaleFactor?: number) => {
    const useScaledSlots = typeof scaleFactor === 'number' && scaleFactor > 0 && scaleFactor < 0.999;
    const sheetBaseW = isLandscapeReport ? 1123 : 794;
    const sheetBaseH = isLandscapeReport ? 794 : 1123;
    return (
      <div className={useScaledSlots ? 'space-y-3 sm:space-y-5 flex flex-col items-center' : 'space-y-6 print:space-y-0'}>
        {discreteA4Pages.map((pg, idx) => {
          const cleanTitle = pg.title.replace(/^Page\s+\d+[A-Z]?:\s*/i, '');
          const dynamicTitle = `Page ${idx + 1}: ${cleanTitle}`;
          const isLastPage = idx === discreteA4Pages.length - 1;
          const sheetNode = (
            <div
              className={`a4-sheet-page rounded-2xl a4-text-box-wrap a4-no-clip ${
                isLandscapeReport ? 'a4-landscape-sheet-page' : ''
              }`}
              style={{
                pageBreakInside: 'avoid',
                breakInside: 'avoid',
                overflowWrap: 'anywhere',
                whiteSpace: 'normal',
                wordBreak: 'break-word',
              }}
            >
              {renderA4PageSpiritualBackground()}
              {renderCenteredBrandWatermark()}
              {renderA4PageTopHeader(dynamicTitle, pg.headImg, pg.headLabel, pg.isCover)}
              <A4AutoFitBody orientationKey={`${reportOrientation}-${idx}-${totalPageCount}`}>
                <div
                  className="a4-page-main-content a4-section-no-break a4-no-clip space-y-2"
                  style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
                >
                  <A4HighlightedContent>{pg.content}</A4HighlightedContent>
                </div>
                {!isLastPage &&
                  renderContextualChapterVisualFiller(pg.headImg, pg.headLabel, cleanTitle, idx + 1)}
                {isLastPage && renderSacredClosingBlessingBanner()}
              </A4AutoFitBody>
              {renderA4PageHealerFooter(idx + 1)}
            </div>
          );

          if (useScaledSlots) {
            const slotW = Math.floor(sheetBaseW * scaleFactor);
            const slotH = Math.floor(sheetBaseH * scaleFactor);
            return (
              <div
                key={idx}
                className="mx-auto shrink-0 shadow-2xl"
                style={{
                  width: `${slotW}px`,
                  height: `${slotH}px`,
                  overflow: 'hidden',
                  borderRadius: '10px',
                }}
              >
                <div
                  style={{
                    width: `${sheetBaseW}px`,
                    height: `${sheetBaseH}px`,
                    transform: `scale(${scaleFactor})`,
                    transformOrigin: 'top left',
                  }}
                >
                  {sheetNode}
                </div>
              </div>
            );
          }

          return <React.Fragment key={idx}>{sheetNode}</React.Fragment>;
        })}
      </div>
    );
  };

  const renderQuickCheckboxesPanel = () => {
    if (!activeProfile || !showExportOptionsPanel) return null;
    return (
      <div className="mt-4 p-4 rounded-2xl bg-slate-950/95 border border-amber-400/50 space-y-3 animate-fade-in no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-500/20 pb-2.5">
          <div>
            <h4 className="font-serif text-sm font-bold text-amber-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" />
              <span>
                Select Modules for Dynamic A4 Portrait PDF / Print ({reportDateRange.startFormatted} – {reportDateRange.endFormatted})
              </span>
            </h4>
            <p className="text-[11px] text-amber-300/75">
              PDF page count automatically adjusts to your selected active modules. Centered watermark is fixed at 11% across every A4 page.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAllModules}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-500/40 text-[11px] font-bold cursor-pointer"
            >
              Select All Modules
            </button>
            <button
              type="button"
              onClick={handleSelectCoreFour}
              className="px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300 border border-amber-500/30 text-[11px] font-bold cursor-pointer"
            >
              Core Modules
            </button>
            <button
              type="button"
              onClick={() => setShowExportOptionsPanel(false)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {MODULE_OPTIONS.map((item) => {
            const checked = selectedSections[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleSectionCheckbox(item.key)}
                className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                  checked
                    ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-amber-500/30'
                }`}
              >
                {checked ? (
                  <CheckSquare className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs font-bold">{item.label}</div>
                  <div className="text-[10px] opacity-80 mt-0.5">{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-amber-500/20">
          {!isWhatsAppHubActiveScreen ? (
            <button
              type="button"
              onClick={() => setIncludeActiveTabInPrint((prev) => !prev)}
              className="flex items-center gap-2 text-xs text-amber-200 cursor-pointer"
            >
              {includeActiveTabInPrint ? (
                <CheckSquare className="w-4 h-4 text-emerald-400" />
              ) : (
                <Square className="w-4 h-4 text-slate-500" />
              )}
              <span>Also append currently open screen tab ({sectionTitle}) as an extra A4 page</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">
              Direct WhatsApp &amp; Daily Alerts Hub is a live healer service and is excluded from Report PDF.
            </span>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenPrintPreview}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Download PDF ({totalPageCount} Pages)</span>
            </button>

            <button
              type="button"
              onClick={handleDirectWhatsAppReport}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp PDF Report</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const reportToolbarContextValue: ReportToolbarContextValue = {
    healerDisplayName,
    brandTitle,
    healerDisplayMobile,
    totalPageCount,
    selectedCount,
    totalModulesCount: MODULE_OPTIONS.length,
    showExportOptionsPanel,
    toggleExportOptionsPanel: () => setShowExportOptionsPanel((prev) => !prev),
    openPrintPreview: handleOpenPrintPreview,
    sendWhatsAppPdfReport: handleDirectWhatsAppReport,
    renderQuickCheckboxesPanel,
  };

  return (
    <ReportToolbarContext.Provider value={reportToolbarContextValue}>
    <div className="w-full space-y-4">
      {latestBroadcast && latestBroadcast.category !== 'update' && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-950/90 via-indigo-950/90 to-slate-900 border border-amber-400/50 px-3 sm:px-4 py-2.5 flex items-start sm:items-center justify-between gap-2.5 text-xs text-amber-100 no-print">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 font-black text-[10px] uppercase shrink-0">
              <Bell className="w-3 h-3" />
              <span>{latestBroadcast.category}</span>
            </span>
            <strong className="text-amber-200 break-words">{latestBroadcast.title}:</strong>
            <span className="break-words">{latestBroadcast.message}</span>
            {latestBroadcast.couponCode && (
              <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400/50 text-emerald-300 font-mono font-bold">
                Code: {latestBroadcast.couponCode}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDismissedBroadcastId(latestBroadcast.id)}
            className="text-slate-400 hover:text-amber-200 p-1 cursor-pointer shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {shareToast && (
        <div className="p-3 rounded-xl bg-emerald-950 border border-emerald-500/50 text-emerald-200 text-xs font-semibold flex items-center gap-2 no-print">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{shareToast}</span>
        </div>
      )}

      {/* Floating Print / Download PDF button is Desktop-only; on Mobile it lives cleanly in the Side Panel & Dashboard header so it never overlaps buttons/cards */}
      {activeProfile && (
        <div className="hidden md:flex fixed right-4 bottom-6 z-40 flex-col gap-2 no-print">
          <button
            type="button"
            onClick={handleOpenPrintPreview}
            className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-2xl flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Download PDF</span>
          </button>
        </div>
      )}

      {activeProfile &&
        isPrintPreviewOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9990] bg-slate-950/95 backdrop-blur-md flex flex-col animate-fade-in no-print">
            <div className="w-full bg-slate-900 border-b-2 border-amber-400/50 px-3 sm:px-6 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 sm:py-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-3 shadow-xl shrink-0">
              <div className="flex items-center justify-between gap-2 sm:gap-3 min-w-0">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300 shrink-0">
                    <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="font-serif text-sm sm:text-lg font-black text-amber-100 truncate">
                        <span className="sm:hidden">Print Preview — {activeProfile.name}</span>
                        <span className="hidden sm:inline">
                          {isLandscapeReport ? 'A4 Landscape Print Preview' : 'A4 Portrait Print Preview'} — {activeProfile.name}
                        </span>
                      </h3>
                      <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-400/50 text-emerald-300 font-mono text-[10px] font-bold shrink-0">
                        {totalPageCount} A4 Pages ({isLandscapeReport ? '297mm × 210mm' : '210mm × 297mm'})
                      </span>
                    </div>
                    <p className="hidden sm:block text-[11px] text-amber-200/80">
                      Branding: <strong>{TATHASTU_BRAND_NAME} ({TATHASTU_TAGLINE})</strong> • Exact 1:1 WYSIWYG Parity across Print Preview, Print &amp; PDF Download
                    </p>
                  </div>
                </div>

                {/* Custom Portrait / Landscape Report Mode Toggle (Forces @page { size: landscape; } in Landscape Report mode) */}
                <div className="flex items-center bg-slate-950 border border-amber-500/40 rounded-lg p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setReportOrientation('portrait')}
                    className={`px-2 py-1 rounded-md text-[10px] sm:text-[11px] font-bold cursor-pointer transition-all whitespace-nowrap ${
                      !isLandscapeReport
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-amber-200/80 hover:text-amber-100'
                    }`}
                  >
                    Portrait
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOrientation('landscape')}
                    className={`px-2 py-1 rounded-md text-[10px] sm:text-[11px] font-bold cursor-pointer transition-all whitespace-nowrap ${
                      isLandscapeReport
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-amber-200/80 hover:text-amber-100'
                    }`}
                  >
                    Landscape Report
                  </button>
                </div>
              </div>

              {/* Zoom +/- Box: Desktop only (mobile supports native screen pinch-zoom) */}
              <div className="hidden sm:flex items-center gap-1.5 bg-slate-950 border border-amber-500/35 rounded-xl px-2.5 py-1">
                <button
                  type="button"
                  onClick={() => setPreviewScale((s) => Math.max(60, s - 10))}
                  className="p-1 text-amber-300 hover:text-white cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold text-amber-200 px-1.5">
                  {previewScale}%
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewScale((s) => Math.min(isWindowsFullPage ? 135 : 115, s + 10))}
                  className="p-1 text-amber-300 hover:text-white cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                {isWindowsFullPage && (
                  <button
                    type="button"
                    onClick={() => setWindowsSpreadView((prev) => !prev)}
                    className={`ml-1.5 px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border cursor-pointer transition-all ${
                      windowsSpreadView
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 text-amber-200 border-amber-500/40 hover:bg-slate-800'
                    }`}
                    title="Toggle Full-Page Single vs Side-by-Side 2-Page Spread on Windows"
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    <span>{windowsSpreadView ? '2-Page Spread' : '1-Page Full'}</span>
                  </button>
                )}
              </div>

              {/* Action Buttons: Clean 1-line row on mobile (Download, Print without page count, Close Preview) */}
              <div className="grid grid-cols-3 gap-1.5 w-full sm:w-auto sm:flex sm:flex-wrap sm:items-center sm:gap-2">
                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={handleDownloadPdfDirectly}
                  className="px-2 py-2 sm:px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-[11px] sm:text-xs flex items-center justify-center gap-1 sm:gap-1.5 shadow-lg cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span ref={pdfProgressLabelRef} className="truncate">
                    {isGeneratingPdf ? `PDF 0/${totalPageCount}` : 'Download PDF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintPdfReport}
                  className="px-2 py-2 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] sm:text-xs flex items-center justify-center gap-1 sm:gap-1.5 shadow-lg cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="sm:hidden">Print</span>
                  <span className="hidden sm:inline">Print All {totalPageCount} Pages</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPrintPreviewOpen(false)}
                  className="px-2 py-2 sm:px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="truncate">Close Preview</span>
                </button>
              </div>
            </div>

            <div
              ref={previewViewportRef}
              className="report-a4-preview-viewport flex-1 overflow-y-auto overflow-x-hidden px-2 py-2.5 sm:p-6 flex justify-center bg-slate-950/95"
            >
              {isMobileViewport ? (
                <div className="w-full flex flex-col items-center">
                  {renderDiscreteA4PagesStack(
                    Math.max(
                      0.24,
                      Math.min(
                        1,
                        (Math.max(240, previewViewportWidth > 200 ? previewViewportWidth : viewportWidth) - 16) /
                          (isLandscapeReport ? 1123 : 794)
                      )
                    )
                  )}
                </div>
              ) : (
                <div
                  className={`origin-top transition-transform duration-200 ${
                    isWindowsFullPage && windowsSpreadView
                      ? '[&>div]:grid [&>div]:grid-cols-1 [&>div]:2xl:grid-cols-2 [&>div]:gap-6 [&>div]:space-y-0'
                      : ''
                  }`}
                  style={{ transform: `scale(${previewScale / 100})` }}
                >
                  {renderDiscreteA4PagesStack()}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {activeProfile && needsOffscreenPdfCapture && (
        <div
          ref={pdfCaptureContainerRef}
          aria-hidden="true"
          className={`a4-pdf-capture-mode no-print ${isLandscapeReport ? 'a4-landscape-capture' : ''}`}
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            width: isLandscapeReport ? '1123px' : '794px',
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          {renderDiscreteA4PagesStack()}
        </div>
      )}

      <div className="w-full">
        <div
          className={`no-print relative border-2 border-amber-500/35 bg-gradient-to-b from-slate-900/95 via-slate-950/98 to-slate-900/95 shadow-2xl overflow-x-clip ${
            isWindowsFullPage ? 'rounded-2xl' : isMobileAppMode ? 'rounded-2xl' : 'rounded-3xl'
          }`}
        >
          {activeProfile && renderCenteredBrandWatermark()}

          <div
            className={`report-snap-flow a4-no-clip relative z-10 ${
              isWindowsFullPage ? 'p-5 lg:p-8 xl:p-10' : isMobileAppMode ? 'p-3 sm:p-5' : 'p-4 sm:p-6 lg:p-8'
            }`}
          >
            {children}
          </div>

          {activeProfile && (
            <div className="relative z-10 px-3 sm:px-6 pb-4">
              {renderA4PageHealerFooter(1, undefined, true)}
            </div>
          )}
        </div>

        {shouldBuildA4Pages && !isGeneratingPdf && (
          <div className="hidden print:block a4-print-root">
            {renderDiscreteA4PagesStack()}
          </div>
        )}
      </div>

      {restrictionModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-amber-500/60 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400 block">
                    Restricted Action
                  </span>
                  <h3 className="font-serif text-lg font-bold text-amber-100">
                    {restrictionModal.actionAttempted}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={closeRestrictionModal}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              For security and data integrity, <strong>{restrictionModal.actionAttempted}</strong> requires an active plan or Master Admin authorization. Please contact Tathastu Divine Light Admin Support:
            </p>

            <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Admin Helpline:</span>
                <a
                  href={`tel:+91${TATHASTU_ADMIN_PHONE}`}
                  className="font-mono font-bold text-amber-300 hover:underline"
                >
                  +91 {TATHASTU_ADMIN_PHONE}
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Official Email:</span>
                <a
                  href={`mailto:${TATHASTU_ADMIN_EMAIL}`}
                  className="font-mono font-bold text-emerald-300 hover:underline"
                >
                  {TATHASTU_ADMIN_EMAIL}
                </a>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <a
                href={`https://wa.me/91${TATHASTU_ADMIN_PHONE}?text=${encodeURIComponent(
                  validateAndNormalizeLocaleText(
                    translateMultilineBlock(
                      `Namaste Admin, I need assistance with ${restrictionModal.actionAttempted} on ${TATHASTU_APP_NAME} (${currentAccount.email}).`,
                      language
                    ),
                    language,
                    { context: 'whatsapp' }
                  ).sanitizedText
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Admin</span>
              </a>
              <button
                type="button"
                onClick={closeRestrictionModal}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Modal removed — PDF is shared directly via WhatsApp */}
    </div>
    </ReportToolbarContext.Provider>
  );
};
