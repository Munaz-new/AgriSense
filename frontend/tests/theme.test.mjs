import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import * as guidance from '../src/treatmentGuidance.ts';
import * as recordState from '../src/recordState.ts';

const srcRoot = fileURLToPath(new URL('../src/', import.meta.url));

function loadThemeModule(extraGlobals = {}) {
  const source = readFileSync(resolve(srcRoot, 'theme/index.ts'), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const exports = {};
  const makeSheet = obj => obj;
  runInNewContext(compiled, {
    exports,
    ...extraGlobals,
    require(name) {
      if (name === 'react') return React;
      if (name === 'react-native') {
        return {
          Platform: { OS: 'web', select: spec => spec.web ?? spec.default },
          StyleSheet: { create: makeSheet },
          AccessibilityInfo: {},
          Appearance: { getColorScheme: () => 'light' },
          useColorScheme: () => 'light',
        };
      }
      if (name === '../treatmentGuidance') return guidance;
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

function linearizeChannel(channel) {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

function blendRgbaOverHex(color, baseHex) {
  if (color.startsWith('#')) return color;
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/);
  assert.ok(match, `Unsupported color format: ${color}`);
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  const clean = baseHex.replace('#', '');
  const br = parseInt(clean.slice(0, 2), 16);
  const bg = parseInt(clean.slice(2, 4), 16);
  const bb = parseInt(clean.slice(4, 6), 16);
  const toHex = n => Math.round(n).toString(16).padStart(2, '0');
  return `#${toHex(r * a + br * (1 - a))}${toHex(g * a + bg * (1 - a))}${toHex(b * a + bb * (1 - a))}`;
}

function contrastRatio(fgHex, bgHex) {
  const l1 = luminance(fgHex);
  const l2 = luminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function buildThemeContext(themeModule, brandTheme, mode) {
  const palette = themeModule.getPalette(brandTheme, mode);
  return {
    brandTheme,
    setBrandTheme() {},
    preference: mode,
    setPreference() {},
    toggleDark() {},
    mode,
    isDark: mode === 'dark',
    reduceMotion: false,
    palette,
    colors: palette,
    s: themeModule.createStyles(palette),
  };
}

function loadScreenWithTheme(themeModule, relPath, activeThemeCtx, capturedIcons = []) {
  const primitive = ({ children }) => React.createElement('div', null, children);
  const loader = filePath => {
    const source = readFileSync(filePath, 'utf8');
    const compiled = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
    }).outputText;
    const exports = {};
    runInNewContext(compiled, {
      exports,
      require(name) {
        if (name === 'react') return React;
        if (name === 'react-native') {
          return {
            Platform: { OS: 'web', select: spec => spec.web ?? spec.default },
            useWindowDimensions: () => ({ width: 1080, height: 800 }),
            Share: { share: async () => ({}) },
            Modal: primitive,
            ActivityIndicator: primitive,
            ScrollView: primitive,
            Pressable: ({ children }) => React.createElement('button', null, children),
            Text: primitive,
            View: primitive,
            Image: ({ source }) => React.createElement('img', { src: source?.uri || '' }),
            Linking: { openURL: async () => {} },
          };
        }
        if (name.endsWith('/theme')) {
          return {
            ...themeModule,
            useTheme: () => activeThemeCtx,
          };
        }
        if (name.endsWith('/api')) return { API_URL: 'http://test-only' };
        if (name.endsWith('/recordState')) return recordState;
        if (name.endsWith('/treatmentGuidance')) return guidance;
        if (name.endsWith('/Icon')) {
          return {
            Icon: props => {
              capturedIcons.push(props);
              return React.createElement('span', { 'data-icon': props.name });
            },
            ScanStepIllustration: props => {
              capturedIcons.push({ step: props.step, color: props.botanicalColor, leafColor: props.leafColor });
              return React.createElement('span', { 'data-step': props.step });
            },
            BotanicalIllustration: () => null,
          };
        }
        if (name.endsWith('/UI')) {
          return {
            Badge: primitive,
            Empty: primitive,
            Title: primitive,
            BrandLogo: () => null,
            date: v => String(v),
            Field: ({ label }) => React.createElement('label', null, label),
            Button: ({ title, disabled, icon }) => {
              if (icon) capturedIcons.push({ button: title, icon });
              return React.createElement('button', { disabled }, title);
            },
          };
        }
        return loader(resolve(dirname(filePath), `${name}.tsx`));
      },
    });
    return exports;
  };
  return loader(resolve(srcRoot, relPath));
}

test('default theme is Apple Blue with Light Mode and all 4 combinations meet WCAG AA contrast', () => {
  const theme = loadThemeModule();
  assert.equal(theme.readStoredBrandTheme(), 'blue');
  assert.equal(theme.readStoredPreference(), 'light');
  assert.equal(theme.colors.brandTheme, 'blue');
  assert.equal(theme.colors.mode, 'light');
  assert.equal(theme.colors.green, '#0066CC');

  const combinations = [
    ['blue', 'light', '#0066CC', '#0066CC'],
    ['blue', 'dark', '#52AEFF', '#0066CC'],
    ['green', 'light', '#1F6E4A', '#1F6E4A'],
    ['green', 'dark', '#5CC98D', '#1F6E4A'],
  ];

  for (const [brand, mode, expectedFg, expectedBtn] of combinations) {
    const p = theme.getPalette(brand, mode);
    assert.equal(p.brandTheme, brand);
    assert.equal(p.mode, mode);
    assert.equal(p.green, expectedFg);
    assert.equal(p.botanical, expectedBtn);

    const btnContrast = contrastRatio('#FFFFFF', p.botanical);
    assert.ok(btnContrast >= 4.5, `${brand}/${mode} button contrast ${btnContrast.toFixed(2)} < 4.5`);

    const fgContrast = contrastRatio(p.green, p.cardSurface);
    assert.ok(fgContrast >= 4.5, `${brand}/${mode} accent text contrast ${fgContrast.toFixed(2)} < 4.5`);

    const paleBgHex = blendRgbaOverHex(p.pale, p.cardSurface);
    const badgeContrast = contrastRatio(p.badgeTextGreen, paleBgHex);
    assert.ok(badgeContrast >= 4.5, `${brand}/${mode} badge contrast ${badgeContrast.toFixed(2)} < 4.5`);
  }
});

test('all 4 theme combinations render Home, Scan, Plants, History, Health, and More cleanly without errors', () => {
  const theme = loadThemeModule();
  const sampleObs = {
    id: 'obs-1',
    plant_id: 'p-1',
    image_path: '/uploads/leaf.jpg',
    created_at: '2026-12-06T12:00:00Z',
    observed_at: '2026-12-06T12:00:00Z',
    observed_timezone: 'Asia/Kolkata (UTC+05:30)',
    disease: 'Tomato___Early_blight',
    confidence: 88.2,
    severity: 12.4,
    is_mock: false,
    analysis_status: 'completed',
    temperature: 26,
    humidity: 68,
    soil_type: 'Loam',
    soil_condition: 'Normal',
  };
  const j = {
    language: 'en',
    serverUrl: 'http://localhost:8000',
    busy: false,
    locked: false,
    startOnScan: false,
    health: { analysis_message: 'Vision Ready', capabilities: { record_only: true, tomato_analysis: true }, multi_crop_analysis: true },
    plants: [{ id: 'p-1', name: 'Tomato Garden #1', crop_name: 'tomato', created_at: '2026-12-01T10:00:00Z' }],
    selected: { id: 'p-1', name: 'Tomato Garden #1', crop_name: 'tomato', created_at: '2026-12-01T10:00:00Z' },
    records: { 'p-1': [sampleObs] },
    observations: [sampleObs],
    progress: { status: 'insufficient_data', message: 'Need 2 observations', delta: null },
    progressRef: '',
    cropChoice: 'unknown',
    cropName: '',
    name: '',
    image: null,
    validation: null,
    suitability: { status: 'not_checked', message: '' },
    analysisBlockers: [],
    recordBlockers: [],
  };

  for (const brand of ['blue', 'green']) {
    for (const mode of ['light', 'dark']) {
      const ctx = buildThemeContext(theme, brand, mode);
      const icons = [];
      const { HomeScreen } = loadScreenWithTheme(theme, 'screens/HomeScreen.tsx', ctx, icons);
      const { MoreScreen } = loadScreenWithTheme(theme, 'screens/MoreScreen.tsx', ctx);
      const { ScanScreen } = loadScreenWithTheme(theme, 'screens/ScanScreen.tsx', ctx, icons);
      const { PlantsScreen } = loadScreenWithTheme(theme, 'screens/PlantsScreen.tsx', ctx);
      const { HistoryScreen } = loadScreenWithTheme(theme, 'screens/HistoryScreen.tsx', ctx);
      const { HealthScreen } = loadScreenWithTheme(theme, 'screens/HealthScreen.tsx', ctx);

      const homeHtml = renderToStaticMarkup(React.createElement(HomeScreen, { j }));
      assert.ok(homeHtml.includes('Check your plant.'));
      assert.ok(homeHtml.includes('Take a photo'));
      assert.ok(icons.some(item => item.button === 'Take a photo' && item.icon === 'camera'), `${brand}/${mode} missing camera CTA`);

      const scanHtml = renderToStaticMarkup(React.createElement(ScanScreen, { j }));
      assert.ok(scanHtml.includes('Take Photo'));
      assert.ok(icons.some(item => item.button === 'Take Photo' && item.icon === 'camera'), `${brand}/${mode} Scan missing camera icon`);

      const moreHtml = renderToStaticMarkup(React.createElement(MoreScreen, { j }));
      for (const label of ['Color Theme', 'Apple Blue', 'Botanical Green', 'Display Mode', 'Light', 'Dark', 'System']) {
        assert.ok(moreHtml.includes(label), `${brand}/${mode} MoreScreen missing ${label}`);
      }

      const plantsHtml = renderToStaticMarkup(React.createElement(PlantsScreen, { j }));
      assert.ok(plantsHtml.includes('Tomato Garden #1'));

      const historyHtml = renderToStaticMarkup(React.createElement(HistoryScreen, { j }));
      assert.ok(historyHtml.includes('Tomato — Early Blight'));

      const healthHtml = renderToStaticMarkup(React.createElement(HealthScreen, { j }));
      assert.ok(healthHtml.includes('Dashboard summary table'));
    }
  }
});

test('preference persistence keeps dual theme, display mode, language, and start-on-scan independent', () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: key => store.delete(key),
  };
  try {
    guidance.writeStoredPref('agrisense:lang', 'hi');
    guidance.writeStoredPref('agrisense.brandTheme', 'green');
    guidance.writeStoredPref('agrisense.themePreference', 'dark');
    guidance.writeStoredPref('agrisense:start_on_scan', '1');
    assert.equal(guidance.readStoredPref('agrisense:lang'), 'hi');
    assert.equal(guidance.readStoredPref('agrisense.brandTheme'), 'green');
    assert.equal(guidance.readStoredPref('agrisense.themePreference'), 'dark');
    assert.equal(guidance.readStoredPref('agrisense:start_on_scan'), '1');
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

