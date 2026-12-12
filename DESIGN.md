---
name: Trending Models
description: A Hugging Face leaderboard with trending scores and distinct days on the chart.
colors:
  sheet: "#ffffff"
  ink: "#10131a"
  muted: "#525969"
  blue: "#1046ed"
  wash: "#eff5ff"
  rule: "#dce1e9"
  track: "#e1e5ee"
  head: "#eef1f6"
  mint: "#d2fbe4"
  green: "#00663f"
typography:
  display:
    fontFamily: "Archivo, sans-serif"
    fontWeight: 800
    fontSize: "clamp(34px, 4.4vw, 56px)"
    letterSpacing: "-.055em"
    lineHeight: 1.05
  title:
    fontFamily: "Archivo, sans-serif"
    fontWeight: 800
    fontSize: "19px"
  body:
    fontFamily: "Archivo, sans-serif"
    fontWeight: 400
    fontSize: "15px"
    lineHeight: 1.45
  rank:
    fontFamily: "monospace"
    fontSize: "17px"
  gain:
    fontFamily: "Archivo, sans-serif"
    fontWeight: 800
    fontSize: "24px"
spacing:
  gutter: "min(4%, 50px)"
  gutter-phone: "16px"
  cell-gap: "12px"
  row-pad: "14px"
rounded:
  badge: "7px"
components:
  new-tag:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.green}"
  chart-row:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    padding: "14px 18px"
---

# Trending Models

Keep the same layout as Trending Repos. Show the models in the order Hugging Face supplies. The feed already ranks by trending score, so no sort switch is necessary.

## Header

Three blue slashes precede the title. Show the snapshot age and exact UTC time together. Omit both for invalid timestamps. After 12 hours, change the status dot to amber and show a text warning. Omit the count of new models when zero.

## Chart

Keep one ordered list within a 1240px page. Align the sticky headings with rank, model, days trending and score. Tint the first row, hovered rows and keyboard focus. Keep a visible outline on links.

- Use two-digit monospaced ranks and tabular figures. Emphasize the name within one author and model link. Wrap long names and facts.
- Keep task, parameters, likes, downloads and available facts visible. Omit missing facts. Load no remote images.
- Count distinct UTC days. Show the history start date when available. Increase weight at four and seven days. Use a mint New badge for first appearances and a dash for missing history.
- Scale blue score bars against the largest score. Give positive scores an 8% minimum and zero scores no fill.

## Responsive behavior

Reduce rank and score widths through 1000px. Through 760px, put the day count below the score and stack the summary above the order explanation.

Follow the system color scheme. Dark mode uses a #10131a background, #f4f6fc text and #87acff scores. The page needs no client script or animation.

## Link preview

Generate public/og.png with npm run og. Keep the rows abstract so cached previews never show old ranks.
