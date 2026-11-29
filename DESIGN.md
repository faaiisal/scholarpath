---
name: ScholarPath
colors:
  surface: '#fbf9f9'
  surface-dim: '#dbdad9'
  surface-bright: '#fbf9f9'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f3'
  surface-container: '#efeded'
  surface-container-high: '#e9e8e7'
  surface-container-highest: '#e3e2e2'
  on-surface: '#1b1c1c'
  on-surface-variant: '#4b4732'
  inverse-surface: '#303031'
  inverse-on-surface: '#f2f0f0'
  outline: '#7d775f'
  outline-variant: '#cec7ab'
  surface-tint: '#6c5e00'
  primary: '#6c5e00'
  on-primary: '#ffffff'
  primary-container: '#f5d90a'
  on-primary-container: '#6b5e00'
  inverse-primary: '#e1c700'
  secondary: '#5f5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e2dfde'
  on-secondary-container: '#636262'
  tertiary: '#006c48'
  on-tertiary: '#ffffff'
  tertiary-container: '#8aecbb'
  on-tertiary-container: '#006c48'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffe327'
  primary-fixed-dim: '#e1c700'
  on-primary-fixed: '#211c00'
  on-primary-fixed-variant: '#514700'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474746'
  tertiary-fixed: '#94f6c4'
  tertiary-fixed-dim: '#78d9aa'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#fbf9f9'
  on-background: '#1b1c1c'
  surface-variant: '#e3e2e2'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.03em
  headline-xl-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  title-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  title-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 22px
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.25rem
  gutter-desktop: 1.5rem
  margin: 1rem
  margin-tablet: 1.5rem
  margin-desktop: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system defines an academic discovery and institutional workspace environment designed for applicants, academic advisors, and scholarship administrators. The visual narrative combines modern corporate SaaS rigor with high-energy, optimistic accentuation. The experience prioritizes absolute cognitive clarity, seamless multi-stage workflow handling, and authoritative calm.

### Visual Style
The aesthetic sits at the intersection of **Contemporary Minimalist Workspace** and **Functional Academic SaaS**:
- **Generous Canvas Breathing Room:** Warm, neutral off-white backdrops with pure white card surfaces to prevent visual fatigue during lengthy application cycles.
- **Punchy Functional Accents:** High-visibility sunshine yellow (`#F5D90A`) reserved strictly for primary actions, prominent highlight banners, and key navigational focus states.
- **Architectural Grounding:** Pitch charcoal (`#171717`) creates deep contrast anchors for navigation items, active tab buttons, and high-impact headers.
- **Soft Geometry:** Broad radii, structured grid compartments, and hairline borders reinforce modern tactility without distracting embellishments.

## Colors

The palette establishes an intentional balance between institutional trust and energetic discovery.

### Palette Architecture
- **Primary (`#F5D90A`):** The signature vibrant solar yellow. Used purposefully for major call-to-action buttons, high-priority promotional hero surfaces, active navigation badges, and critical interactive touchpoints. Text on this background must always be `#171717` for crisp accessibility.
- **Secondary (`#171717`):** Deep charcoal ink. Replaces harsh pure black for all structural dark containers, sidebar active pills, high-emphasis text, and dark utility cards.
- **Tertiary & Semantics:**
  - **Success Emerald (`#16845B`):** Verified credentials, accepted applications, funding confirmations, and positive metric indicators.
  - **Warning Amber (`#D68B16`):** Approaching submission deadlines, incomplete profile items, and review warnings.
  - **Danger Ruby (`#D94848`):** Expired opportunities, rejection alerts, critical errors, and destructive workflows.
- **Neutrals & Surfaces:**
  - **Canvas Base (`#F7F7F5`):** Subtle warm off-white canvas giving distinct separation to floating cards.
  - **Surface Light (`#FFFFFF`):** Base background for cards, modal dialogs, drawers, and form modules.
  - **Subtle Surface (`#F3F3F1`):** Subdued containers, pill chips, and hover states.
  - **Border Slate (`#EAEAEA`):** Structural hairline borders on all modular containers.
  - **Secondary Neutral Text (`#777777`):** Informational subtitles, metadata labels, tertiary badges, and icons.

## Typography

Typography relies entirely on **Inter** to ensure maximum legibility, neutral metric rendering, and high-density data parsing across all operating systems.

### Hierarchy & Style Rules
- **Numerical Financials & Metrics:** Display grant amounts, funding values, and rankings using `title-lg` or `headline-md` at `fontWeight: 700` in `#171717`.
- **Card Headings:** Keep academic program titles and event names in `headline-md` or `title-lg` with tight tracking (`-0.01em` to `-0.02em`).
- **Body & Captions:** Program institution attributions, counselor bios, and descriptions use `body-sm` or `body-md` in `#777777`.
- **Micro-labels & Tags:** System status chips and categorical markers rely on uppercase-adjusted `label-md` with `0.02em` letter spacing.

## Layout & Spacing

The layout is built upon an adaptive 12-column dashboard grid contained within fixed outer viewport paddings.

