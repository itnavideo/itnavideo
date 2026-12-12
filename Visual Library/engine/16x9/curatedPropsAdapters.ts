import { VIDEO_DESIGN_FLOORS } from '@/Visual Library/engine/core/themeBridge';
import type { SceneCompositionRequest } from '@/Visual Library/engine/core/types';

interface NormalizedStep {
  title: string;
  description: string;
  label: string;
  badge: string;
}

const STEP_PALETTE = ['#10B981', '#0284C7', '#D97706', '#7C3AED', '#EA580C', '#059669'];

function resolveTheme(req: SceneCompositionRequest): 'dark' | 'light' {
  return req.runtime?.palette?.isDark === false ? 'light' : 'dark';
}

function resolveAccent(req: SceneCompositionRequest): string {
  return req.runtime?.palette?.primary || req.runtime?.palette?.accent || '#10B981';
}

function resolveSteps(req: SceneCompositionRequest): NormalizedStep[] {
  if (req.steps && req.steps.length > 0) {
    return req.steps.map((s, idx) => ({
      title: s.title,
      description: s.description || '',
      label: s.label || String(idx + 1).padStart(2, '0'),
      badge: s.badge || `Step ${idx + 1}`,
    }));
  }

  if (req.bulletItems && req.bulletItems.length > 0) {
    return req.bulletItems.map((item, idx) => {
      const [head, ...rest] = item.split(/[:\-–—]/);
      const hasSplit = rest.length > 0 && head.trim().length <= 42;
      return {
        title: hasSplit ? head.trim() : item.trim(),
        description: hasSplit ? rest.join(' ').trim() : '',
        label: String(idx + 1).padStart(2, '0'),
        badge: `Step ${idx + 1}`,
      };
    });
  }

  if (req.bodyText?.trim()) {
    const sentences = req.bodyText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);
    if (sentences.length > 0) {
      return sentences.map((s, idx) => ({
        title: s,
        description: '',
        label: String(idx + 1).padStart(2, '0'),
        badge: `Point ${idx + 1}`,
      }));
    }
  }

  if (req.headingText?.trim()) {
    return [
      {
        title: req.headingText.trim(),
        description: req.subheadingText?.trim() || '',
        label: '01',
        badge: 'Key Point',
      },
    ];
  }

  return [];
}

function resolveChartData(req: SceneCompositionRequest) {
  if (req.chartData && req.chartData.length > 0) {
    return req.chartData.map((d, i) => ({
      label: d.label,
      value: d.value,
      formattedValue: d.formattedValue ?? String(d.value),
      color: d.color || STEP_PALETTE[i % STEP_PALETTE.length],
    }));
  }

  const steps = resolveSteps(req);
  if (steps.length > 0) {
    return steps.map((s, i) => ({
      label: s.title.slice(0, 18),
      value: Math.max(10, Math.round(100 - i * (60 / Math.max(1, steps.length)))),
      formattedValue: s.badge,
      color: STEP_PALETTE[i % STEP_PALETTE.length],
    }));
  }

  if (req.numberStat) {
    return [
      {
        label: req.numberStat.label,
        value: req.numberStat.value,
        formattedValue: `${req.numberStat.prefix || ''}${req.numberStat.value}${req.numberStat.suffix || ''}`,
        color: resolveAccent(req),
      },
    ];
  }

  return undefined;
}

function adaptNumberProps(assetId: string, req: SceneCompositionRequest): Record<string, any> {
  const theme = resolveTheme(req);
  const color = resolveAccent(req);
  const stat = req.numberStat;
  const formatted = stat
    ? `${stat.prefix || ''}${stat.value}${stat.suffix || ''}`
    : req.headingText || '';
  const title = stat?.label || req.headingText || '';
  const subtitle = req.subheadingText || req.bodyText || '';

  switch (assetId) {
    case 'number:counter':
      return {
        toValue: stat?.value ?? 0,
        prefix: stat?.prefix || '',
        suffix: stat?.suffix || '',
        label: title,
        theme,
        color,
      };
    case 'number:kpi-widget':
      return {
        title,
        metric: formatted,
        delta: subtitle || undefined,
        benchmarkText: req.bodyText || '',
        theme,
        color,
      };
    case 'number:percentage':
    case 'number:progress-bar':
    case 'number:circular-progress':
    case 'number:donut-progress':
    case 'chart:gauge':
      return {
        title,
        subtitle,
        label: title,
        value: stat?.value ?? 0,
        percentage: stat?.value ?? 0,
        theme,
        color,
        accentColor: color,
      };
    case 'card:stat-card':
      return {
        metricValue: formatted,
        metricLabel: title,
        trendText: subtitle || '',
        theme,
        color,
      };
    default:
      return { title, subtitle, theme, color };
  }
}

