// Shortcut syntax and optional parts are documented in markup/hints.ts.
export default {
  control: {
    "tool.select": "{select} Select and move marks · [Esc] steps back to Select",
    "tool.pen": "{pen} Draw freehand · [Shift] straight line",
    "tool.highlighter": "{highlighter} Highlight freehand · [Shift] straight line",
    "tool.line": "{line} Draw a line · [Shift] 45° steps",
    "tool.arrow": "{arrow} Draw an arrow · [Shift] 45° steps",
    "tool.rect": "{rect} Draw a rectangle · [Shift] square",
    "tool.ellipse": "{ellipse} Draw an ellipse · [Shift] circle",
    "tool.text": "{text} Click to type, or drag to set a width",
    "tool.redact": "{redact} Black out, pixelate or blur an area · always under the other markup",
    "tool.spotlight": "{spotlight} Darken everything outside a box or ellipse",
    "tool.step": "{step} Click to place numbered or lettered markers · they count up",
    "tool.callout": "{callout} Drag from what to point at to where the text goes, or click",
    "tool.crop": "{crop} Crop the image · [Ctrl+Z] undoes a crop",
    "tool.resize":
      "{resize} Resize the image, in pixels or percent · the marks scale with it · [Ctrl+Alt+I] too",
    "tool.eyedropper":
      "{eyedropper} Pick a color from the screen · click sets the first color, right-click the second",
    undo: "[Ctrl+Z] Undo",
    redo: "[Ctrl+Y] or [Ctrl+Shift+Z] Redo",
    swatch: "[Ctrl+1…9] Pick a color by number · Right-click to change or delete it",
    "swatch.fill":
      "[Shift]+click sets the border · [Ctrl+1…9] fill color · [Ctrl+Shift+1…9] border color · Right-click to change or delete",
    "swatch.box":
      "[Shift]+click sets the background · [Ctrl+1…9] text color · [Ctrl+Shift+1…9] background color · Right-click to change or delete",
    "chip.fill":
      "Choose which color the swatches set · {swapColors?} swaps them · [Shift]+click a swatch sets the border",
    "chip.box":
      "Choose which color the swatches set · {swapColors?} swaps them · [Shift]+click a swatch sets the background",
    "swatch.label":
      "[Shift]+click sets the marker · [Ctrl+1…9] label color · [Ctrl+Shift+1…9] marker color · Right-click to change or delete",
    "chip.label":
      "Choose which color the swatches set · {swapColors?} swaps them · [Shift]+click a swatch sets the marker",
    "swatch.callout":
      "[Shift]+click sets the callout · [Ctrl+1…9] text color · [Ctrl+Shift+1…9] callout color · Right-click to change or delete",
    "chip.callout":
      "Choose which color the swatches set · {swapColors?} swaps them · [Shift]+click a swatch sets the callout",
    "chip.swap": "{swapColors} Swap the two colors",
    colorMenu:
      "[Ctrl+1…9] Pick a color by number · Click for the palette · Right-click to edit the color in use",
    "colorMenu.second":
      "[Ctrl+Shift+1…9] Pick this color by number · Click for the palette · Right-click to edit the color in use",
    customColor:
      "Your custom color · Click it again, or right-click, to change it · [Esc] in the picker puts the old one back",
    width: "[1…0] Pick a width by number · [`] the thinnest",
    "redact.mode":
      "Solid is the safe choice for text: pixelate and blur can sometimes be undone · the export's pixels are really changed",
    strength: "[1…0] Pick a strength by number · [`] the weakest",
    "redact.text":
      "Find the text in the image, then click or drag across words to redact them · Words found are outlined · Text missed? Drag from empty space for a box",
    "spotlight.shape": "The bright area's shape",
    corner: "[Alt+1…0] Round the corners · [Alt+`] the least round",
    "corner.callout": "Round the box's corners · 0 is square",
    "callout.size": "[1…0] Pick a text size by number · [`] the smallest",
    "callout.width": "[Shift+1…0] Pick the pointer's thickness by number · [Shift+`] the thinnest",
    "callout.end": "The end of the pointer: plain, an arrow or a dot",
    "callout.shape":
      "A box around the text, filled or outlined, or a line under it (over it when the pointer points up)",
    dim: "[1…0] How dark outside · [`] the lightest · shared by every spotlight",
    "step.shape": "The marker's shape",
    "step.format": "Numbers or letters · shared by every marker",
    "step.start": "The first marker's label · the others count up from it",
    "step.resetStyles": "Give every marker the style shown here · [Ctrl+Z] undoes it",
    "step.resetNumbering":
      "Drop the labels you typed, so every marker counts up again · [Ctrl+Z] undoes it",
    size: "[1…0] Pick a size by number · [`] the smallest",
    font: "[Alt+1…0] Pick a font by number · [Alt+`] the first · [Alt+↑↓] the previous or next · Type to filter the list",
    fill: "Border only, filled, or border and fill",
    bold: "[Ctrl+B] Bold, also while typing",
    italic: "[Ctrl+I] Italic, also while typing",
    box: "A background box behind the text · [Ctrl+Shift+1…9] background color",
    align: "Align the lines of the text",
    head: "The shape of the arrow heads",
    dash: "Solid, dashed or dotted · your own styles are in Settings › Markup",
    "ends.one": "Click again to flip the arrow",
    "ends.both": "Heads on both ends",
    newCapture: "[Ctrl+N] Capture a region, back into the editor",
    open: "[Ctrl+O] Open an image file · or drop one on the window",
    copy: "[Ctrl+C] Copy the image with its markup",
    save: "[Ctrl+S] Save · [Ctrl+Shift+S] Save as",
    zoom: "[Ctrl]+wheel Zoom at the pointer · [Ctrl+=] [Ctrl+−] Zoom in and out",
    fit: "[Ctrl+0] Fit to window · press it again for Fit width, when the image is tall",
    fitWidth: "[Ctrl+0] twice Fit the width to the window, then scroll down and up",
    actualSize: "[Ctrl+Shift+0] Actual size",
    settings: "Open Settings",
  },
  drag: {
    segment: "[Shift] 45° steps",
    bend: "[Shift] symmetric arc · Near the straight line it snaps straight · Double-click the handle to straighten",
    square: "[Shift] square",
    circle: "[Shift] circle",
    stroke: "[Shift] straight line",
    text: "Release to type in a box this wide",
    move: "[Shift] straight across or up and down · [Alt] copy",
    calloutMove:
      "[Shift] keeps the pointer at 45° steps · Drag the pointer line to move it all · [Alt] copy",
    callout:
      "Release where the text goes · the pointer points where you pressed · [Shift] 45° steps",
    resize: "[Shift] keep proportions",
    rotate: "Snaps to 45° steps near them",
    redactText: "Release to redact the selected text · [Esc] cancel",
  },
  stepColors: "[Ctrl+1…9] label color · [Ctrl+Shift+1…9] marker color",
  calloutColors: "[Ctrl+1…9] text color · [Ctrl+Shift+1…9] callout color",
  textColors: "[Ctrl+1…9] text color · [Ctrl+Shift+1…9] background color",
  textColor: "[Ctrl+1…9] text color",
  shapeColors: "[Ctrl+1…9] fill color · [Ctrl+Shift+1…9] border color",
  color: "[Ctrl+1…9] color",
  stroke: "[Shift] straight line · [1…0] width",
  line: "[Shift] 45° steps · [1…0] width",
  rect: "[Shift] square · [1…0] width · [Alt+1…0] corners",
  ellipse: "[Shift] circle · [1…0] width",
  text: "Click to type, drag to set a width · [1…0] size · [Alt+1…0] font",
  redact: "Drag over what to hide · [1…0] strength (pixelate and blur)",
  spotlight:
    "Drag the area to keep bright · [Shift] square or circle · [1…0] darkness · [Alt+1…0] corners",
  step: "Click to place the next marker · [1…0] size · [Alt+1…0] font",
  callout:
    "Drag from what to point at to where the text goes · [1…0] size · [Shift+1…0] thickness · [Alt+1…0] font",
  redactText:
    "Drag across text to redact it · Click a word · Triple-click a line · Drag from empty space for a box",
  unredact:
    "Click to unredact: the whole redaction outlined goes · [Ctrl] select it instead · [Ctrl+Z] undo",
  selected:
    "[Del] delete · [Ctrl+D] or [Alt]+drag duplicate · [←↑↓→] nudge, [Shift] 10 px · [Ctrl+[] [Ctrl+]] order · [Shift]+click select multiple",
  textSelected: "[Enter] edit the text",
  stepSelected: "[Enter] or double-click to type its own label",
  calloutSelected:
    "Drag the text to move it, the pointer line to move it all · Drag the ● handle to point it · [Shift]+drag 45° steps · [Enter] edit the text",
  labelTyping: "[Enter] done · [Esc] cancel · Leave it empty to count up again",
  segmentSelected: "Drag the ◆ handle to bend it, double-click it to straighten",
  typing:
    "[Esc] done · [Ctrl+B] bold · [Ctrl+I] italic · [Alt+1…0] font · [Alt+↑↓] previous or next font",
  crop: "Drag edges or corners, [Shift] keeps proportions · Drag outside, or [Ctrl]+drag anywhere, for a new box · [Enter] apply · [Esc] cancel · [←↑↓→] nudge, [Ctrl] resize",
  resize:
    "Type a width or height, the padlock keeps the proportions · [Enter] resize · [Esc] cancel · the marks scale with the image",
  empty:
    "[Ctrl+N] capture · [Ctrl+O] open an image · [Ctrl+V] paste one · or drop an image file here · [Ctrl+,] settings",
  idle: "{tools} tools · {crop?} crop · {resize?} resize · [Ctrl+Z] undo · [Ctrl+C] copy · [Ctrl+S] save · [Space]+drag pan · [Ctrl]+wheel zoom",
  selectObject: "Press to select or move it · [Ctrl] draw over it",
  drawOverObject: "[Ctrl] select or move it",
};