### Layout Philosophy
- **Desktop (1024px+):** Fixed lateral navigation bar (240px to 280px width), followed by a flexible fluid main canvas. Main workspace content is laid out in a multi-tier card grid:
  - Top tier: Hero banner (2/3 width) paired with secondary event spotlight card (1/3 width).
  - Middle tier: Horizontal uniform card clusters for available programs and opportunities (3 or 4 columns).
  - Lower tier: Content destinations grid (2/3 width) adjacent to institution partnership directories (1/3 width).
- **Tablet (768px - 1023px):** Lateral sidebar collapses into an icon-rail or top bar. Multi-column cards wrap into equal 2-column modules with standard `1.25rem` gutters.
- **Mobile (< 768px):** All nested grids break down to a single column flow. Sidebars transform into bottom navigation or collapsible slide drawers. Horizontal carousels handle multi-card sets to preserve vertical viewport space.

## Elevation & Depth

This system avoids heavy drop shadows in favor of crisp architectural nesting, subtle hairpins, and diffused ambient occlusion.

### Elevation Levels
- **Canvas Base (Level 0):** Background foundation at `#F7F7F5`. Flat, unbordered.
- **Surface Panels (Level 1):** Main content cards and panels sit on `#FFFFFF` with a hairline stroke of `1px solid #EAEAEA` and an ambient shadow: `0 4px 20px -2px rgba(0, 0, 0, 0.03)`.
- **Hover & Interactive State (Level 2):** Hovered course tiles, university cards, and modal sheets elevate with `0 12px 28px -4px rgba(23, 23, 23, 0.07)` and an active border subtle tint (`#DCDCDC`).
- **Floating Overlays & Menus (Level 3):** Dropdown select menus, popovers, and sticky tooltips use `#FFFFFF` with `0 16px 36px -6px rgba(0, 0, 0, 0.12)` accompanied by a `1px solid #EAEAEA` boundary.

## Shapes

The geometric identity balances clean-cut modern software UI with approachable, friendly curves.

### Shape Tokens
- **Standard Surfaces (`rounded-lg` / `1rem`):** Applied to internal card blocks, event banners, filter bars, and institution cards.
- **Large Containers (`rounded-xl` to `24px`):** Main hero discovery highlights, full application modules, and featured destination blocks.
- **Action Buttons & Chips (Pill / Fully Rounded):** Primary CTA buttons (`rounded-full`), status tags, sidebar selected indicators, and circular arrow icon buttons use full curvature to contrast against rectilinear content blocks.
- **Form Controls:** Text inputs, dropdown pickers, and search bars adhere to `rounded-xl` (12px to 16px) for an inviting, accessible input experience.

## Components

### Buttons
- **Primary Action:** Solid `#F5D90A` fill with `#171717` semi-bold text, fully rounded (`9999px`), standard vertical padding of `0.75rem` and horizontal padding of `1.5rem`. Subtle push-down hover translation (`scale(0.98)`).
- **Secondary / Dark:** Solid `#171717` fill with `#FFFFFF` text. Used for sub-actions like "Book a Session" or modal confirms.
- **Tertiary / Outlined:** Transparent background with `1px solid #EAEAEA` border, `#171717` text, and `#F7F7F5` hover background.
- **Icon Utility Actions:** Rounded circular button (`40px x 40px`) in `#F3F3F1` or `#171717` with arrow vectors for directional interactions.

### Input Fields & Search Bars
- **Search Header:** `#F3F3F1` surface fill with no harsh borders, subtle magnifying glass icon prefix, placeholder text in `#777777`, and `rounded-xl` geometry.
- **Form Text Inputs:** `#FFFFFF` fill with `1px solid #EAEAEA` border, transitioning to a focused `1.5px solid #171717` ring.

### Navigation Sidebar
- **Layout:** Vertical column anchored along the left canvas with clear logo placement, primary navigation list, counselor booking card, and logout action.
- **Navigation Items:** Clean vertical stack with `12px` row gap. Inactive items feature `#777777` text and subtle outline icons.
- **Active Navigation Pill:** Full-width capsule with `#171717` background fill, crisp white typography, and a prominent yellow icon/accent element.

### Cards & Tile Modules
- **Hero Opportunity Banner:** Primary bright yellow (`#F5D90A`) or charcoal (`#171717`) card containing headline, descriptive body, and floating primary CTA.
- **Course & Scholarship Cards:** White background (`#FFFFFF`), `1px solid #EAEAEA` border, padding `1.25rem`, displaying program title in `title-md`, prominent bold funding/tuition values, and institution branding logo pill at the bottom.
- **Destination & Partnership Cards:** Image-backed cards with subtle dark overlay gradients (`linear-gradient(to top, rgba(0,0,0,0.7), transparent)`), white title typography, and location metadata.

### Badges & Status Indicators
- **Verified Status:** Subtle emerald wash (`#16845B` at 10% opacity) with `#16845B` bold text and shield icon.
- **Review / Pending:** Warm amber wash (`#D68B16` at 10% opacity) with `#D68B16` text.
- **Deadline Tag:** Red pill tag (`#D94848` text on light crimson background) indicating imminent scholarship closeouts.