function adaptSequentialProps(assetId: string, req: SceneCompositionRequest): Record<string, any> {
  const theme = resolveTheme(req);
  const color = resolveAccent(req);
  const title = req.headingText || '';
  const subtitle = req.subheadingText || '';
  const steps = resolveSteps(req);

  if (steps.length === 0) {
    return { title, subtitle, theme };
  }

  switch (assetId) {
    case 'diagram:process-steps':
      return {
        title,
        subtitle,
        theme,
        steps: steps.map((s, i) => ({
          stepNumber: s.label,
          title: s.title,
          description: s.description,
          status: i === 0 ? 'active' : 'upcoming',
          badge: s.badge,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
    case 'diagram:timeline':
      return {
        title,
        subtitle,
        theme,
        events: steps.map((s, i) => ({
          timeOrDate: s.badge,
          title: s.title,
          description: s.description,
          badge: s.label,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
    case 'diagram:history-timeline':
      return {
        title,
        subtitle,
        theme,
        history: steps.map((s, i) => ({
          yearOrEra: s.badge || s.label,
          title: s.title,
          description: s.description || subtitle,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
    case 'diagram:milestone':
      return {
        title,
        subtitle,
        theme,
        milestones: steps.map((s, i) => ({
          numberText: s.label,
          label: s.title,
          achievedDate: s.description || s.badge,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
    case 'diagram:roadmap':
      return {
        title,
        subtitle,
        theme,
        phases: steps.map((s, i) => ({
          quarter: s.label,
          phaseName: s.title,
          deliverables: s.description ? [s.description] : [s.badge],
          status: i === 0 ? 'active' : 'planned',
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
    case 'chart:funnel':
      return {
        title,
        subtitle,
        theme,
        stages: steps.map((s, i) => ({
          label: s.title,
          countText: s.description || s.badge,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
    case 'chart:pyramid':
      return {
        title,
        subtitle,
        theme,
        tiers: steps.map((s, i) => ({
          label: s.title,
          description: s.description,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
    case 'graphic:staircase-growth':
      return {
        title,
        subtitle,
        theme,
        accentColor: color,
        steps: steps.map((s) => ({ label: s.title, description: s.description })),
      };
    default:
      return {
        title,
        subtitle,
        theme,
        items: steps.map((s) => s.title),
        steps: steps.map((s, i) => ({
          stepNumber: s.label,
          title: s.title,
          description: s.description,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
  }
}

function adaptComparisonProps(assetId: string, req: SceneCompositionRequest): Record<string, any> {
  const theme = resolveTheme(req);
  const title = req.headingText || '';
  const subtitle = req.subheadingText || '';
  const comp = req.comparison;
  const steps = resolveSteps(req);
  const mid = Math.ceil(steps.length / 2);
  const leftPoints = comp?.leftPoints || req.pros || steps.slice(0, mid).map((s) => s.title);
  const rightPoints = comp?.rightPoints || req.cons || steps.slice(mid).map((s) => s.title);

  switch (assetId) {
    case 'card:pros-cons':
      return {
        title,
        subtitle,
        topic: title,
        theme,
        pros: leftPoints,
        cons: rightPoints,
      };
    case 'card:before-after':
      return {
        title,
        subtitle,
        theme,
        beforeHeadline: comp?.leftLabel || 'Before',
        beforePoints: leftPoints,
        afterHeadline: comp?.rightLabel || 'After',
        afterPoints: rightPoints,
      };
    case 'diagram:comparison-table':
      return {
        title,
        subtitle,
        theme,
        columnAHeader: comp?.leftLabel || 'Option A',
        columnBHeader: comp?.rightLabel || 'Option B',
        features:
          comp?.rows ||
          steps.map((s) => ({
            featureName: s.title,
            optionA: s.description || 'Standard',
            optionB: s.badge || 'Optimized',
          })),
      };
    case 'card:ranking-list':
      return {
        title,
        subtitle,
        theme,
        rankings: steps.map((s, i) => ({
          rank: i + 1,
          label: s.title,
          detail: s.description || s.badge,
          scoreText: s.badge,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      };
    case 'card:splitscreen':
      return {
        title,
        theme,
        leftHeadline: comp?.leftLabel || leftPoints[0] || 'Before',
        leftBody: leftPoints.slice(0, 3).join(' • ') || subtitle,
        rightHeadline: comp?.rightLabel || rightPoints[0] || 'After',
        rightBody: rightPoints.slice(0, 3).join(' • ') || req.bodyText || '',
      };
    case 'graphic:problem-solution':
      return {
        headline: title || 'KEY CONTRAST',
        problemTitle: comp?.leftLabel || 'THE PROBLEM',
        problemBullets: leftPoints.length > 0 ? leftPoints : [subtitle || title],
        solutionTitle: comp?.rightLabel || 'THE SOLUTION',
        solutionBullets: rightPoints.length > 0 ? rightPoints : [req.bodyText || title],
      };
    default:
      return {
        title,
        subtitle,
        theme,
        leftLabel: comp?.leftLabel || 'Problem',
        rightLabel: comp?.rightLabel || 'Solution',
        leftPoints,
        rightPoints,
      };
  }
}

/**
 * Dynamically customizes any curated 16:9 component's props from actual video/scene content.
 * Prevents copy-pasting reusable components with static default text, step counts, or labels.
 */
export function adaptCuratedComponentProps(
  assetId: string,
  req: SceneCompositionRequest
): Record<string, any> {
  const theme = resolveTheme(req);
  const accentColor = resolveAccent(req);
  const title = req.headingText || '';
  const subtitle = req.subheadingText || req.bodyText || '';
  const steps = resolveSteps(req);

  const compactVideoStyle = { padding: VIDEO_DESIGN_FLOORS.videoCardPadding };

  if (
    assetId.startsWith('number:') ||
    assetId === 'card:stat-card' ||
    assetId === 'chart:gauge'
  ) {
    return { ...adaptNumberProps(assetId, req), style: compactVideoStyle };
  }

  if (
    assetId === 'diagram:process-steps' ||
    assetId === 'diagram:timeline' ||
    assetId === 'diagram:history-timeline' ||
    assetId === 'diagram:milestone' ||
    assetId === 'diagram:roadmap' ||
    assetId === 'chart:funnel' ||
    assetId === 'chart:pyramid' ||
    assetId === 'graphic:staircase-growth'
  ) {
    return { ...adaptSequentialProps(assetId, req), style: compactVideoStyle };
  }

  if (
    assetId === 'card:pros-cons' ||
    assetId === 'card:before-after' ||
    assetId === 'diagram:comparison-table' ||
    assetId === 'card:ranking-list' ||
    assetId === 'card:splitscreen' ||
    assetId === 'graphic:problem-solution'
  ) {
    return { ...adaptComparisonProps(assetId, req), style: compactVideoStyle };
  }

  if (assetId === 'chart:donut' || assetId === 'chart:pie') {
    const data = resolveChartData(req) || [];
    const total = data.reduce((acc, d) => acc + (d.value || 0), 0);
    return {
      title,
      subtitle,
      centerHeadline: req.numberStat
        ? `${req.numberStat.prefix || ''}${req.numberStat.value}${req.numberStat.suffix || ''}`
        : total > 0
          ? String(total)
          : title.split(' ').slice(0, 2).join(' '),
      centerSubline: req.numberStat?.label || subtitle.slice(0, 24) || 'Key Split',
      slices: data.map((d, i) => ({
        label: d.label,
        value: d.value,
        color: d.color || STEP_PALETTE[i % STEP_PALETTE.length],
      })),
      theme,
      style: compactVideoStyle,
    };
  }

  if (assetId === 'chart:radar') {
    const data = resolveChartData(req) || [];
    return {
      title,
      subtitle,
      metrics: data.slice(0, 6).map((d) => ({
        label: d.label,
        value: Math.min(100, Math.max(10, d.value)),
        benchmark: 65,
      })),
      theme,
      primaryColor: accentColor,
      style: compactVideoStyle,
    };
  }

  if (assetId.startsWith('chart:')) {
    const data = resolveChartData(req);
    return {
      title,
      subtitle,
      theme,
      accentColor,
      lineColor: accentColor,
      strokeColor: accentColor,
      style: compactVideoStyle,
      ...(data ? { data } : {}),
    };
  }

  if (assetId === 'card:quote-layout') {
    return {
      quote: req.bodyText || req.headingText || '',
      author: req.runtime?.attribution || req.subheadingText || '',
      theme,
      accentColor,
      style: compactVideoStyle,
    };
  }

  if (assetId === 'diagram:mind-map') {
    const branchList = steps.slice(0, 5).map((s, i) => ({
      label: s.title,
      color: STEP_PALETTE[i % STEP_PALETTE.length],
      subBranches: s.description ? [s.description] : [],
    }));
    return {
      title,
      subtitle,
      centralIdea: title || 'Core Concept',
      branches: branchList.length > 0 ? branchList : [{ label: subtitle || title || 'Key Idea', color: accentColor }],
      theme,
      style: compactVideoStyle,
    };
  }

  if (assetId === 'diagram:org-chart') {
    return {
      title,
      subtitle,
      leader: { name: title || 'Core Pillar', role: subtitle || 'Primary Focus', color: accentColor },
      executives: steps.slice(0, 4).map((s, i) => ({
        name: s.title,
        role: s.description || s.badge,
        color: STEP_PALETTE[i % STEP_PALETTE.length],
      })),
      theme,
      style: compactVideoStyle,
    };
  }

  if (assetId === 'diagram:tree') {
    return {
      title,
      subtitle,
      root: {
        label: title || 'Root Concept',
        color: accentColor,
        children: steps.slice(0, 4).map((s, i) => ({
          label: s.title,
          sublabel: s.description || '',
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
      },
      theme,
      style: compactVideoStyle,
    };
  }

  if (assetId.startsWith('diagram:')) {
    const normalizedNodes = steps.map((s, i) => ({
      id: `node-${i + 1}`,
      type: (i === 0 ? 'start' : i === steps.length - 1 ? 'end' : 'process') as 'start' | 'process' | 'end',
      title: s.title,
      label: s.title,
      description: s.description,
      sublabel: s.description,
      color: STEP_PALETTE[i % STEP_PALETTE.length],
    }));
    return {
      title,
      subtitle,
      theme,
      accentColor,
      style: compactVideoStyle,
      steps: steps.map((s, i) => ({
        id: `node-${i + 1}`,
        label: s.title,
        description: s.description,
        color: STEP_PALETTE[i % STEP_PALETTE.length],
      })),
      nodes: normalizedNodes,
    };
  }

  // ── Itnavideo graphics and infographics (components/graphics + components/infographics) ──
  if (
    assetId === 'graphic:animated-bar-chart' ||
    assetId === 'graphic:donut-breakdown' ||
    assetId === 'card:sticky-note' ||
    assetId === 'card:numbered-steps' ||
    assetId === 'card:social-post-mockup' ||
    assetId === 'card:chat-conversation' ||
    assetId === 'graphic:typing-search-bar' ||
    assetId === 'card:iphone-notification' ||
    assetId === 'card:vs-battle' ||
    assetId === 'graphic:metric-growth-pill' ||
    assetId === 'card:newspaper-headline' ||
    assetId === 'graphic:stamp-badge' ||
    assetId === 'diagram:vertical-roadmap' ||
    assetId === 'card:supporting-note' ||
    assetId === 'graphic:curved-roadmap' ||
    assetId === 'diagram:circular-org-chart' ||
    assetId === 'diagram:horizontal-shelves' ||
    assetId === 'graphic:scorecard-dashboard' ||
    assetId === 'graphic:table-of-contents' ||
    assetId === 'graphic:mission-vision' ||
    assetId === 'graphic:medical-infographic'
  ) {
    return adaptItnavideoGraphicsProps(assetId, req);
  }

  // Specific thematic graphics & UI mockups (never fall back to hardcoded SaaS/Itnavideo defaults)
  const bulletSource = req.bulletItems && req.bulletItems.length > 0
    ? req.bulletItems
    : steps.map((s) => s.title).filter(Boolean);

  switch (assetId) {
    case 'graphic:iceberg':
      return {
        headline: title || 'SURFACE VS. REALITY',
        visibleTipText: subtitle || title,
        submergedItems: bulletSource.length > 0 ? bulletSource.slice(0, 4) : [req.bodyText || subtitle || title],
        accentColor,
        style: compactVideoStyle,
      };
    case 'graphic:mountain-climb': {
      const coords = [
        { x: 40, y: 160 },
        { x: 120, y: 120 },
        { x: 220, y: 70 },
        { x: 320, y: 20 },
      ];
      const campSteps = steps.slice(0, 4);
      return {
        headline: title || 'THE CLIMB',
        camps: (campSteps.length > 0 ? campSteps : [{ title: subtitle || title, description: '', label: '01', badge: 'Start' }])
          .map((s, i) => ({
            elevation: s.badge || `Stage ${i + 1}`,
            label: s.title,
            x: coords[i % coords.length].x,
            y: coords[i % coords.length].y,
          })),
        accentColor,
        style: compactVideoStyle,
      };
    }
    case 'graphic:spotlight-reveal':
      return {
        headline: title || 'KEY REALIZATION',
        revealedInsight: req.bodyText || subtitle || title,
        sourceLabel: req.runtime?.attribution || 'CORE INSIGHT',
        accentColor,
        style: compactVideoStyle,
      };
    case 'graphic:magnifying-glass':
      return {
        headline: title || 'CLOSER LOOK',
        inspectionClue: subtitle || title,
        revealedDetail: req.bodyText || bulletSource[0] || subtitle || title,
        accentColor,
        style: compactVideoStyle,
      };
    case 'ui-mockup:dashboard':
      return {
        title: title || 'Key Metrics',
        revenue: req.numberStat ? `${req.numberStat.prefix || ''}${req.numberStat.value}${req.numberStat.suffix || ''}` : (bulletSource[0] || 'Active'),
        activeUsers: bulletSource[1] || subtitle.slice(0, 22) || 'High Impact',
        rendersCount: bulletSource[2] || '100% Synced',
        theme,
        style: compactVideoStyle,
      };
    case 'ui-mockup:search-bar':
      return {
        placeholder: subtitle || 'Search topic...',
        queryText: title || req.bodyText || '',
        theme,
        style: compactVideoStyle,
      };
    case 'ui-mockup:notification':
      return {
        appName: req.runtime?.attribution || 'Key Alert',
        appIcon: '💡',
        title: title || 'Important Update',
        message: subtitle || req.bodyText || title,
        timeText: 'Just now',
        theme,
        style: compactVideoStyle,
      };
    case 'ui-mockup:terminal':
      return {
        command: title || 'analyze --topic',
        outputLines: bulletSource.length > 0 ? bulletSource.slice(0, 4) : [subtitle || req.bodyText || title],
        theme,
        style: compactVideoStyle,
      };
    case 'ui-mockup:code-editor':
      return {
        fileName: `${(title || 'script').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 18)}.ts`,
        codeSnippet: bulletSource.length > 0 ? bulletSource.slice(0, 5) : [subtitle || req.bodyText || title],
        language: 'typescript',
        theme,
        style: compactVideoStyle,
      };
    case 'ui-mockup:pricing-card':
      return {
        planName: title || 'Core Plan',
        price: req.numberStat ? `${req.numberStat.prefix || ''}${req.numberStat.value}${req.numberStat.suffix || ''}` : (subtitle.slice(0, 16) || 'Key Value'),
        billingPeriod: '',
        features: bulletSource.length > 0 ? bulletSource.slice(0, 4) : [subtitle || title],
        ctaText: 'Learn More',
        theme,
        style: compactVideoStyle,
      };
    case 'ui-mockup:chat-bubble':
      return {
        messages: steps.length >= 2
          ? steps.slice(0, 3).map((s, i) => ({ sender: i % 2 === 0 ? 'left' : 'right', text: s.title }))
          : [{ sender: 'left', text: title }, { sender: 'right', text: subtitle || req.bodyText || '' }],
        theme,
        style: compactVideoStyle,
      };
    case 'card:breaking-news':
      return {
        headline: title || 'BREAKING INSIGHT',
        tickerText: subtitle || req.bodyText || title,
        location: req.runtime?.attribution || 'SPECIAL REPORT',
        accentColor,
        style: compactVideoStyle,
      };
    case 'card:newspaper':
      return {
        publicationName: req.runtime?.attribution || 'THE DAILY BRIEF',
        headline: title,
        subheadline: subtitle,
        bodyText: req.bodyText || bulletSource.join(' • ') || subtitle,
        highlightKeyword: (req as { highlightWords?: string[] }).highlightWords?.[0] || '',
        style: compactVideoStyle,
      };
    case 'card:article-cards':
      return {
        articles: (steps.length > 0 ? steps : [{ title, description: subtitle, label: '01', badge: 'Insight' }])
          .slice(0, 3)
          .map((s) => ({
            source: s.badge || 'Brief',
            headline: s.title,
            summary: s.description || subtitle,
          })),
        style: compactVideoStyle,
      };
    default:
      return {
        title,
        subtitle,
        headline: title,
        text: req.bodyText || subtitle,
        items: bulletSource,
        theme,
        accentColor,
        style: compactVideoStyle,
      };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ADAPTERS FOR: components/graphics + components/infographics
// ─────────────────────────────────────────────────────────────────────────────
function adaptItnavideoGraphicsProps(assetId: string, req: SceneCompositionRequest): Record<string, any> {
  const theme = resolveTheme(req);
  const accentColor = resolveAccent(req);
  const title = req.headingText || '';
  const subtitle = req.subheadingText || req.bodyText || '';
  const steps = resolveSteps(req);
  const data = resolveChartData(req);
  const compactVideoStyle = { padding: VIDEO_DESIGN_FLOORS.videoCardPadding };

  switch (assetId) {
    // ── DataCharts ──
    case 'graphic:animated-bar-chart':
      return {
        title,
        subtitle,
        theme,
        accentColor,
        items: data?.map((d) => ({ label: d.label, value: d.value, color: d.color || accentColor })) || [],
        style: compactVideoStyle,
      };
    case 'graphic:donut-breakdown':
      return {
        title,
        subtitle,
        theme,
        accentColor,
        slices: data?.map((d) => ({ label: d.label, value: d.value, color: d.color || accentColor })) || [],
        style: compactVideoStyle,
      };

    // ── EditorialCards ──
    case 'card:sticky-note':
      return {
        content: req.bodyText || subtitle || title,
        theme,
        accentColor,
        style: compactVideoStyle,
      };
    case 'card:numbered-steps':
      return {
        title,
        theme,
        accentColor,
        steps: steps.slice(0, 5).map((s, i) => ({
          number: i + 1,
          title: s.title,
          description: s.description || '',
        })),
        style: compactVideoStyle,
      };

    // ── StorytellingFrames ──
    case 'card:social-post-mockup':
      return {
        username: req.runtime?.attribution || 'creator',
        content: req.bodyText || subtitle || title,
        likes: String(req.numberStat?.value || ''),
        theme,
        accentColor,
        style: compactVideoStyle,
      };
    case 'card:chat-conversation':
      return {
        messages: steps.length >= 2
          ? steps.map((s, i) => ({ sender: i % 2 === 0 ? 'left' : 'right', text: s.title }))
          : [
              { sender: 'left', text: title },
              { sender: 'right', text: subtitle || 'Interesting!' },
            ],
        theme,
        accentColor,
        style: compactVideoStyle,
      };

    // ── MockupFrames ──
    case 'graphic:typing-search-bar':
      return {
        queries: steps.length > 0
          ? steps.map((s) => s.title)
          : [title, subtitle].filter(Boolean),
        theme,
        accentColor,
        style: compactVideoStyle,
      };

    // ── ViralMotionCards ──
    case 'card:iphone-notification':
      return {
        title,
        message: subtitle || req.bodyText || '',
        appName: 'Itnavideo',
        appIcon: 'bell' as const,
        theme,
        style: compactVideoStyle,
      };
    case 'card:vs-battle':
      return {
        leftLabel: req.comparison?.leftLabel || steps[0]?.title || 'Option A',
        rightLabel: req.comparison?.rightLabel || steps[1]?.title || 'Option B',
        leftPoints: req.comparison?.leftPoints || [req.comparison?.leftLabel || steps[0]?.title || ''],
        rightPoints: req.comparison?.rightPoints || [req.comparison?.rightLabel || steps[1]?.title || ''],
        theme,
        accentColor,
        style: compactVideoStyle,
      };
    case 'graphic:metric-growth-pill':
      return {
        value: req.numberStat?.value ?? 0,
        prefix: req.numberStat?.prefix || '',
        suffix: req.numberStat?.suffix || '',
        label: req.numberStat?.label || title,
        theme,
        accentColor,
        style: compactVideoStyle,
      };
    case 'card:newspaper-headline':
      return {
        headline: title,
        subheadline: subtitle,
        byline: req.runtime?.attribution || '',
        theme,
        accentColor,
        style: compactVideoStyle,
      };
    case 'graphic:stamp-badge':
      return {
        label: title.length <= 20 ? title : (title.split(' ').slice(0, 3).join(' ')),
        theme,
        accentColor,
        style: compactVideoStyle,
      };
    case 'diagram:vertical-roadmap':
      return {
        title,
        subtitle,
        theme,
        accentColor,
        steps: steps.map((s, i) => ({
          stepNumber: String(i + 1),
          title: s.title,
          description: s.description || '',
          isActive: i === 0,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
        style: compactVideoStyle,
      };
    case 'card:supporting-note':
      return {
        heading: title,
        body: subtitle || req.bodyText || '',
        theme,
        accentColor,
        style: compactVideoStyle,
      };

    // ── Infographics ──
    case 'graphic:curved-roadmap':
      return {
        title,
        subtitle,
        isDark: theme === 'dark',
        accentColor,
        milestones: steps.slice(0, 4).map((s, i) => ({
          label: s.title,
          sublabel: s.description || s.badge,
          status: i === 0 ? 'active' : 'upcoming',
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
        style: compactVideoStyle,
      };
    case 'diagram:circular-org-chart':
      return {
        title,
        subtitle,
        isDark: theme === 'dark',
        accentColor,
        centerLabel: title,
        nodes: steps.slice(0, 6).map((s, i) => ({
          label: s.title,
          sublabel: s.description || '',
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
        style: compactVideoStyle,
      };
    case 'diagram:horizontal-shelves':
      return {
        title,
        subtitle,
        isDark: theme === 'dark',
        accentColor,
        tiers: steps.slice(0, 4).map((s, i) => ({
          tierLabel: s.badge || `Tier ${i + 1}`,
          items: [{ label: s.title, description: s.description || '' }],
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
        style: compactVideoStyle,
      };
    case 'graphic:scorecard-dashboard':
      return {
        title,
        subtitle,
        isDark: theme === 'dark',
        accentColor,
        metrics: (data || steps).slice(0, 6).map((d: any, i: number) => ({
          label: 'label' in d ? d.label : d.title,
          value: 'value' in d ? String(d.value) : '',
          trend: 'up' as const,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
        style: compactVideoStyle,
      };
    case 'graphic:table-of-contents':
      return {
        title,
        subtitle,
        isDark: theme === 'dark',
        accentColor,
        chapters: steps.slice(0, 6).map((s, i) => ({
          number: String(i + 1).padStart(2, '0'),
          title: s.title,
          description: s.description || '',
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
        style: compactVideoStyle,
      };
    case 'graphic:mission-vision':
      return {
        missionHeading: steps[0]?.title || title,
        missionBody: steps[0]?.description || subtitle,
        visionHeading: steps[1]?.title || subtitle || 'Vision',
        visionBody: steps[1]?.description || '',
        isDark: theme === 'dark',
        accentColor,
        pillars: steps.slice(2, 5).map((s, i) => ({
          label: s.title,
          icon: ['🎯', '💡', '🚀'][i] || '⭐',
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
        style: compactVideoStyle,
      };
    case 'graphic:medical-infographic':
      return {
        title,
        subtitle,
        isDark: theme === 'dark',
        accentColor,
        vitals: steps.slice(0, 3).map((s, i) => ({
          label: s.title,
          value: s.description || '',
          unit: '',
          status: 'normal' as const,
          color: STEP_PALETTE[i % STEP_PALETTE.length],
        })),
        protocolSteps: steps.slice(3).map((s, i) => ({
          stepNumber: i + 1,
          instruction: s.title,
          duration: s.description || '',
        })),
        style: compactVideoStyle,
      };

    default:
      return { title, subtitle, theme, accentColor, style: compactVideoStyle };
  }
}
