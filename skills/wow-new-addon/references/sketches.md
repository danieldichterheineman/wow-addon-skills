# Sketches before building

A sketch shows roughly how the addon will look in the game, before any code is written.
Then the user can say "bigger", "move it up" or "show the number in green" while it is
still easy to change.

## When you make a sketch

Make a sketch in the design proposal (step 4 in `SKILL.md`) when the addon shows something
on screen: a window, text or an icon, extra lines in tooltips, messages in the chat or a
larger options page. In `wow-maintain` you make a new sketch when a change affects the
look. An addon that only has a slash command or works invisibly needs none.

## How to do it

1. Copy `assets/sketch.html.template` to `<addon folder>/.design/sketch.html`. The folder
   starts with a dot and so never goes along when the addon is packaged.
2. Replace `{{TITLE}}` and `{{ADDON_NAME}}`, and build the content with the classes in the
   template:

   | Class | Shows |
   |---|---|
   | `wow-window`, `wow-title`, `wow-close`, `wow-inset` | A window like `BasicFrameTemplateWithInset` |
   | `normal`, `highlight`, `disabled`, `good`, `bad`, `big` | The game's text colors: gold, white, grey, green, red and larger text |
   | `row`, `wow-bar`, `wow-button`, `wow-icon` | A row with text on both sides, a bar, a button and an icon |
   | `wow-tooltip` | A tooltip |
   | `wow-chat` and `addon-name` | Lines in the chat, with the addon's name in color |
   | `blizz` | The game's own parts (minimap, chat and so on) to show the placement |
   | `callout` | An explanation for the user, e.g. "can be moved" |

3. **Use the same sizes the code will get.** The screen in the sketch is 1366 × 768 units,
   like the game's interface at scale 1 on a wide screen. A window that is 260 × 140 in the
   sketch becomes `SetSize(260, 140)` in the code, and the placement matches `SetPoint`.
4. **Show realistic example values**, e.g. "17 free slots" instead of "X". Show several
   states side by side if it matters, e.g. with and without a warning.
5. **Write under the sketch** what it shows, in the bullet list at the bottom.
6. **Show the sketch to the user.** If you have a tool that shows HTML pages (a preview, a
   browser or a published page), use it. Otherwise ask the user to double-click the file,
   which opens it in the browser.
7. **Change it until the user is happy**, and write the final sizes into the design
   proposal.

Always say that the sketch is approximate: fonts and images turn out differently in the
game, the size depends on the player's interface scale, and the player may have moved the
game's own parts. The final look is decided in the game, as described in `test-loop.md`.

## The sketch is a promise

The user approves what the sketch shows, in detail: color, border, size and position. So
draw only what you intend to build, and build what the sketch shows. If you drew a yellow
gear with a border and built a grey one without, you have not built what was approved. If
the user says "take the one in the picture" about something you do not know how to build:
say so and show the alternatives, instead of choosing the nearest thing. Also write what is
drawn and what is a screenshot.

When a sketch explains how something works (e.g. where a menu opens), draw from the right
button and write which menu it is – otherwise the user reads that another button should do
it.

## After building

Keep `.design/sketch.html` in the project and update it when the look changes, so that it
keeps matching the addon. Compare screenshots from the game with the sketch while you
test.
