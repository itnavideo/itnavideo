import type { SceneCompositionRequest } from '../engine/types';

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
    case 'diagram:history-timeline':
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
        items: steps.map((s, i) => ({
          rank: i + 1,
          label: s.title,
          detail: s.description || s.badge,
        })),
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

  const compactVideoStyle = { padding: '8px 12px' };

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

  if (assetId.startsWith('chart:')) {
    const data = resolveChartData(req);
    return {
      title,
      subtitle,
      theme,
      accentColor,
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

  if (assetId.startsWith('diagram:')) {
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
      nodes: steps.map((s, i) => ({
        id: `node-${i + 1}`,
        label: s.title,
        sublabel: s.description,
      })),
    };
  }

  // UI mockups, editorial cards, and thematic graphics
  return {
    title,
    subtitle,
    headline: title,
    text: req.bodyText || subtitle,
    items: steps.map((s) => s.title),
    theme,
    accentColor,
    style: compactVideoStyle,
  };
}
