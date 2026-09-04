# UI/UX Design System & Guidelines (UI_UX.md)

**Project Name:** CertificateFlow  
**Design Philosophy:** "Simple outside, modular inside" — Calm, modern, professional, and accessible to non-technical users.  
**Version:** 1.0.0  
**Date:** September 4, 2026  

---

## 1. Design System & Aesthetics

CertificateFlow adopts a refined, modern SaaS aesthetic prioritizing visual clarity, high readability, and effortless spatial orientation. The UI avoids cluttered controls and dense data tables, presenting the user with clean wizard steps, smooth transitions, and distinct status indicators.

### 1.1 Color Palette

```
/* Primary Brand Tokens */
--brand-primary:       #4F46E5; /* Indigo 600 - Main CTA & active accents */
--brand-primary-hover: #4338CA; /* Indigo 700 */
--brand-secondary:     #0EA5E9; /* Sky 500 - Secondary accents & info */

/* Neutral Dark / Surface Tokens */
--bg-app:              #0F172A; /* Slate 900 - Deep modern dark background */
--bg-surface:          #1E293B; /* Slate 800 - Cards, Modals, Panels */
--bg-surface-elevated: #334155; /* Slate 700 - Hover states & elevated items */
--border-subtle:       #334155; /* Slate 700 - Clean crisp divider borders */

/* Neutral Light Surface (Light Mode Compatible) */
--light-bg-app:        #F8FAFC; /* Slate 50 */
--light-bg-surface:    #FFFFFF; /* Pure White */
--light-border:        #E2E8F0; /* Slate 200 */

/* Typography Colors */
--text-primary:        #F8FAFC; /* Slate 50 - High contrast text */
--text-secondary:      #94A3B8; /* Slate 400 - Supporting descriptions & labels */
--text-muted:          #64748B; /* Slate 500 - Placeholders & subtle metadata */

/* Semantic Status Tokens */
--status-success:      #10B981; /* Emerald 500 - Validated, Sent, Verified */
--status-success-bg:   #064E3B; /* Deep Emerald 900/40 */
--status-warning:      #F59E0B; /* Amber 500 - Skipped, Partial, Notice */
--status-warning-bg:   #78350F; /* Deep Amber 900/40 */
--status-error:        #EF4444; /* Rose 500 - Malformed, Failed, Invalid */
--status-error-bg:     #7F1D1D; /* Deep Rose 900/40 */
```

### 1.2 Typography Hierarchy

- **Primary Interface Font:** `Inter`, sans-serif (Google Fonts)
  - `Display / H1`: 28px–32px, SemiBold (600), Line height 1.2
  - `H2 / Section Title`: 20px–24px, SemiBold (600), Line height 1.3
  - `H3 / Card Header`: 16px–18px, Medium (500), Line height 1.4
  - `Body / Standard`: 14px–15px, Regular (400), Line height 1.5
  - `Small / Metadata / Tooltip`: 12px–13px, Regular (400), Line height 1.4
  - `Code / Tokens`: `JetBrains Mono` or `Fira Code`, 13px

- **Certificate Typography Options (Pre-loaded TrueType Google Fonts for Designer Canvas):**
  - Modern / Clean: `Inter`, `Roboto`, `Montserrat`
  - Formal / Academic / Elegant: `Playfair Display`, `Cinzel`, `Merriweather`
  - Bold / Certificate Header: `Cinzel Decorative`, `Oswald`

---

## 2. Layout & Spatial Architecture

### 2.1 Spatial Density & Spacing Scale
- 4px grid system: `p-1 (4px)`, `p-2 (8px)`, `p-3 (12px)`, `p-4 (16px)`, `p-6 (24px)`, `p-8 (32px)`.
- Border Radius: `rounded-lg (8px)` for inputs/buttons; `rounded-xl (12px)` for cards/modals.
- Elevation: Subtle glowing borders `border border-slate-700/60` and soft ambient drop shadows `shadow-lg shadow-black/20`.

