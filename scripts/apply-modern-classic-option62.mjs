// Option 6.2 — build-time, non-destructive styling adapter.
import fs from "node:fs";
const target="www/index.html";
let html=fs.readFileSync(target,"utf8");
if(!html.includes('id="builderView"')||!html.includes('href="mobile-shell.css"'))throw Error("Unexpected app shell; refusing to inject design");
if(html.includes('href="modern-classic.css"'))throw Error("Design already applied");
html=html.replace('<link rel="stylesheet" href="mobile-shell.css" />','<link rel="stylesheet" href="mobile-shell.css" />\n<link rel="stylesheet" href="modern-classic.css" />');
html=html.replace("</body>","<script id=\"ks-modern-classic-enhancements\">\n(function(){\n  function initModernClassic(){\n    const builder=document.getElementById(\"builderView\");\n    if(!builder || builder.dataset.ksModernClassic===\"1\")return;\n    builder.dataset.ksModernClassic=\"1\";\n    // Preserve existing input IDs/listeners. Only add presentation wrappers.\n    const libraryTitle=builder.querySelector(\".builder-grid>.panel:first-child h2\");\n    if(libraryTitle)libraryTitle.textContent=\"Movement Library\";\n    const circuitTitle=builder.querySelector(\".current-circuit-header h2\");\n    if(circuitTitle)circuitTitle.textContent=\"Your Circuit\";\n    const instructions=builder.querySelector(\".architecture-note\");\n    if(instructions && !instructions.closest(\"details\")){\n      const info=document.createElement(\"details\");\n      info.className=\"ks-disclosure ks-about-smart\";\n      const summary=document.createElement(\"summary\");\n      summary.textContent=\"About Smart Build\";\n      instructions.parentNode.insertBefore(info,instructions);\n      info.appendChild(summary);\n      info.appendChild(instructions);\n    }\n    const settings=builder.querySelector(\".current-circuit-meta-row\");\n    if(settings && !settings.closest(\"details\")){\n      const details=document.createElement(\"details\");\n      details.id=\"ksWorkoutSettings\";\n      details.className=\"ks-disclosure\";\n      const summary=document.createElement(\"summary\");\n      summary.textContent=\"Workout Settings\";\n      details.appendChild(summary);\n      settings.parentNode.insertBefore(details,settings);\n      details.appendChild(settings);\n    }\n    const brand=document.querySelector(\".topbar .brand\");\n    if(brand && !brand.parentElement.querySelector(\".ks-tagline\")){\n      const line=document.createElement(\"div\");\n      line.className=\"ks-tagline\";\n      line.textContent=\"Your World of Movement\";\n      brand.after(line);\n    }\n  }\n  if(document.readyState===\"loading\")document.addEventListener(\"DOMContentLoaded\",initModernClassic,{once:true});\n  else initModernClassic();\n})();\n</script>"+"\n</body>");
if (!html.includes('src="option62-mobile-sheets.js"')) {
  html = html.replace('</body>', '<script defer src="option62-mobile-sheets.js"></script>\n</body>');
}
if (!html.includes('src="option62-auth-recovery.js"')) {
  html = html.replace('</body>', '<script defer src="option62-auth-recovery.js"></script>\\n</body>');
}
fs.writeFileSync(target,html);
console.log("Option 6.2 Modern Classic design layer added; no playback or provider logic altered");
