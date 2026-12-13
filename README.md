# PesaShield AI — COM 316 Group B2

A local browser-based educational mobile-money phishing detection prototype.

## Run
1. Extract this folder, then open **PesaShield-AI** in VS Code (not its parent).
2. Right-click index.html and choose Open with Live Server.
3. Select a synthetic preset and press Analyze SMS (presets also analyze automatically).
4. Click the phone in the scene to cycle through examples. Click the blue HUD to page through tokens, POS, named entities and rule chains.
5. Press Run test cases to check the expected risk bands in the browser.
6. Optional: with Node installed, run `node tests.mjs` in the project root. No npm install is needed.

Do not open index.html using file:// because browser fetch restrictions prevent JSON loading.
No real SMS or credentials should be entered. No SMS submission, payment, external NLP API or persistent storage is used.

## Study order
1. data/lexicon.json and js/NLPEngine.js
2. data/kb.json and js/InferenceEngine.js
3. index.html, css/styles.css and js/app.js
4. js/AFrameComponents.js
5. data/testCases.json and tests.mjs
6. documentation/Technical-Report.md

The A-Frame rendering library is third-party and is not part of the custom NLP algorithm. Risk scores are hand-designed educational certainty factors, not measured probabilities. Sender IDs and transaction codes are not authenticated. The system never certifies a message as safe.
