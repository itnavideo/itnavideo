import assert from 'node:assert/strict';
import { toDisplayText, toDisplayTextArray } from '../toDisplayText';
import { runBlueprintTextQaGate } from '@/services/ai/textQaGate';
import type { FullVideoSceneBlueprint } from '@/services/ai/sceneBlueprintTypes';

// 1. Primitive & object cases for toDisplayText
assert.equal(toDisplayText('Define scope'), 'Define scope');
assert.equal(toDisplayText(2000), '2,000');
assert.equal(toDisplayText(null), '');
assert.equal(toDisplayText(undefined), '');
assert.equal(toDisplayText(Number.NaN), '');
assert.equal(toDisplayText('[object Object]'), '');
assert.equal(toDisplayText({ title: 'Audit Bottleneck' }), 'Audit Bottleneck');
assert.equal(toDisplayText({ label: 'Conversion Rate' }), 'Conversion Rate');
assert.equal(toDisplayText({ text: 'Automate Workflow' }), 'Automate Workflow');
assert.equal(toDisplayText({ name: 'Distribution' }), 'Distribution');
assert.equal(toDisplayText({ heading: 'Scale Output' }), 'Scale Output');
assert.equal(toDisplayText({ step: 'Week 1', detail: 'Ship MVP' }), 'Week 1');
assert.equal(toDisplayText({ a: 'Fast', b: 99 }), 'Fast — 99');

// 2. Array coercion with mixed objects + primitives
assert.deepEqual(
  toDisplayTextArray([{ title: 'Step 1' }, { label: 'Step 2' }, 'Step 3', null, { name: 'Step 4' }]),
  ['Step 1', 'Step 2', 'Step 3', 'Step 4']
);

// 3. Text QA Gate flags & auto-repairs [object Object], digits-only, unbalanced brackets, and missing required fields
const dirtyBlueprint: FullVideoSceneBlueprint = {
  title: 'QA Test',
  overallNarrativeMood: 'Analytical',
  totalDurationSeconds: 10,
  totalScenes: 2,
  scenes: [
    {
      sceneNumber: 1,
      sceneType: 'main_point',
      layoutType: 'horizontal_process',
      duration: 5,
      narrationSegment: { text: 'Validate pain, build templates, automate distribution.', startSeconds: 0, endSeconds: 5 },
      heading: '000',
      supportingText: 'Validate pain (unclosed bracket',
      highlightedWords: ['Validate'],
      visualAssetRequirement: 'process',
      background: 'solid-white',
      fontHierarchy: { headingFont: 'Montserrat', bodyFont: 'Inter' },
      animation: 'pop_in',
      SFX: 'none',
      transition: 'cut',
      timelineSteps: ['[object Object]', 'Build templates'],
      listItems: ['[object Object]', 'Build templates'],
    },
    {
      sceneNumber: 2,
      sceneType: 'example_stat',
      layoutType: 'stat_card',
      duration: 5,
      narrationSegment: { text: 'Most teams ship faster.', startSeconds: 5, endSeconds: 10 },
      heading: 'SHIP FASTER',
      supportingText: 'Most teams ship faster.',
      highlightedWords: ['FASTER'],
      visualAssetRequirement: 'stat',
      background: 'solid-white',
      fontHierarchy: { headingFont: 'Montserrat', bodyFont: 'Inter' },
      animation: 'fade',
      SFX: 'none',
      transition: 'cut',
      statValue: '',
      statLabel: '',
    },
  ],
};

const { blueprint: cleanBp, report } = runBlueprintTextQaGate(dirtyBlueprint);
assert.ok(report.totalIssuesFound >= 4, `Expected >= 4 QA issues, got ${report.totalIssuesFound}`);
assert.equal(cleanBp.scenes[0].heading, 'KEY SCENE INSIGHT');
assert.equal(cleanBp.scenes[0].supportingText, 'Validate pain unclosed bracket');
assert.equal(cleanBp.scenes[1].layoutType, 'card_concept'); // swapped from stat_card because statValue/statLabel empty

console.log('ALL_TEXT_QA_UNIT_TESTS_PASSED', {
  totalIssuesFound: report.totalIssuesFound,
  totalIssuesFixed: report.totalIssuesFixed,
});
