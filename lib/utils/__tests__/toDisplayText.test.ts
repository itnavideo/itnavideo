import assert from 'node:assert/strict';
import { toDisplayText, toDisplayTextArray, stripLeadingStepLabel } from '../toDisplayText';
import { extractStructuredStepsFromText } from '@/services/ai/aiScenePlanner';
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

// 2b. stripLeadingStepLabel & extractStructuredStepsFromText
assert.equal(stripLeadingStepLabel('Step one — validate audience pain'), 'validate audience pain');
assert.equal(stripLeadingStepLabel('Step 2: build templates'), 'build templates');
assert.equal(stripLeadingStepLabel('1. automate distribution'), 'automate distribution');
assert.equal(stripLeadingStepLabel('• ship weekly'), 'ship weekly');
assert.deepEqual(
  extractStructuredStepsFromText('Step one: validate audience pain. Step two: build templates. Step three: automate distribution.'),
  ['Validate audience pain', 'Build templates', 'Automate distribution']
);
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
// 3. Text QA Gate flags & auto-repairs [object Object], digits-only, unbalanced brackets, dangling label words, mid-sentence truncation, and missing required fields
assert.equal(cleanBp.scenes[0].supportingText, 'Validate pain unclosed bracket…');

const danglingBp: FullVideoSceneBlueprint = {
  title: 'Dangling QA Test',
  overallNarrativeMood: 'Analytical',
  totalDurationSeconds: 5,
  totalScenes: 1,
  scenes: [
    {
      sceneNumber: 1,
      sceneType: 'main_point',
      layoutType: 'horizontal_process',
      duration: 5,
      narrationSegment: {
        text: 'Step one: validate audience pain. Step two: build templates. Step three: automate distribution.',
        startSeconds: 0,
        endSeconds: 5,
      },
      heading: 'EXECUTION PIPELINE',
      supportingText: 'Validate audience pain and build templates',
      highlightedWords: ['EXECUTION'],
      visualAssetRequirement: 'process',
      background: 'solid-white',
      fontHierarchy: { headingFont: 'Montserrat', bodyFont: 'Inter' },
      animation: 'pop_in',
      SFX: 'none',
      transition: 'cut',
      timelineSteps: ['Step one: validate audience pain', 'Step two: build templates. Step'],
      listItems: ['Step one: validate audience pain', 'Step two: build templates. Step'],
    },
  ],
};
const { blueprint: danglingClean, report: danglingReport } = runBlueprintTextQaGate(danglingBp);
assert.ok(danglingReport.totalIssuesFound >= 2, 'Expected dangling label & mid-sentence issues');
assert.equal(danglingClean.scenes[0].timelineSteps?.[0], 'validate audience pain');
assert.equal(danglingClean.scenes[0].timelineSteps?.[1], 'build templates');
assert.equal(danglingClean.scenes[0].supportingText, 'Validate audience pain and build templates…');
assert.equal(cleanBp.scenes[1].layoutType, 'card_concept'); // swapped from stat_card because statValue/statLabel empty

console.log('ALL_TEXT_QA_UNIT_TESTS_PASSED', {
  totalIssuesFound: report.totalIssuesFound,
  totalIssuesFixed: report.totalIssuesFixed,
});

