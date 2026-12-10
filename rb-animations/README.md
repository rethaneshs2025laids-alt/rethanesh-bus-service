# Rethanesh Live Animations – Embed Guide
1. Copy `css/rb-animations.css`, `js/rb-animations.js`, and the `assets/` folder into your site root.
2. Include Inter font + `<link rel="stylesheet" href="css/rb-animations.css">` in `<head>`, and `<script src="js/rb-animations.js" defer></script>` before `</body>`.
3. Paste any standalone `<section class="rb-hero">`, `<section class="rb-trust">`, or `<section class="rb-routes">` block from `index.html` into any page.
4. Edit routes, stat numbers, card text, and bus speeds at the top of `js/rb-animations.js` inside `RB_CONFIG`.
5. All classes use the `rb-` prefix so existing site CSS never conflicts, and stages pause automatically when off-screen.