### 2.2 Viewport Responsiveness
- **Desktop First for Editor:** The Certificate Designer (Step 3) requires a minimum viewport of 1024px width for comfortable canvas editing. If opened on mobile, an informative banner suggests editing on a laptop/desktop while allowing read-only access to campaign statistics.
- **Mobile Responsive:** Dashboard, project list, campaign progress, and public verification page (`/verify/:code`) are fully responsive across smartphones, tablets, and desktops.

---

## 3. Reusable UI Components

### 3.1 Wizard Stepper Header
- Positioned horizontally across the top of project workflows.
- Visual elements:
  - Completed steps: Circle with checkmark icon `✓` in Emerald Green.
  - Active step: Highlighted circle with current step number in Indigo with subtle pulse ring.
  - Future steps: Muted circle with gray number.
  - Step labels: Short, intuitive names (e.g., `1. Template`, `2. Data`, `3. Design`, `4. Email`, `5. Review`, `6. Send`).

### 3.2 Dynamic Variable Pill / Chip (`<VariableChip />`)
- Visual: Rounded pill with subtle dashed border and colored highlight (e.g., `{{name}}` or `{{course}}`).
- Interaction: Click to copy or click to insert directly into active text editor or canvas.
- Tooltip: Displays sample data preview (e.g., *"Example: John Doe"*).

### 3.3 Validation Summary Callout (`<ValidationReport />`)
- Appears immediately upon parsing uploaded spreadsheets.
- **Format:**
  - Card with two metrics: `[✓ 148 Valid Recipients]` and `[⚠ 2 Issues Found]`.
  - Issue expandable row breakdown with exact row numbers, cell coordinates, and specific reason (*"Row 14: invalid email format 'mark@gmail'"*).
  - Explicit radio action: `[●] Skip invalid rows and proceed (Recommended)` OR `[○] Fix invalid rows manually`.

### 3.4 Interactive Certificate Designer Canvas (`<DesignerCanvas />`)
- **Canvas Container:**
  - Centered workspace with auto-zoom to fit container (e.g., 60% zoom for 1920x1080 templates).
  - Highlighting bounding boxes on selected text elements with drag handles and rotational control.
  - Smart alignment guides (center horizontal/vertical snap lines).
- **Properties Inspector:**
  - Instant live updates for font family, size slider (12pt to 120pt), weight dropdown, alignment toggle group (Left/Center/Right), color picker swatch, and (X, Y) precision spinners.

### 3.5 Live Campaign Progress Tracker (`<CampaignTracker />`)
- Animated dual-color progress bar (Emerald for sent, Red for failed, Indigo for active).
- Live counter ticker (`Sent: 94/148 • 63%`).
- Auto-scrolling live log console displaying timestamped send events.
- Single-click action: `"Retry Failed Recipients (2)"` button that triggers isolated re-queueing.

### 3.6 Empty State Illustration (`<EmptyState />`)
- Clean SVG illustration or icon.
- Friendly, reassuring heading (e.g., *"No certificates generated yet"*).
- Clear, single primary CTA button (e.g., `"+ Create Your First Project"`).

---

## 4. UX Principles & Guidelines

1. **One Primary Action Per Screen:** Every wizard screen has one distinct, brightly styled primary button in the bottom right (e.g., *"Save & Continue"*). Secondary actions (e.g., *"Back"* or *"Save Draft"*) use neutral outline styles.
2. **Never Show Raw Technical Jargon to Users:**
   - Say: *"We couldn't connect to your email server. Please check your password or port."*
   - Never say: *"Errno 111 Connection refused on socket 0.0.0.0:587 SMTPConnectionTimeoutError."*
3. **No Blind Bulk Actions:** The user must always see the Validation Report and the Live Sample Certificate Preview before triggering any batch generation or bulk email send.
4. **Confirmations for Destructive Actions:** Deleting a project, clearing a canvas design, or cancelling an active campaign requires an explicit confirmation modal with red destructive styling.
5. **Keyboard & Accessibility Support:**
   - Standard tab order across all form inputs and action buttons.
   - ARIA labels on all icon buttons (`aria-label="Delete project"`).
   - High contrast text ratios adhering to WCAG 2.1 AA standards (minimum 4.5:1 ratio).
