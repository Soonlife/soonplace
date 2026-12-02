/**
 * Soonlife Design System — Color Tokens
 * Figma: https://www.figma.com/design/MDDCPAd7139LbCLsuxquXq/01_Soonlife_UI-UX_Design
 * Auto-extracted via Figma Plugin API (figma.variables.getLocalVariableCollections)
 */

// ─────────────────────────────────────────────
// Color - Palette (원본 스케일)
// ─────────────────────────────────────────────
export const Palette = {
  common: {
    white: '#fafafa',
    black: '#0d0f12',
  },
  gray: {
    50: '#f8f9fa',
    100: '#f1f3f5',
    200: '#e9ecef',
    300: '#dee2e6',
    400: '#ced4da',
    500: '#adb5bd',
    600: '#868e96',
    700: '#495057',
    800: '#343a40',
    900: '#212529',
  },
  blue: {
    50: '#eef3fb',
    100: '#c8dfff',
    200: '#a0c8ff',
    300: '#7ab5ff',
    400: '#4c9fff',
    500: '#2d85f0',
    600: '#26539c',
    700: '#1e4280',
    800: '#163263',
    900: '#0f2247',
  },
  green: {
    50: '#e6fbf4',
    100: '#bffade',
    200: '#87f5c0',
    300: '#3feba0',
    400: '#06d680',
    500: '#05b86e',
    600: '#049a5c',
    700: '#037d4a',
    800: '#026138',
    900: '#014727',
  },
  red: {
    50: '#fff0f1',
    100: '#ffd6d9',
    200: '#ffb3b8',
    300: '#ff8088',
    400: '#ff5c67',
    500: '#f03e3e',
    600: '#e03131',
    700: '#c92a2a',
    800: '#a82020',
    900: '#7d1515',
  },
  yellow: {
    50: '#fffde7',
    100: '#fff9c4',
    200: '#fff176',
    300: '#ffee58',
    400: '#ffca28',
    500: '#ffb300',
    600: '#ffa000',
    700: '#ff8f00',
    800: '#ff6f00',
    900: '#e65100',
  },
  /** 순천향대 단과대학별 색상 */
  campus: {
    일반대학원: '#71badf',
    법과학대학원: '#645e52',
    교육대학원: '#ab3878',
    미래융합대학원: '#3b3b7d',
    건강과학대학원: '#286490',
    창의라이프대학원: '#6eb091',
    의과대학: '#58acb3',
    자연과학대학: '#ce7940',
    인문사회과학대학: '#ba9a4c',
    글로벌경영대학: '#577545',
    공과대학: '#677eb0',
    SW융합대학: '#be403b',
    의료과학대학: '#865e94',
    SCH미디어랩스: '#663c7f',
    향설나눔대학: '#96bd5a',
    창의라이프대학: '#2a7894',
    엔터프라이즈스쿨: '#237eb6',
  },
} as const;

// ─────────────────────────────────────────────
// Color - Semantic (시맨틱 토큰, Palette 기반)
// ─────────────────────────────────────────────
export const SemanticColorsLight = {
  primary: {
    default: Palette.blue[600],
    strong: Palette.blue[700],
    light: Palette.blue[200],
    subtle: Palette.blue[50],
  },
  background: {
    base: Palette.gray[100],
    surface: Palette.common.white,
    elevated: '#ffffff',
    overlay: Palette.gray[200],
    inverse: Palette.gray[900],
  },
  label: {
    normal: Palette.gray[900],
    strong: Palette.common.black,
    neutral: Palette.gray[700],
    alternative: Palette.gray[600],
    disable: Palette.gray[400],
    inverse: Palette.common.white,
  },
  line: {
    normal: Palette.gray[300],
    strong: Palette.gray[500],
    neutral: Palette.gray[200],
    alternative: Palette.gray[100],
  },
  status: {
    success: Palette.green[400],
    warning: Palette.yellow[500],
    error: Palette.red[400],
    info: Palette.blue[600],
    successBg: Palette.green[50],
    warningBg: Palette.yellow[50],
    errorBg: Palette.red[50],
    infoBg: Palette.blue[50],
  },
} as const;

export const SemanticColorsDark = {
  primary: {
    default: Palette.blue[400],
    strong: Palette.blue[300],
    light: Palette.blue[200],
    subtle: Palette.blue[900],
  },
  background: {
    base: '#0B0B0C',
    surface: Palette.gray[900],
    elevated: '#1A1A1D',
    overlay: Palette.gray[800],
    inverse: Palette.common.white,
  },
  label: {
    normal: Palette.gray[50],
    strong: Palette.common.white,
    neutral: Palette.gray[400],
    alternative: Palette.gray[500],
    disable: Palette.gray[700],
    inverse: Palette.gray[900],
  },
  line: {
    normal: Palette.gray[700],
    strong: Palette.gray[600],
    neutral: Palette.gray[800],
    alternative: Palette.gray[800],
  },
  status: {
    success: Palette.green[400],
    warning: Palette.yellow[400],
    error: Palette.red[400],
    info: Palette.blue[400],
    successBg: Palette.green[900],
    warningBg: Palette.yellow[900],
    errorBg: Palette.red[900],
    infoBg: Palette.blue[900],
  },
} as const;

export type SemanticColorTokens = {
  primary: {
    default: string;
    strong: string;
    light: string;
    subtle: string;
  };
  background: {
    base: string;
    surface: string;
    elevated: string;
    overlay: string;
    inverse: string;
  };
  label: {
    normal: string;
    strong: string;
    neutral: string;
    alternative: string;
    disable: string;
    inverse: string;
  };
  line: {
    normal: string;
    strong: string;
    neutral: string;
    alternative: string;
  };
  status: {
    success: string;
    warning: string;
    error: string;
    info: string;
    successBg: string;
    warningBg: string;
    errorBg: string;
    infoBg: string;
  };
};

export type ColorScheme = 'light' | 'dark';

export const SemanticColorsByScheme = {
  light: SemanticColorsLight,
  dark: SemanticColorsDark,
} as const;

export function getSemanticColors(scheme: ColorScheme): SemanticColorTokens {
  return SemanticColorsByScheme[scheme];
}

/** 라이트는 pastel 웰, 다크는 아이콘색 투명 웰 */
export function iconWellBackground(
  lightBg: string,
  iconColor: string,
  scheme: ColorScheme,
): string {
  return scheme === 'dark' ? `${iconColor}40` : lightBg;
}
