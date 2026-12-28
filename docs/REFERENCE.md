Watch Website Research Notes
1. Escapement (escapement.watch) → Defines Your Build & Test Tabs
Sources inspected: Movement Lab, Timegrapher, and Virtual Watch Try-On.

Note on Movement Lab landing page: Lists 6 calibers, 633 parts to place, and 147 jewels (Seiko NH38, Miyota 9015, Miyota 9075, Seiko NE20B, ETA 2893-2, Valjoux 7750), with build times from ~15 to ~35 minutes and three modes:

Guided: "The next part glows where it goes, and help is a tap away. Best for a first build."
Bench: "Work like a watchmaker: every part needs the right tool. Mistakes are counted, and your best times can go on the board."
Expert (NEW): "Oil it, tighten it and put it on the timegrapher, with help at each step. Start with a ten-minute service, or build it all. Mistakes are counted."
Part Placement Interaction
Could not be verified live on Seiko NH38 Movement Lab. The top bar displayed ← All calibers, Seiko (TMI) Seiko NH38, and VIEW IN AR, but the bench displayed: "This browser cannot show the bench — The Movement Lab needs 3D graphics (WebGL 2), which are switched off or missing here. Turn on hardware acceleration in the browser's settings, or open this page in another browser." (with Try again and All calibers buttons).
Tool & Action Mechanics (Bench / Expert mode)
Could not be verified live inside the 3D bench due to WebGL 2 being disabled in the browser. From the mode descriptions on Movement Lab, Bench mode states "every part needs the right tool," and Expert mode states "Oil it, tighten it and put it on the timegrapher, with help at each step."
Error & Mistake Feedback
Could not be verified live inside the 3D bench due to WebGL 2 being disabled in the browser. From the mode descriptions on Movement Lab, both Bench and Expert modes state "Mistakes are counted."
Timegrapher Layout (/timegrapher)
Type: Real microphone recorder (not an interactive simulator). Instructs resting the bottom edge of a phone lightly on the watch dial in a quiet room for a 30-second recording.
Landing page (escapement.watch/timegrapher):
Example card: Rolex Explorer II (EXAMPLE, ref. 16570 · cal. 3185 · 28,800 bph · lift 52°) showing:
RATE: +2 s/day
BEAT ERROR: 0.1 ms
AMPLITUDE: 270° estimated
Account/test options: Start a free test (3 free tests with no account) and Get unlimited tests (free account adds saved history, rate-trend charts over time, positional testing across dial up/dial down/crown positions, and The Vault).
Includes a note recommending a phone over a desktop mic, plus an embedded 1-minute YouTube guide placeholder.
Live test interface (escapement.watch/timegrapher/try):
Step 1: Your movement
Search calibers input (e.g. 2824, NH35, Omega)
Caliber dropdown (Not sure: detect automatically)
Expandable Know your movement? Adjust section containing:
BPH (beats per hour) dropdown (Detect automatically)
Lift angle (°) numeric input (default 52), with note: "Lift angle only affects amplitude, never rate or beat error."
Step 2: Record 30 seconds
Horizontal SIGNAL bar meter (Listening...)
4-step BEST RECORDING POSITION guide
Arm microphone button
Diagonal dot-trace graph & regulator lever: Neither appears on the landing page or on /timegrapher/try prior to recording. Post-recording output could not be verified without recording a real watch via microphone.
Wrist Sizing (/try-on)
Landing page (escapement.watch/try-on): Displays No app, No sign-up, No fee, a Try on the Submariner now button, and a catalog of 160 references (popular grid includes Rolex Submariner, Omega Seamaster Diver 300M, Audemars Piguet Royal Oak Flying Tourbillon, Patek Philippe Nautilus 5711, Cartier Santos de Cartier, Tudor Black Bay 58, Rolex GMT-Master II, and Grand Seiko Evolution 9 Spring Drive).
Sizing method on live try-on (Rolex Submariner Try-On): Webcam AR with a − Wrist Size + stepper button at the bottom. There is no numeric mm readout, no slider, and no reference scale visible.
Desktop view without camera: Displays a solid black viewport stuck on Loading AR engine..., header status Looking for your hand..., top-right Front camera toggle, bottom carousel of watch thumbnails + All watches, gold circular shutter button, See it for sale, the − Wrist Size + stepper, and footer note: "Camera is processed on-device. No video is uploaded."
Smooth vs. clunky observed:
Smooth: Clean, uncluttered landing page and watch-switching thumbnail strip inside the try-on view.
Clunky: On desktop without a camera, shows only a blank black box saying Loading AR engine... with no fallback wrist preview photo or prompt explaining how to size without a webcam; the − / + Wrist Size control gives no numeric unit or current value; the top-left circular button has no visible icon/label.
Live AR hand-tracking performance and how the Wrist Size stepper scales on a real wrist could not be verified because camera access was not granted.

