---
name: KONGKLANG Mobile
description: Thai store operations with a light glass workspace and moving navigation lens.
colors:
  navy: "#132748"
  blue: "#2563eb"
  pale: "#edf3ff"
  ink: "#17243b"
  muted: "#58677d"
  canvas: "#f5f8fd"
  glass: "#edffffff"
typography:
  body:
    fontFamily: "NotoSansThai, sans-serif"
    fontSize: "14px"
  heading:
    fontFamily: "NotoSansThai, sans-serif"
    fontSize: "24px"
    fontWeight: 800
rounded:
  panel: "22px"
  hero: "24px"
  navigation: "32px"
spacing:
  gutter: "20px"
  section: "22px"
components:
  glass-card:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
  navigation:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.navy}"
    rounded: "{rounded.navigation}"
    height: "84px"
---

# Design System: KONGKLANG Mobile

## Overview

The mobile workspace is for checking stock and acting quickly while working in a shop. It keeps the KONGKLANG blue identity, with translucent panels over a quiet pale background. The large repeated blue banners from the earlier version were replaced by compact page introductions.

## Colors

Navy carries headings, blue marks actions and selected navigation, and muted slate carries supporting Thai text. Warm orange is reserved for low stock. The preloader uses dark navy and blue.

## Typography

Noto Sans Thai is bundled locally. Page titles are strong and compact; quantity and money values use larger numerals. Labels remain visible beside controls.

## Layout

Phone screens use 20px side gutters. Product results default to two columns and become three columns at wider sizes. The navigation changes to a rail at 850px. Respect safe areas and keyboard insets. Keep the stock form and chat composer above the bottom navigation.

## Elevation & Depth

`GlassContainer` applies a clipped backdrop blur, translucent fill, fine border, and soft offset shadow. High contrast mode uses opaque fill. The moving lens is the strongest depth cue, reserved for the selected destination.

## Shapes

Panels use 22px corners, page introductions 24px, and the navigation shell 32px. Inputs and chips use pill shapes where selection or search benefits from them.

## Components

`GlassNavigation` has five equal touch targets. A circular lens moves to the selected item while its icon rises; the KK AI item is treated like every other destination. `KkPageHero` introduces a page without a full-width banner. `KkProductCard` displays a wide photo area in grid mode and a compact row in list mode. `KkSplash` shows the logo while session data loads. Page transitions, values, charts, navigation, and press feedback animate; reduced motion disables or shortens these effects.

## Do's and Don'ts

- Keep actions readable on translucent surfaces and test at 320px width.
- Keep stock, sales and AI data connected to existing permissions and APIs.
- Do not add a stationary center action button or repeat a large blue hero on every tab.