2. Mechanical Watch (ciechanow.ski/mechanical-watch) → Defines Your Learn Tab
Note: The 93 interactive 3D/canvas containers (.drawer_container) did not render in this browser environment (0 <canvas> elements appeared and container <div>s remained empty). Observations below come from the live DOM, CSS styles, interactive control placeholders, and full article text.
Visual Readability & Materials
Background & contrast: Light off-white background (rgb(248, 248, 248) / #f8f8f8) with dark charcoal body text (rgb(68, 68, 68) / #444444) and a blue top header bar.
Color coding: Component names and parts are explicitly color-coded (460 color-coded <span> elements in the text). CSS-defined colors:
Red (rgb(231, 91, 85)): barrel, mass, driving gear, first wheel
Yellow (rgb(211, 168, 50)): spring, arbor, driven gear, third wheel
Blue (rgb(69, 144, 206)): pallet fork, click, metal strip, driving wheel
Orange (rgb(228, 136, 80)): second wheel, small torsion spring, setting wheel
Green (rgb(109, 156, 55)): fourth wheel, ratchet wheel, cannon pinion, indicator gear, setting lever
Cyan / Teal (rgb(75, 175, 167)): escape wheel, regulating fork / tiny spring
Violet (rgb(171, 112, 182)): balance wheel, balance shaft, setting lever jumper
Pinkish / Jewel (rgb(218, 140, 156)): jewels and jewel roller (described in text as "pinkish transparent" synthetic ruby)
Gray (rgb(153, 153, 153)): mainspring, balance spring / hairspring, case, screw
Bridge Gray (rgb(126, 126, 126)): pallet fork bridge, train wheel bridge, balance bridge, barrel bridge, date jumper plate, minute train bridge
Dark Gray (rgb(102, 102, 102)): screws, crown, date corrector, levers
Hand Charcoal (rgb(36, 36, 36)): watch hand / second hand
Action highlights: .color_turn (rgb(216, 112, 112)) for turning/rotating the crown, and .color_pull (rgb(115, 141, 194)) for pulling/pushing the crown.
Actual 3D gear-tooth shading, lighting, and edge highlights inside the WebGL canvases could not be visually verified.
Cutaway / Bridge Stripping
No checkboxes (0 <input type="checkbox"> elements) and no dedicated show/hide or opacity toggle switches exist in the DOM.
Hidden parts are revealed through:
Sliders: The opening demonstration includes a slider "to peek at what's going on inside," and assembly sliders (.slider_assembly placeholders: mainspring_barrel_sl0, pallet_fork_bridge_assembly_sl0, balance_assembly_sl0, arbor_barrel_bridge_sl0, minute_bridge_assembly_sl0, automatic_assembly_sl0) step through assembling or disassembling components and bridges.
Pre-cut / isolated views: Specific figures hide unrelated parts or cut away covers directly (e.g., cutting a hole in the top of the barrel, hiding unrelated parts and removing the indicator gear cover for the date mechanism, removing the central part of the blue gear in automatic winding).
Playback & Step Controls
The page has 74 custom slider/control placeholder <div>s (no native <input type="range"> or <button> elements rendered) and 4 .link_button inline text links.
Global playback links: "globally pause" and "globally unpause" (plus inline links "more teeth" and "bottom side").
Per-diagram controls described in text / DOM:
Viewing angle drag (hero demonstration)
Peek / cutaway slider (opening hero movement)
Winding / spring sliders (coil_spring_sl0, torsion_spring_sl0, mainspring_wind0–2, arbor_spring_wind_sl0, click_rotation_sl0, crown_wind_sl0)
Speed / slow-motion / time sliders (gear train speed slider gear_train5_sl0, balance wheel slowdown slider, flowing-time speed slider for motion works and date)
Ratio & distance/scale sliders (gear tooth ratio slider gear_train2_sl0, viewing-distance slider, credit-card calibration size slider)
Two manual buttons (escapement section) to switch the pallet fork position back and forth manually
Crown interaction sliders: turning (slider_crown_turn) and pulling/pushing (slider_crown_pull)
4 controls most central to understanding the mechanics based on the page structure:
Assembly sliders (slider_assembly)
Speed / slow-motion / flowing-time sliders
Winding & crown sliders (mainspring_wind*, slider_crown_turn, slider_crown_pull)
Two pallet-fork buttons (escapement section)
Subsystem Flow
Exact sequence of <h1> sections from start to finish:

Mechanical Watch (introduction & hero movement)
Power (#power)
Gears (#gears)
Escapement (#escapement)
Balance (#balance)
Mainplate (#mainplate)
Click (#click)
Motion Works (#motion-works)
Date (#date)
Keyless Works (#keyless-works)
Automatic Winding (#automatic-winding)
The Size of it All (#the-size-of-it-all)
Further Watching and Reading (#further-watching-and-reading)
Final Words (#final-words)
Clickable "Focus Subsystem" buttons: None exist anywhere on the page.

3. Assemble Watches (assemble.watch) → Defines Your Design & Fit Tab
Selector Layout & Part Order
Desktop uses a two-column split layout:
Left panel (fixed/pinned): Live watch preview visualizer in the center, top controls (← HOME, SAVE, ...), and a pinned bottom summary bar.
Right panel (scrollable): Top horizontal stepper/tab bar, search bar (Filter these parts), horizontal filter pills (COMPATIBLE ONLY, IN STOCK, FILTERS, VENDOR, COLOR, FEATURE, plus category-specific filters like DIAL TEXTURE, MOVEMENT, CASE STYLE, FINISH, MATERIAL, FIXED BEZEL), and a grid of part cards. A floating NEXT: <PART> → button sits in the bottom-right corner after picking a part.
Exact part category order (top horizontal stepper):
Dial
Movement
Hands
Case
Bezel Ring
Bezel Insert
Chapter Ring
Crown
Band
Utility buttons to the right of the stepper: Logo (Custom Logo), Randomize, and Clear.
Dynamic step locking: Incompatible/inapplicable steps show a lock icon in place of their step number (e.g., Chapter Ring initially showed a lock icon; after selecting the NMK903 SKX013 case, Chapter Ring unlocked as step 7 and Bezel Insert became locked).
Compatibility Alerts
Uses both filtering/badging and warning banners, without hard-locking incompatible options once revealed:
Default filter: On the Movement step, COMPATIBLE ONLY and IN STOCK are both enabled by default.
Toggling COMPATIBLE ONLY off: Incompatible parts appear dimmed/faded with an amber pill badge in the top-right corner reading Incompatible (with a warning icon). Clicking one still allows selecting it into the build (shows IN YOUR BUILD and updates the price).
Stepper indicator: Conflicting steps in the top stepper switch their circular badge to a red warning triangle (!) with a red border and red label text (observed on Dial and Movement when paired with AF-001 Light + Seiko (SII/TMI) NH35 Automatic Movement / auto-selected NH34).
On-page banner (Movement step): Amber banner reads:
Fix compatibility
One or more selected pairs do not match the compatibility rules.
Review & Buy drawer (Your Build → PURCHASE READINESS):
Fix compatibility
One or more selected pairs do not match the compatibility rules.
CHECK BEFORE BUYING: Movement + dial
STILL MISSING: hands, bezel ring, band, caseback
Movement + dial: Movement + dial does not match the current compatibility rules.
No millimeter/dimension mismatch numbers (such as dial diameter or lug width figures) appear in the warning text.
Live Spec Summary
No physical watch dimensions (no case diameter mm, lug-to-lug mm, thickness mm, or lug width mm) stay pinned on screen as you swap parts.
Only the following stays pinned in the bottom-left bar across steps:
Selection progress & next step (e.g., 0 OF 9 CHOSEN · NEXT: MOVEMENT → 1 OF 9 CHOSEN · NEXT: MOVEMENT → 2 OF 9 CHOSEN · NEXT: HANDS → 3 OF 9 CHOSEN · NEXT: BEZEL RING)
Estimated total build price with currency selector (TOTAL EST. · USD v), starting at On Request (0 parts) and updating live as parts are added (observed: US$56.00 → US$206.00 → US$155.00 → US$222.00)
REVIEW & BUY button

4. WatchModCustom (watchmodcustom.com) → Defines Your Custom Dial Studio
Signature / Logo Controls
How it unlocks: The CUSTOM LOGO step (data-field="67") is initially locked/disabled (disabled_value_by_38) until selecting Custom Dial Design Text/Logo/Color (+$60.00) in the Dials step.
Pricing: Selecting Custom Dial Design Text/Logo/Color adds $60.00 to the base watch price ($349.00). The CUSTOM LOGO upload/text overlay itself adds $0.00 (data-price="0").
Upload guidance & restrictions:
Notice text: "Add your logo or text here to see a preview. We recommend a PNG format with a transparent background and a file size under 2 MB. Feel free to contact us if you have any questions or special requests. You can also skip this step if you’d like us to handle everything for you."
File input accepts image/* (Choose a file / or drag and drop files here), maximum 1 item (data-max-item="1").
Placement / transformation controls:
Drag-and-drop (X/Y positioning): Disabled on both Upload Image and Text (data-dragdrop="0").
Resize / Scale: Disabled (data-resizeable="0").
Rotation: Disabled (data-rotateable="0").
Color / metallic / ink tint override: Images colors selector (#FFFFFF) exists in the markup inside a hidden container (display: none). No metallic/ink tint override controls are shown for uploaded images.
Text option (Text button) opens an expandable Item (text) editor with:
2 text line inputs (Type your text here, Your text here)
Font selector (default Coiny)
Font size selector (default 15)
Color selector (default #FFFFFF)
Arc slider (arcText range input, -700 to 700, default 0)
Apply and delete controls
Note: The exact font list inside the Text dropdown and the post-upload image preview state were not verified because no image file was uploaded.
Dial Finishes & Textures
Rendering mode: 2D layered images (stacked PNG/JPG <img> layers — 0 <canvas> elements and 0 <svg> elements). No 3D lighting or real-time shader preview exists.
Available dials (80 options total):
Waffle: Waffle Blue, Waffle Matte black
Sunburst: Blue Sunburst Sub, Green Sunburst Sub, Grey Sunburst Sub, Grey Sunburst Baton
Matte: Matte Black, Matte Black Sub WMC No Date, Matte Black Day date Black, Matte Black Day date White, Matte Black KX, Matte Black with Black Date, Matte Black No Date, WHO CARES I'M ALREADY LATE Matte Black, OEM SRPD79 Matte Black KX (+$119)
Carbon / Meteorite / Brushed Metal: Carbon Forged Sub WMC (+$29), Carbon Forged Baton WMC (+$29), Meterorite Sub Dial (+$199), Meterorite Baton Dial (+$199), Brushed Metal Straight, Circular Brushed Metal Straight
Sub WMC series: Black Green, Black Red, Black, White, Gold, Rose Gold, Vintage Sub
Sub SEIKO series: Black, Blue, Gold, Green, GREY, Red, Rose Gold, Sky Blue, White
Baton series: Blue, Grey Sunburst, Brown, Green, Pink, Purple, Tiffany blue, White, Black
GMT Seiko Custom: Standard, Gold, Rose Gold
Blackout / Novelty: Blackout WMC, WHO CARES I'M ALREADY LATE White BLue, GTA6 Vice City, Rainbow Seiko Black Day/Date, Rainbow Seiko White Day/Date
Open Heart & Skeleton: Open Heart Black (+$19), Open Heart With indices (+$19), Silver Skeleton (+$49), Silver Skeleton Baton (+$49), Blue Skeleton (+$49), Hulk Skeleton (+$49), Black Skeleton (+$59), Black Skeleton Baton (+$59)
Roman & Arabic: Roman Grey Green, Roman White & Black; Arabic Black, Blue, Gold Black, Green, Ice Blue, Ice Blue S Logo, Pink, Rose Gold Brown, Silver; Arabic 3D (Black, Blue, Green, Ice Blue)
California & Pilot: California MK1 Dial Black, California MK2 Dial Black, Pilot Black
Custom: Custom Dial Design Text/Logo/Color (+$60)
No enamel, guilloché, or separate "sterile" finish filter is listed as a dial category.
Hand & Index Legibility
Hour & minute hand styles (23 options):
Benz: Silver Benz, Silver Benz Patina, Gold benz, Rose Gold Benz, Black Benz, Full Black Benz, Benz Skeleton Black & White (+$9)
Snowflakes: Silver Snowflakes, Rose Gold Snowflakes, Black Snowflakes
Nautilus: Silver Nautilus, Rose Gold Nautilus, Gold Nautilus, Black Nautilus
Baton: SIlver Baton, Rose Gold Baton, Gold Baton, Black Baton
Precision / Dolphin / SKX: Precision Silver, Dolphin (+$9), Dolphin Rose Gold (+$9), SKX Black (+$9), SKX Skeleton (+$9)
Second hand styles (32 options):
Benz variants (Silver, Silver Vintage, Rose Gold, Gold, Black, Full Black, Blue, Turquoise Blue, Red, Yellow, Green), Orange
Baton (Silver, Rose Gold, Gold, Black)
Nautilus (Silver, Rose Gold, Gold, Black, Orange)
Flash (Blue, Orange, Red, Yellow, Silver, Rose Gold)
Precision Silver, Dolphin, Benz Skeleton Black & White Sec (+$5), SKX Black Second (+$9), SKX Skeleton Second (+$9)
GMT hands (11 options, +$150 each): Arrow (Black, Blue, Gold, Green, Purple, Red, Rose Gold), Orange Arrow, Silver Arrow, Orange Arrow Full, Sky blue Arrow Full
Index / Chapter Ring options: Indices are baked into each dial PNG (e.g., Sub, Baton, Roman, Arabic, Arabic 3D, California, Pilot). A separate Chapter Ring step offers 15 options:
Brushed: Silver Brushed, Rose Gold Brushed, Gold Brushed, Black
Steel with markers: Silver, Rose Gold, Gold, Black
Two-tone / accent: Black & White, Double Black, Orange & Black, Blue & Black, Yellow & Black, Green & Black, Red & Black
Luminous fill / bevel / lighting controls: None. There are no luminous fill toggles, no separate metallic finish override controls, and no polished bevel or lighting preview modes against dark vs. light dials—only swapping pre-rendered 2D PNG assets on the static stacked watch image.

